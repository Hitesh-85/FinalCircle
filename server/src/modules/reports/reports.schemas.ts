import { z } from 'zod';

export const createReportSchema = z.object({
  targetType: z.enum(['TOURNAMENT', 'USER', 'RESULT']),
  targetId: z.string().min(1, 'Target ID is required'),
  reason: z
    .string()
    .min(5, 'Please provide a clear reason for the report (min 5 characters)')
    .max(1000),
});

export type CreateReportInput = z.infer<typeof createReportSchema>;
