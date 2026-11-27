import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkTournamentPermission } from '../organizations/permissions.js';
import { emitSocketEvent } from '../../sockets/events.js';
import type {
  CreateMatchInput,
  UpdateMatchStatusInput,
  SetRoomCredentialsInput,
} from './matches.schemas.js';
import { MatchStatus, TournamentStatus, RegistrationStatus, OrgMemberRole } from '@prisma/client';

export class MatchesService {
  async createMatch(tournamentId: string, userId: string, input: CreateMatchInput) {
    const perm = await checkTournamentPermission(userId, tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.SCOREKEEPER,
    ]);
    if (!perm.allowed) {
      throw new AppError('Permission denied to create matches for this tournament', 403);
    }

    const existing = await prisma.match.findUnique({
      where: {
        tournamentId_matchNumber: {
          tournamentId,
          matchNumber: input.matchNumber,
        },
      },
    });

    if (existing) {
      throw new AppError(`Match #${input.matchNumber} already exists in this tournament`, 409);
    }

    const match = await prisma.match.create({
      data: {
        tournamentId,
        matchNumber: input.matchNumber,
        mapName: input.mapName,
        scheduledAt: input.scheduledAt,
        status: MatchStatus.UPCOMING,
        streamOverride: input.streamOverride,
      },
    });

    return match;
  }

  async updateMatchStatus(matchId: string, userId: string, input: UpdateMatchStatusInput) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: { tournament: true },
    });

    if (!match) {
      throw new AppError('Match not found', 404);
    }

    const perm = await checkTournamentPermission(userId, match.tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.SCOREKEEPER,
    ]);
    if (!perm.allowed) {
      throw new AppError('Permission denied to update match status', 403);
    }

    // Status state machine
    if (input.status === MatchStatus.LIVE && match.status !== MatchStatus.UPCOMING) {
      throw new AppError(`Cannot start a match that is already "${match.status}"`, 400);
    }

    const updated = await prisma.match.update({
      where: { id: matchId },
      data: { status: input.status },
    });

    // Automatically transition tournament to ONGOING if a match goes LIVE
    if (input.status === MatchStatus.LIVE && match.tournament.status !== TournamentStatus.ONGOING) {
      await prisma.tournament.update({
        where: { id: match.tournamentId },
        data: { status: TournamentStatus.ONGOING },
      });
    }

    // Emit live real-time event to connected viewers and players
    emitSocketEvent(match.tournamentId, 'match:status', {
      matchId: match.id,
      matchNumber: match.matchNumber,
      status: input.status,
    });

    return updated;
  }

  async setRoomCredentials(matchId: string, userId: string, input: SetRoomCredentialsInput) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new AppError('Match not found', 404);
    }

    const perm = await checkTournamentPermission(userId, match.tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.SCOREKEEPER,
    ]);
    if (!perm.allowed) {
      throw new AppError('Permission denied to set room credentials', 403);
    }

    const credential = await prisma.roomCredential.upsert({
      where: { matchId },
      update: {
        roomId: input.roomId,
        roomPassword: input.roomPassword,
        releaseAt: input.releaseAt,
      },
      create: {
        matchId,
        roomId: input.roomId,
        roomPassword: input.roomPassword,
        releaseAt: input.releaseAt,
      },
    });

    return {
      message: 'Room credentials updated successfully',
      releaseAt: credential.releaseAt,
    };
  }

  async getRoomCredentials(matchId: string, userId: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        roomCredential: true,
        tournament: true,
      },
    });

    if (!match) {
      throw new AppError('Match not found', 404);
    }

    if (!match.roomCredential) {
      throw new AppError('Room credentials have not been configured for this match yet', 404);
    }

    // 1. Staff / Organizers always have immediate access
    const perm = await checkTournamentPermission(userId, match.tournamentId);
    if (perm.allowed) {
      return match.roomCredential;
    }

    // 2. Regular players: must belong to an APPROVED team
    const approvedRegistration = await prisma.registration.findFirst({
      where: {
        tournamentId: match.tournamentId,
        status: RegistrationStatus.APPROVED,
        OR: [
          { team: { captainId: userId } },
          { players: { some: { userId } } },
          { team: { members: { some: { userId } } } },
        ],
      },
    });

    if (!approvedRegistration) {
      throw new AppError(
        'Access denied: You are not a member of an approved squad in this tournament',
        403,
      );
    }

    // 3. Check release time constraint
    const now = new Date();
    if (now < match.roomCredential.releaseAt) {
      throw new AppError(
        `Room credentials are locked. They will be revealed at ${match.roomCredential.releaseAt.toISOString()}`,
        403,
        { releaseAt: match.roomCredential.releaseAt },
      );
    }

    return {
      roomId: match.roomCredential.roomId,
      roomPassword: match.roomCredential.roomPassword,
      releaseAt: match.roomCredential.releaseAt,
    };
  }
}

export const matchesService = new MatchesService();
