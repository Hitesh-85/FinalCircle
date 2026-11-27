import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkTournamentPermission } from '../organizations/permissions.js';
import type {
  RegisterTournamentInput,
  UpdateRegistrationStatusInput,
} from './registrations.schemas.js';
import { TournamentStatus, RegistrationStatus, TournamentVisibility } from '@prisma/client';

export class RegistrationsService {
  async registerTeam(tournamentId: string, captainUserId: string, input: RegisterTournamentInput) {
    // 1. Verify tournament status
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        _count: {
          select: {
            registrations: { where: { status: RegistrationStatus.APPROVED } },
          },
        },
      },
    });

    if (!tournament) {
      throw new AppError('Tournament not found', 404);
    }

    if (tournament.status !== TournamentStatus.REGISTRATION_OPEN) {
      throw new AppError(
        `Registration is closed. Tournament status is "${tournament.status}".`,
        400,
      );
    }

    if (tournament.visibility === TournamentVisibility.INVITE_ONLY) {
      if (!input.inviteCode || input.inviteCode !== tournament.inviteCode) {
        throw new AppError('Invalid invite code for this private tournament', 403);
      }
    }

    // 2. Verify captainship
    const team = await prisma.team.findUnique({
      where: { id: input.teamId },
      include: { members: true },
    });

    if (!team) {
      throw new AppError('Team not found', 404);
    }

    if (team.captainId !== captainUserId) {
      throw new AppError('Only the team captain can register the team for tournaments', 403);
    }

    // 3. Check for duplicate registration
    const existingReg = await prisma.registration.findUnique({
      where: {
        tournamentId_teamId: {
          tournamentId,
          teamId: input.teamId,
        },
      },
    });

    if (existingReg) {
      throw new AppError('This team has already registered for this tournament', 409);
    }

    // 4. Verify selected members belong to the team and collect snapshot
    const selectedMembers = team.members.filter((m) => input.selectedMemberIds.includes(m.id));
    if (selectedMembers.length !== input.selectedMemberIds.length) {
      throw new AppError('One or more selected players do not belong to this team', 400);
    }

    // 5. Create Registration and freeze Roster Snapshot atomically
    const registration = await prisma.registration.create({
      data: {
        tournamentId,
        teamId: input.teamId,
        status: RegistrationStatus.PENDING,
        players: {
          create: selectedMembers.map((m) => ({
            userId: m.userId,
            inGameName: m.inGameName,
            inGameId: m.inGameId,
          })),
        },
      },
      include: {
        team: { select: { id: true, name: true, tag: true } },
        players: true,
      },
    });

    return registration;
  }

  async updateRegistrationStatus(
    registrationId: string,
    organizerUserId: string,
    input: UpdateRegistrationStatusInput,
  ) {
    const registration = await prisma.registration.findUnique({
      where: { id: registrationId },
      include: { tournament: true },
    });

    if (!registration) {
      throw new AppError('Registration not found', 404);
    }

    const perm = await checkTournamentPermission(organizerUserId, registration.tournamentId);
    if (!perm.allowed) {
      throw new AppError(
        'You do not have permission to manage registrations for this tournament',
        403,
      );
    }

    // If approving, check tournament capacity
    if (
      input.status === RegistrationStatus.APPROVED &&
      registration.status !== RegistrationStatus.APPROVED
    ) {
      const approvedCount = await prisma.registration.count({
        where: {
          tournamentId: registration.tournamentId,
          status: RegistrationStatus.APPROVED,
        },
      });

      if (approvedCount >= registration.tournament.maxTeams) {
        throw new AppError(
          `Cannot approve: tournament capacity of ${registration.tournament.maxTeams} teams reached`,
          400,
        );
      }
    }

    const updated = await prisma.registration.update({
      where: { id: registrationId },
      data: { status: input.status },
      include: {
        team: { select: { id: true, name: true, tag: true } },
        players: true,
      },
    });

    return updated;
  }

  async getTournamentRegistrations(tournamentId: string) {
    const registrations = await prisma.registration.findMany({
      where: { tournamentId },
      orderBy: { createdAt: 'asc' },
      include: {
        team: {
          select: {
            id: true,
            name: true,
            tag: true,
            captain: { select: { id: true, displayName: true, email: true } },
          },
        },
        players: true,
      },
    });

    return registrations;
  }
}

export const registrationsService = new RegistrationsService();
