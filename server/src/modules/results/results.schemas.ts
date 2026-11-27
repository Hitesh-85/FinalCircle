import { z } from 'zod';

export const teamResultItemSchema = z.object({
  teamId: z.string().uuid('Valid teamId is required'),
  placement: z.coerce
    .number()
    .int()
    .min(1, 'Placement must be at least 1')
    .max(16, 'Placement cannot exceed 16'),
  kills: z.coerce.number().int().min(0, 'Kills cannot be negative'),
});

export const submitResultsSchema = z.object({
  results: z
    .array(teamResultItemSchema)
    .min(2, 'At least 2 teams are required to submit results')
    .max(16, 'A BGMI lobby has at most 16 teams')
    .superRefine((items, ctx) => {
      const placements = new Set<number>();
      const teams = new Set<string>();

      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        if (!item) continue;

        if (placements.has(item.placement)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Duplicate placement detected: Rank ${item.placement} assigned to multiple teams`,
            path: [i, 'placement'],
          });
        }
        placements.add(item.placement);

        if (teams.has(item.teamId)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Duplicate team detected in submission',
            path: [i, 'teamId'],
          });
        }
        teams.add(item.teamId);
      }
    }),
});

export const editResultSchema = z.object({
  placement: z.coerce.number().int().min(1).max(16).optional(),
  kills: z.coerce.number().int().min(0).optional(),
  reason: z.string().min(5, 'Reason for result edit is required for audit log').max(200),
});

export type TeamResultItem = z.infer<typeof teamResultItemSchema>;
export type SubmitResultsInput = z.infer<typeof submitResultsSchema>;
export type EditResultInput = z.infer<typeof editResultSchema>;
