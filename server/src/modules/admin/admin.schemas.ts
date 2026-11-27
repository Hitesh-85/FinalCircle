import { z } from 'zod';
import { ReportStatus, OrganizationStatus } from '@prisma/client';

export const resolveReportSchema = z.object({
  status: z.enum([ReportStatus.RESOLVED, ReportStatus.DISMISSED]),
});

export const banUserSchema = z.object({
  isBanned: z.boolean(),
  reason: z.string().min(3).max(500),
});

export const removeTournamentSchema = z.object({
  reason: z.string().min(3).max(500),
});

export const verifyOrgSchema = z.object({
  status: z.enum([OrganizationStatus.VERIFIED, OrganizationStatus.REJECTED]),
});
