import { z } from 'zod';
import { TeamMemberRole } from '@prisma/client';

export const createTeamSchema = z.object({
  name: z.string().min(2, 'Team name must be at least 2 characters').max(30),
  tag: z.string().min(2, 'Team tag must be 2 to 6 characters').max(6),
  captainInGameName: z.string().min(2, 'In-game name must be at least 2 characters').max(20),
  captainInGameId: z.string().min(5, 'BGMI ID must be at least 5 digits').max(15),
});

export const updateTeamSchema = z.object({
  name: z.string().min(2).max(30).optional(),
  tag: z.string().min(2).max(6).optional(),
});

export const addMemberSchema = z.object({
  userEmail: z.string().email('Valid player email is required'),
  inGameName: z.string().min(2, 'In-game name must be at least 2 characters').max(20),
  inGameId: z.string().min(5, 'BGMI ID must be at least 5 digits').max(15),
  role: z.nativeEnum(TeamMemberRole).default(TeamMemberRole.PLAYER),
});

export const updateMemberSchema = z.object({
  inGameName: z.string().min(2).max(20).optional(),
  inGameId: z.string().min(5).max(15).optional(),
  role: z.nativeEnum(TeamMemberRole).optional(),
});

export type CreateTeamInput = z.infer<typeof createTeamSchema>;
export type UpdateTeamInput = z.infer<typeof updateTeamSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberInput = z.infer<typeof updateMemberSchema>;
