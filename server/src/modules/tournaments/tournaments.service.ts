import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkTournamentPermission } from '../organizations/permissions.js';
import { DEFAULT_POINTS_CONFIG } from '../../lib/points.js';
import {
  type CreateTournamentInput,
  type UpdateTournamentInput,
  type QueryTournamentInput,
  parseStreamUrl,
} from './tournaments.schemas.js';
import { HostType, TournamentStatus, OrganizationStatus, OrgMemberRole } from '@prisma/client';

export class TournamentsService {
  private generateSlug(title: string): string {
    const base = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '');
    const randomHex = Math.random().toString(36).substring(2, 7);
    return `${base}-${randomHex}`;
  }

  async createTournament(userId: string, input: CreateTournamentInput) {
    // 1. Self-hosted validation and user active caps
    if (input.hostType === HostType.SELF_HOSTED) {
      const activeTournamentsCount = await prisma.tournament.count({
        where: {
          hostUserId: userId,
          status: {
            in: [
              TournamentStatus.DRAFT,
              TournamentStatus.REGISTRATION_OPEN,
              TournamentStatus.ONGOING,
            ],
          },
        },
      });

      if (activeTournamentsCount >= 3) {
        throw new AppError(
          'Self-host limit reached: You can have at most 3 active tournaments simultaneously.',
          400,
        );
      }
    }

    // 2. Organization validation: must be VERIFIED and user must be an OWNER or SCOREKEEPER
    if (input.hostType === HostType.ORGANIZATION && input.organizationId) {
      const org = await prisma.organization.findUnique({
        where: { id: input.organizationId },
        include: { members: true },
      });

      if (!org) {
        throw new AppError('Organization not found', 404);
      }

      if (org.status !== OrganizationStatus.VERIFIED) {
        throw new AppError(
          'Only verified organizations can host official organization tournaments',
          403,
        );
      }

      const membership = org.members.find((m) => m.userId === userId);
      if (
        !membership ||
        (membership.role !== OrgMemberRole.OWNER && membership.role !== OrgMemberRole.SCOREKEEPER)
      ) {
        throw new AppError('Only organization owners or scorekeepers can create tournaments', 403);
      }
    }

    // 3. Parse stream URL if provided
    let streamPlatform = null;
    let streamId = null;
    if (input.streamUrl) {
      const parsedStream = parseStreamUrl(input.streamUrl);
      if (parsedStream) {
        streamPlatform = parsedStream.platform;
        streamId = parsedStream.streamId;
      }
    }

    const slug = this.generateSlug(input.title);

    const tournament = await prisma.tournament.create({
      data: {
        title: input.title,
        slug,
        description: input.description,
        rules: input.rules,
        bannerUrl: input.bannerUrl,
        hostType: input.hostType,
        hostUserId: input.hostType === HostType.SELF_HOSTED ? userId : null,
        organizationId: input.hostType === HostType.ORGANIZATION ? input.organizationId : null,
        visibility: input.visibility,
        inviteCode: input.inviteCode,
        city: input.city,
        startsAt: input.startsAt,
        maxTeams: input.maxTeams,
        status: TournamentStatus.DRAFT,
        pointsConfig: input.pointsConfig ?? (DEFAULT_POINTS_CONFIG as unknown as object),
        // Enforce DB check constraint compliance: SELF_HOSTED must have null entryFee and prizePool
        entryFee: input.hostType === HostType.SELF_HOSTED ? null : (input.entryFee ?? null),
        prizePool: input.hostType === HostType.SELF_HOSTED ? null : (input.prizePool ?? null),
        prizeDetails: input.hostType === HostType.SELF_HOSTED ? null : input.prizeDetails,
        streamPlatform,
        streamId,
      },
      include: {
        hostUser: { select: { id: true, displayName: true } },
        organization: { select: { id: true, name: true, status: true } },
      },
    });

    return tournament;
  }

  async getTournaments(query: QueryTournamentInput) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 12;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {
      // By default public tournaments or ongoing/completed
      visibility: 'PUBLIC',
    };

    if (query.status) {
      where.status = query.status;
    }
    if (query.city) {
      where.city = { contains: query.city, mode: 'insensitive' };
    }
    if (query.hostType) {
      where.hostType = query.hostType;
    }
    if (query.search) {
      where.title = { contains: query.search, mode: 'insensitive' };
    }

    const [total, tournaments] = await Promise.all([
      prisma.tournament.count({ where }),
      prisma.tournament.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ startsAt: 'asc' }],
        include: {
          hostUser: { select: { id: true, displayName: true } },
          organization: { select: { id: true, name: true, status: true } },
          _count: { select: { registrations: true, matches: true } },
        },
      }),
    ]);

    return {
      data: tournaments,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getTournamentBySlug(slug: string, inviteCodeAttempt?: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { slug },
      include: {
        hostUser: { select: { id: true, displayName: true } },
        organization: { select: { id: true, name: true, status: true } },
        matches: {
          orderBy: { matchNumber: 'asc' },
          select: {
            id: true,
            matchNumber: true,
            mapName: true,
            scheduledAt: true,
            status: true,
            streamOverride: true,
          },
        },
        registrations: {
          where: { status: 'APPROVED' },
          include: {
            team: {
              select: {
                id: true,
                name: true,
                tag: true,
                members: {
                  select: { id: true, inGameName: true, role: true },
                },
              },
            },
          },
        },
        _count: {
          select: { registrations: true, matches: true },
        },
      },
    });

    if (!tournament) {
      throw new AppError('Tournament not found', 404);
    }

    // Check invite-only access
    if (tournament.visibility === 'INVITE_ONLY') {
      if (tournament.inviteCode && tournament.inviteCode !== inviteCodeAttempt) {
        // Return limited view if invite code not verified
        return {
          id: tournament.id,
          title: tournament.title,
          slug: tournament.slug,
          visibility: tournament.visibility,
          isLocked: true,
          message: 'This tournament is invite-only. Enter the invite code to view full details.',
        };
      }
    }

    return tournament;
  }

  async updateTournament(id: string, userId: string, input: UpdateTournamentInput) {
    const perm = await checkTournamentPermission(userId, id);
    if (!perm.allowed) {
      throw new AppError('You do not have permission to manage this tournament', 403);
    }

    let streamPlatform = undefined;
    let streamId = undefined;
    if (input.streamUrl) {
      const parsedStream = parseStreamUrl(input.streamUrl);
      if (parsedStream) {
        streamPlatform = parsedStream.platform;
        streamId = parsedStream.streamId;
      }
    }

    const updated = await prisma.tournament.update({
      where: { id },
      data: {
        ...(input.title ? { title: input.title } : {}),
        ...(input.description !== undefined ? { description: input.description } : {}),
        ...(input.rules !== undefined ? { rules: input.rules } : {}),
        ...(input.bannerUrl !== undefined ? { bannerUrl: input.bannerUrl } : {}),
        ...(input.city !== undefined ? { city: input.city } : {}),
        ...(input.startsAt ? { startsAt: input.startsAt } : {}),
        ...(input.maxTeams ? { maxTeams: input.maxTeams } : {}),
        ...(input.replayUrl !== undefined ? { replayUrl: input.replayUrl } : {}),
        ...(input.pinnedAnnouncement !== undefined
          ? { pinnedAnnouncement: input.pinnedAnnouncement }
          : {}),
        ...(streamPlatform ? { streamPlatform } : {}),
        ...(streamId ? { streamId } : {}),
      },
    });

    return updated;
  }

  async publishTournament(id: string, userId: string) {
    const perm = await checkTournamentPermission(userId, id);
    if (!perm.allowed) {
      throw new AppError('You do not have permission to publish this tournament', 403);
    }

    const tournament = await prisma.tournament.findUnique({
      where: { id },
    });

    if (!tournament) {
      throw new AppError('Tournament not found', 404);
    }

    if (tournament.status !== TournamentStatus.DRAFT) {
      throw new AppError(`Cannot publish tournament with status "${tournament.status}"`, 400);
    }

    const updated = await prisma.tournament.update({
      where: { id },
      data: {
        status: TournamentStatus.REGISTRATION_OPEN,
      },
    });

    return updated;
  }
}

export const tournamentsService = new TournamentsService();
