import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../middleware/errorHandler.js';
import { ReportStatus, TournamentStatus, OrganizationStatus } from '@prisma/client';

export class AdminService {
  async getVerificationQueue() {
    const orgs = await prisma.organization.findMany({
      where: { status: OrganizationStatus.PENDING },
      include: {
        owner: { select: { id: true, displayName: true, email: true } },
        members: {
          include: {
            user: { select: { id: true, displayName: true, email: true } },
          },
        },
      },
      orderBy: { createdAt: 'asc' },
    });
    return orgs;
  }

  async verifyOrganization(orgId: string, adminId: string, status: OrganizationStatus) {
    const org = await prisma.organization.findUnique({ where: { id: orgId } });
    if (!org) {
      throw new AppError('Organization not found', 404);
    }

    const updated = await prisma.organization.update({
      where: { id: orgId },
      data: {
        status,
        verifiedAt: status === OrganizationStatus.VERIFIED ? new Date() : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: `ORGANIZATION_${status}`,
        entityType: 'Organization',
        entityId: orgId,
        metadata: { status },
      },
    });

    return updated;
  }

  async getReportsQueue(status?: ReportStatus) {
    const reports = await prisma.report.findMany({
      where: status ? { status } : undefined,
      orderBy: { createdAt: 'desc' },
      include: {
        reporter: { select: { id: true, displayName: true, email: true } },
      },
    });
    return reports;
  }

  async resolveReport(reportId: string, adminId: string, status: ReportStatus) {
    const report = await prisma.report.findUnique({ where: { id: reportId } });
    if (!report) {
      throw new AppError('Report not found', 404);
    }

    const updated = await prisma.report.update({
      where: { id: reportId },
      data: { status },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: `REPORT_${status}`,
        entityType: 'Report',
        entityId: reportId,
        metadata: { status },
      },
    });

    return updated;
  }

  async setUserBanStatus(targetUserId: string, adminId: string, isBanned: boolean, reason: string) {
    if (targetUserId === adminId) {
      throw new AppError('Admin cannot ban themselves', 400);
    }

    const user = await prisma.user.findUnique({ where: { id: targetUserId } });
    if (!user) {
      throw new AppError('User not found', 404);
    }

    const updated = await prisma.user.update({
      where: { id: targetUserId },
      data: { isBanned },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: isBanned ? 'USER_BANNED' : 'USER_UNBANNED',
        entityType: 'User',
        entityId: targetUserId,
        metadata: { reason },
      },
    });

    return {
      message: `User ${isBanned ? 'banned' : 'unbanned'} successfully`,
      user: { id: updated.id, email: updated.email, isBanned: updated.isBanned },
    };
  }

  async removeTournament(tournamentId: string, adminId: string, reason: string) {
    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) {
      throw new AppError('Tournament not found', 404);
    }

    const updated = await prisma.tournament.update({
      where: { id: tournamentId },
      data: { status: TournamentStatus.CANCELLED },
    });

    await prisma.auditLog.create({
      data: {
        actorId: adminId,
        action: 'TOURNAMENT_REMOVED_BY_ADMIN',
        entityType: 'Tournament',
        entityId: tournamentId,
        metadata: { reason },
      },
    });

    return updated;
  }
}

export const adminService = new AdminService();
