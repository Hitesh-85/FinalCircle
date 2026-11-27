import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { checkTournamentPermission } from '../organizations/permissions.js';
import { emitSocketEvent } from '../../sockets/events.js';
import { OrgMemberRole } from '@prisma/client';

export class CommentaryService {
  async postCommentary(matchId: string, authorId: string, text: string) {
    const match = await prisma.match.findUnique({
      where: { id: matchId },
    });

    if (!match) {
      throw new AppError('Match not found', 404);
    }

    const perm = await checkTournamentPermission(authorId, match.tournamentId, [
      OrgMemberRole.OWNER,
      OrgMemberRole.COMMENTATOR,
    ]);
    if (!perm.allowed) {
      throw new AppError(
        'Permission denied: Only organization commentators can post commentary',
        403,
      );
    }

    const post = await prisma.commentaryPost.create({
      data: {
        matchId,
        authorId,
        text,
      },
      include: {
        author: { select: { id: true, displayName: true } },
      },
    });

    // Broadcast live commentary event
    emitSocketEvent(match.tournamentId, 'commentary:new', {
      id: post.id,
      matchId,
      text: post.text,
      author: post.author.displayName,
      createdAt: post.createdAt,
    });

    return post;
  }

  async getMatchCommentary(matchId: string, page = 1, limit = 50) {
    const skip = (page - 1) * limit;

    const [total, posts] = await Promise.all([
      prisma.commentaryPost.count({ where: { matchId } }),
      prisma.commentaryPost.findMany({
        where: { matchId },
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
        include: {
          author: { select: { id: true, displayName: true } },
        },
      }),
    ]);

    return {
      data: posts,
      meta: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  }

  async setPinnedAnnouncement(tournamentId: string, userId: string, announcement: string | null) {
    const perm = await checkTournamentPermission(userId, tournamentId, [OrgMemberRole.OWNER]);
    if (!perm.allowed) {
      throw new AppError('Permission denied: Only tournament hosts can update announcements', 403);
    }

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: { pinnedAnnouncement: announcement },
    });

    // Broadcast live announcement update
    emitSocketEvent(tournamentId, 'announcement:update', {
      tournamentId,
      pinnedAnnouncement: announcement,
    });

    return updated;
  }
}

export const commentaryService = new CommentaryService();
