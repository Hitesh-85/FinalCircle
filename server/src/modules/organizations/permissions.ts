import { prisma } from '../../lib/prisma.js';
import { OrgMemberRole, UserRole, HostType } from '@prisma/client';
import { AppError } from '../../middleware/errorHandler.js';

export interface TournamentPermissionResult {
  allowed: boolean;
  role?: OrgMemberRole | 'HOST_USER' | 'ADMIN';
  organizationId?: string | null;
}

/**
 * Robust permission evaluator:
 * Determines if a user has authority to act on a tournament.
 * Guarantees that a member of Organization A can NEVER manage an event of Organization B.
 */
export async function checkTournamentPermission(
  userId: string,
  tournamentId: string,
  allowedRoles?: OrgMemberRole[],
): Promise<TournamentPermissionResult> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, isBanned: true },
  });

  if (!user || user.isBanned) {
    return { allowed: false };
  }

  // Platform admin can manage any tournament
  if (user.role === UserRole.ADMIN) {
    return { allowed: true, role: 'ADMIN' };
  }

  const tournament = await prisma.tournament.findUnique({
    where: { id: tournamentId },
    select: {
      id: true,
      hostType: true,
      hostUserId: true,
      organizationId: true,
    },
  });

  if (!tournament) {
    throw new AppError('Tournament not found', 404);
  }

  // Self-hosted tournament: only the host user who created it has access
  if (tournament.hostType === HostType.SELF_HOSTED) {
    if (tournament.hostUserId === userId) {
      return { allowed: true, role: 'HOST_USER' };
    }
    return { allowed: false };
  }

  // Organization-hosted tournament
  if (tournament.hostType === HostType.ORGANIZATION && tournament.organizationId) {
    const membership = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: {
          organizationId: tournament.organizationId,
          userId,
        },
      },
    });

    if (!membership) {
      // User is not even in this organization
      return { allowed: false };
    }

    // Organization owner has unconditional permission across all org tournaments
    if (membership.role === OrgMemberRole.OWNER) {
      return {
        allowed: true,
        role: OrgMemberRole.OWNER,
        organizationId: tournament.organizationId,
      };
    }

    // If specific roles are required (e.g. SCOREKEEPER for scores), check if user's role matches
    if (allowedRoles && allowedRoles.length > 0) {
      if (allowedRoles.includes(membership.role)) {
        return { allowed: true, role: membership.role, organizationId: tournament.organizationId };
      }
      return { allowed: false, role: membership.role, organizationId: tournament.organizationId };
    }

    // Any valid org staff role allowed
    return { allowed: true, role: membership.role, organizationId: tournament.organizationId };
  }

  return { allowed: false };
}
