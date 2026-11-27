import { prisma } from '../../lib/prisma.js';
import type { CreateReportInput } from './reports.schemas.js';
import { ReportStatus } from '@prisma/client';

export class ReportsService {
  async submitReport(reporterId: string, input: CreateReportInput) {
    const report = await prisma.report.create({
      data: {
        reporterId,
        targetType: input.targetType,
        targetId: input.targetId,
        reason: input.reason,
        status: ReportStatus.PENDING,
      },
      include: {
        reporter: { select: { id: true, displayName: true, email: true } },
      },
    });

    return report;
  }
}

export const reportsService = new ReportsService();
