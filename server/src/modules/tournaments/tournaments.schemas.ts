import { z } from 'zod';
import { HostType, TournamentVisibility, TournamentStatus, StreamPlatform } from '@prisma/client';

export const createTournamentSchema = z
  .object({
    title: z.string().min(3, 'Title must be at least 3 characters').max(100),
    description: z.string().max(2000).optional(),
    rules: z.string().max(5000).optional(),
    bannerUrl: z.string().optional(),
    hostType: z.nativeEnum(HostType),
    organizationId: z.string().min(1, 'organizationId is required').optional(),
    visibility: z.nativeEnum(TournamentVisibility).default(TournamentVisibility.PUBLIC),
    inviteCode: z.string().min(4).max(20).optional(),
    city: z.string().max(50).optional(),
    startsAt: z.coerce.date().refine((d) => d > new Date(), 'Start time must be in the future'),
    maxTeams: z.coerce.number().int().min(2).max(32).default(16),
    pointsConfig: z
      .object({
        killPoints: z.number().default(1),
        placements: z.record(z.string(), z.number()),
      })
      .optional(),
    entryFee: z.coerce.number().int().min(0).nullable().optional(),
    prizePool: z.coerce.number().int().min(0).nullable().optional(),
    prizeDetails: z.string().max(500).optional(),
    streamUrl: z.string().url().optional(),
  })
  .superRefine((data, ctx) => {
    // 1. Enforce strict money rule for self-hosted events
    if (data.hostType === HostType.SELF_HOSTED) {
      if (data.entryFee !== undefined && data.entryFee !== null && data.entryFee > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Self-hosted tournaments cannot have an entry fee. No money fields are permitted.',
          path: ['entryFee'],
        });
      }
      if (data.prizePool !== undefined && data.prizePool !== null && data.prizePool > 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message:
            'Self-hosted tournaments cannot have a prize pool. No money fields are permitted.',
          path: ['prizePool'],
        });
      }
      if (data.maxTeams > 16) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Self-hosted tournaments are capped at a maximum of 16 teams per event.',
          path: ['maxTeams'],
        });
      }
    }

    // 2. Organization events must specify their organizationId
    if (data.hostType === HostType.ORGANIZATION && !data.organizationId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'organizationId is required when hostType is ORGANIZATION',
        path: ['organizationId'],
      });
    }

    // 3. Invite-only events must supply an invite code
    if (data.visibility === TournamentVisibility.INVITE_ONLY && !data.inviteCode) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'inviteCode is required for invite-only tournaments',
        path: ['inviteCode'],
      });
    }
  });

export const updateTournamentSchema = z.object({
  title: z.string().min(3).max(100).optional(),
  description: z.string().max(2000).optional(),
  rules: z.string().max(5000).optional(),
  bannerUrl: z.string().optional(),
  city: z.string().max(50).optional(),
  startsAt: z.coerce.date().optional(),
  maxTeams: z.coerce.number().int().min(2).max(32).optional(),
  streamUrl: z.string().url().optional(),
  replayUrl: z.string().url().optional(),
  pinnedAnnouncement: z.string().max(1000).optional(),
});

export const queryTournamentSchema = z.object({
  status: z.nativeEnum(TournamentStatus).optional(),
  city: z.string().optional(),
  hostType: z.nativeEnum(HostType).optional(),
  search: z.string().optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type CreateTournamentInput = z.infer<typeof createTournamentSchema>;
export type UpdateTournamentInput = z.infer<typeof updateTournamentSchema>;
export type QueryTournamentInput = z.infer<typeof queryTournamentSchema>;

/**
 * Utility: extracts platform and video/channel ID from YouTube or Twitch URLs
 */
export function parseStreamUrl(url: string): { platform: StreamPlatform; streamId: string } | null {
  try {
    const parsed = new URL(url);

    // YouTube: youtube.com/watch?v=XYZ or youtu.be/XYZ or youtube.com/live/XYZ
    if (parsed.hostname.includes('youtube.com') || parsed.hostname.includes('youtu.be')) {
      if (parsed.hostname.includes('youtu.be')) {
        const id = parsed.pathname.slice(1).split('?')[0];
        return id ? { platform: StreamPlatform.YOUTUBE, streamId: id } : null;
      }
      if (parsed.pathname.startsWith('/live/')) {
        const id = parsed.pathname.replace('/live/', '').split('?')[0];
        return id ? { platform: StreamPlatform.YOUTUBE, streamId: id } : null;
      }
      const v = parsed.searchParams.get('v');
      return v ? { platform: StreamPlatform.YOUTUBE, streamId: v } : null;
    }

    // Twitch: twitch.tv/channel_name
    if (parsed.hostname.includes('twitch.tv')) {
      const channel = parsed.pathname.slice(1).split('/')[0]?.split('?')[0];
      return channel ? { platform: StreamPlatform.TWITCH, streamId: channel.toLowerCase() } : null;
    }

    return null;
  } catch {
    return null;
  }
}
