import { z } from 'zod';
import { MatchStatus } from '@prisma/client';

export const createMatchSchema = z.object({
  matchNumber: z.coerce.number().int().min(1, 'Match number must be at least 1'),
  mapName: z.string().min(2, 'Map name is required').max(30),
  scheduledAt: z.coerce.date(),
  streamOverride: z.string().url().optional(),
});

export const updateMatchStatusSchema = z.object({
  status: z.enum([MatchStatus.LIVE, MatchStatus.COMPLETED]),
});

export const setRoomCredentialsSchema = z.object({
  roomId: z.string().min(1, 'Room ID is required').max(50),
  roomPassword: z.string().min(1, 'Room Password is required').max(50),
  releaseAt: z.coerce.date(),
});

export type CreateMatchInput = z.infer<typeof createMatchSchema>;
export type UpdateMatchStatusInput = z.infer<typeof updateMatchStatusSchema>;
export type SetRoomCredentialsInput = z.infer<typeof setRoomCredentialsSchema>;
