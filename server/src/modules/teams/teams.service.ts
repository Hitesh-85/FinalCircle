import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import type { CreateTeamInput, UpdateTeamInput, AddMemberInput } from './teams.schemas.js';
import { TeamMemberRole } from '@prisma/client';

export class TeamsService {
  async createTeam(userId: string, input: CreateTeamInput) {
    const existing = await prisma.team.findUnique({
      where: { name: input.name },
    });
    if (existing) {
      throw new AppError('A team with this name already exists', 409);
    }

    const team = await prisma.team.create({
      data: {
        name: input.name,
        tag: input.tag.toUpperCase(),
        captainId: userId,
        members: {
          create: {
            userId,
            inGameName: input.captainInGameName,
            inGameId: input.captainInGameId,
            role: TeamMemberRole.CAPTAIN,
          },
        },
      },
      include: {
        members: true,
      },
    });

    return team;
  }

  async getTeamById(id: string) {
    const team = await prisma.team.findUnique({
      where: { id },
      include: {
        captain: {
          select: { id: true, displayName: true, email: true },
        },
        members: {
          include: {
            user: {
              select: { id: true, displayName: true, email: true },
            },
          },
        },
      },
    });

    if (!team) {
      throw new AppError('Team not found', 404);
    }

    return team;
  }

  async getMyTeams(userId: string) {
    const teams = await prisma.team.findMany({
      where: {
        OR: [{ captainId: userId }, { members: { some: { userId } } }],
      },
      include: {
        captain: {
          select: { id: true, displayName: true },
        },
        members: true,
      },
    });
    return teams;
  }

  async updateTeam(teamId: string, userId: string, input: UpdateTeamInput) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
    });

    if (!team) {
      throw new AppError('Team not found', 404);
    }

    if (team.captainId !== userId) {
      throw new AppError('Only the team captain can update team details', 403);
    }

    if (input.name && input.name !== team.name) {
      const nameConflict = await prisma.team.findUnique({
        where: { name: input.name },
      });
      if (nameConflict) {
        throw new AppError('A team with this name already exists', 409);
      }
    }

    const updated = await prisma.team.update({
      where: { id: teamId },
      data: {
        ...(input.name ? { name: input.name } : {}),
        ...(input.tag ? { tag: input.tag.toUpperCase() } : {}),
      },
      include: {
        members: true,
      },
    });

    return updated;
  }

  async addMember(teamId: string, captainId: string, input: AddMemberInput) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true },
    });

    if (!team) {
      throw new AppError('Team not found', 404);
    }

    if (team.captainId !== captainId) {
      throw new AppError('Only the team captain can manage the roster', 403);
    }

    if (team.members.length >= 6) {
      throw new AppError('Team roster is full (max 6 members: 4 starters + 2 substitutes)', 400);
    }

    const playerUser = await prisma.user.findUnique({
      where: { email: input.userEmail.toLowerCase() },
    });

    if (!playerUser) {
      throw new AppError(
        `User with email "${input.userEmail}" not found. Player must register first.`,
        404,
      );
    }

    // Check if player is already in this team
    const alreadyMember = team.members.some((m) => m.userId === playerUser.id);
    if (alreadyMember) {
      throw new AppError('This user is already a member of this team', 409);
    }

    // Check if inGameId is already registered in this team
    const duplicateId = team.members.some((m) => m.inGameId === input.inGameId);
    if (duplicateId) {
      throw new AppError('A player with this in-game ID already exists on this team', 409);
    }

    const member = await prisma.teamMember.create({
      data: {
        teamId,
        userId: playerUser.id,
        inGameName: input.inGameName,
        inGameId: input.inGameId,
        role: input.role,
      },
      include: {
        user: { select: { id: true, displayName: true, email: true } },
      },
    });

    return member;
  }

  async removeMember(teamId: string, captainId: string, memberId: string) {
    const team = await prisma.team.findUnique({
      where: { id: teamId },
      include: { members: true },
    });

    if (!team) {
      throw new AppError('Team not found', 404);
    }

    if (team.captainId !== captainId) {
      throw new AppError('Only the team captain can remove members', 403);
    }

    const targetMember = team.members.find((m) => m.id === memberId);
    if (!targetMember) {
      throw new AppError('Member not found in this team', 404);
    }

    if (targetMember.userId === captainId) {
      throw new AppError('The team captain cannot be removed from the team', 400);
    }

    await prisma.teamMember.delete({
      where: { id: memberId },
    });

    return { message: 'Member removed successfully' };
  }
}

export const teamsService = new TeamsService();
