import { z } from 'zod';

export const createCommentarySchema = z.object({
  text: z.string().min(1, 'Commentary text cannot be empty').max(500),
});

export const updateAnnouncementSchema = z.object({
  announcement: z.string().max(1000).nullable(),
});

export type CreateCommentaryInput = z.infer<typeof createCommentarySchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
