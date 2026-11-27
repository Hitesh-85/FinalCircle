import { z } from 'zod';
import { OrgMemberRole, OrganizationStatus } from '@prisma/client';

export const createOrgSchema = z.object({
  name: z.string().min(2, 'Organization name must be at least 2 characters').max(50),
  description: z.string().max(500).optional(),
});

export const addOrgMemberSchema = z.object({
  userEmail: z.string().email('Valid email is required'),
  role: z.enum([OrgMemberRole.SCOREKEEPER, OrgMemberRole.COMMENTATOR], {
    message: 'Role must be SCOREKEEPER or COMMENTATOR',
  }),
});

export const verifyOrgSchema = z.object({
  status: z.enum([OrganizationStatus.VERIFIED, OrganizationStatus.REJECTED]),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type AddOrgMemberInput = z.infer<typeof addOrgMemberSchema>;
export type VerifyOrgInput = z.infer<typeof verifyOrgSchema>;
