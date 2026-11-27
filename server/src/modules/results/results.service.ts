import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkTournamentPermission } from '../organizations/permissions.js';
import {
  calculateMatchPoints,
  type PointsConfig,
  DEFAULT_POINTS_CONFIG,
} from '../../lib/points.js';
import { rankTeams, type TeamScoreboardEntry, type TeamMatchRecord } from '../../lib/ranking.js';
import { storage } from '../../lib/storage.js';
import { emitSocketEvent } from '../../sockets/events.js';
import type { TeamResultItem, EditResultInput } from './results.schemas.js';
import { OrgMemberRole, MatchStatus } from '@prisma/client';

export class ResultsService {
  async submitMatchResults(
    matchId: string,
    userId: string,
    teamResults: TeamResultItem[],
    proofFile?: Express.Multer.File,
  ) {
    if (!proofFile) {
      throw new AppError(
        'In-game standings screenshot is required as proof to submit results',
        400,
      );
    }

    const match = await prisma.match.findUnique({
      where: { id: matchId },
      include: {
        tournament: true,
        results: true,
      },
    });

    if (!match) {
      throw new AppError('Match not found', 404);
    }

    const perm = await checkTournamentPermission(userId, match.tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.SCOREKEEPER,
    ]);
    if (!perm.allowed) {
      throw new AppError('Permission denied to submit match results', 403);
    }

    const pointsConfig =
      (match.tournament.pointsConfig as unknown as PointsConfig) ?? DEFAULT_POINTS_CONFIG;

    // Save proof screenshot through storage abstraction
    const proofUrl = await storage.saveFile(proofFile);

    // Atomic database transaction:
    // 1. Save proof record
    // 2. Insert calculated results for all teams
    // 3. Update match to COMPLETED
    // 4. Record audit log
    const createdResults = await prisma.$transaction(async (tx) => {
      await tx.resultProof.create({
        data: {
          matchId,
          imageUrl: proofUrl,
          uploadedById: userId,
        },
      });

      const records = [];
      for (const item of teamResults) {
        const { placementPoints, killPoints, totalPoints } = calculateMatchPoints(
          item.placement,
          item.kills,
          pointsConfig,
        );

        const res = await tx.matchResult.upsert({
          where: {
            matchId_teamId: {
              matchId,
              teamId: item.teamId,
            },
          },
          update: {
            placement: item.placement,
            kills: item.kills,
            placementPoints,
            killPoints,
            totalPoints,
            submittedById: userId,
          },
          create: {
            matchId,
            teamId: item.teamId,
            placement: item.placement,
            kills: item.kills,
            placementPoints,
            killPoints,
            totalPoints,
            submittedById: userId,
          },
        });
        records.push(res);
      }

      await tx.match.update({
        where: { id: matchId },
        data: { status: MatchStatus.COMPLETED },
      });

      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'RESULT_SUBMITTED',
          entityType: 'Match',
          entityId: matchId,
          metadata: {
            teamCount: teamResults.length,
            proofUrl,
          },
        },
      });

      return records;
    });

    // Compute updated overall scoreboard and broadcast via WebSockets
    const scoreboard = await this.getTournamentScoreboard(match.tournamentId);
    emitSocketEvent(match.tournamentId, 'scoreboard:update', scoreboard);
    emitSocketEvent(match.tournamentId, 'match:status', {
      matchId: match.id,
      matchNumber: match.matchNumber,
      status: MatchStatus.COMPLETED,
    });

    return {
      message: 'Match results submitted and verified successfully',
      proofUrl,
      results: createdResults,
    };
  }

  async editMatchResult(resultId: string, userId: string, input: EditResultInput) {
    const existing = await prisma.matchResult.findUnique({
      where: { id: resultId },
      include: {
        match: {
          include: { tournament: true },
        },
      },
    });

    if (!existing) {
      throw new AppError('Match result not found', 404);
    }

    const perm = await checkTournamentPermission(userId, existing.match.tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.SCOREKEEPER,
    ]);
    if (!perm.allowed) {
      throw new AppError('Permission denied to edit results', 403);
    }

    const newPlacement = input.placement ?? existing.placement;
    const newKills = input.kills ?? existing.kills;

    // Check placement collision if placement changed
    if (input.placement && input.placement !== existing.placement) {
      const collision = await prisma.matchResult.findFirst({
        where: {
          matchId: existing.matchId,
          placement: input.placement,
          NOT: { id: resultId },
        },
      });
      if (collision) {
        throw new AppError(
          `Placement ${input.placement} is already assigned to another team in this match`,
          409,
        );
      }
    }

    const pointsConfig =
      (existing.match.tournament.pointsConfig as unknown as PointsConfig) ?? DEFAULT_POINTS_CONFIG;
    const { placementPoints, killPoints, totalPoints } = calculateMatchPoints(
      newPlacement,
      newKills,
      pointsConfig,
    );

    const updated = await prisma.$transaction(async (tx) => {
      const res = await tx.matchResult.update({
        where: { id: resultId },
        data: {
          placement: newPlacement,
          kills: newKills,
          placementPoints,
          killPoints,
          totalPoints,
        },
      });

      await tx.auditLog.create({
        data: {
          actorId: userId,
          action: 'RESULT_EDITED',
          entityType: 'MatchResult',
          entityId: resultId,
          metadata: {
            reason: input.reason,
            oldPlacement: existing.placement,
            newPlacement,
            oldKills: existing.kills,
            newKills,
          },
        },
      });

      return res;
    });

    // Broadcast updated scoreboard
    const scoreboard = await this.getTournamentScoreboard(existing.match.tournamentId);
    emitSocketEvent(existing.match.tournamentId, 'scoreboard:update', scoreboard);

    return updated;
  }

  async getTournamentScoreboard(tournamentId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        matches: {
          where: { status: MatchStatus.COMPLETED },
          orderBy: { matchNumber: 'asc' },
          include: {
            results: {
              include: {
                team: { select: { id: true, name: true, tag: true } },
              },
            },
          },
        },
      },
    });

    if (!tournament) {
      throw new AppError('Tournament not found', 404);
    }

    const teamEntriesMap = new Map<string, TeamScoreboardEntry>();

    for (const match of tournament.matches) {
      for (const res of match.results) {
        let entry = teamEntriesMap.get(res.teamId);
        if (!entry) {
          entry = {
            teamId: res.teamId,
            teamName: res.team.name,
            teamTag: res.team.tag,
            matchesPlayed: 0,
            totalPoints: 0,
            firstPlaceWins: 0,
            totalPlacementPoints: 0,
            totalKills: 0,
            lastMatchPlacement: 999,
            matchRecords: [],
          };
          teamEntriesMap.set(res.teamId, entry);
        }

        entry.matchesPlayed += 1;
        entry.totalPoints += res.totalPoints;
        if (res.placement === 1) {
          entry.firstPlaceWins += 1;
        }
        entry.totalPlacementPoints += res.placementPoints;
        entry.totalKills += res.kills;
        entry.lastMatchPlacement = res.placement;

        const record: TeamMatchRecord = {
          matchNumber: match.matchNumber,
          placement: res.placement,
          kills: res.kills,
          placementPoints: res.placementPoints,
          killPoints: res.killPoints,
          totalPoints: res.totalPoints,
        };
        entry.matchRecords.push(record);
      }
    }

    const rawList = Array.from(teamEntriesMap.values());
    const ranked = rankTeams(rawList);

    return {
      tournamentId,
      tournamentTitle: tournament.title,
      totalMatchesCompleted: tournament.matches.length,
      scoreboard: ranked,
    };
  }
}

export const resultsService = new ResultsService();
