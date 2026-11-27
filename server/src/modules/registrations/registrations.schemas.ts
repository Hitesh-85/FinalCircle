import { z } from 'zod';
import { RegistrationStatus } from '@prisma/client';

export const registerTournamentSchema = z.object({
  teamId: z.string().uuid('Valid team ID is required'),
  inviteCode: z.string().optional(),
  selectedMemberIds: z
    .array(z.string().uuid())
    .min(4, 'You must register at least 4 squad members for BGMI battle royale')
    .max(6, 'A tournament squad cannot exceed 6 members (4 active + 2 substitutes)'),
});

export const updateRegistrationStatusSchema = z.object({
  status: z.enum([RegistrationStatus.APPROVED, RegistrationStatus.REJECTED]),
});

export type RegisterTournamentInput = z.infer<typeof registerTournamentSchema>;
export type UpdateRegistrationStatusInput = z.infer<typeof updateRegistrationStatusSchema>;
