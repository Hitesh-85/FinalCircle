import { describe, it, expect } from 'vitest';
import { createTournamentSchema } from '../src/modules/tournaments/tournaments.schemas.js';
import { HostType } from '@prisma/client';

describe('Self-Hosted Money Rule Enforcement', () => {
  const validFutureDate = new Date(Date.now() + 3600 * 1000 * 24);

  it('allows SELF_HOSTED tournament with null or undefined entryFee and prizePool', () => {
    const validSelfHosted = {
      title: 'College BGMI Championship',
      hostType: HostType.SELF_HOSTED,
      startsAt: validFutureDate,
      maxTeams: 16,
      entryFee: null,
      prizePool: null,
    };

    const parsed = createTournamentSchema.safeParse(validSelfHosted);
    expect(parsed.success).toBe(true);
  });

  it('rejects SELF_HOSTED tournament with entryFee > 0', () => {
    const invalidSelfHosted = {
      title: 'Paid College BGMI Cup',
      hostType: HostType.SELF_HOSTED,
      startsAt: validFutureDate,
      maxTeams: 16,
      entryFee: 100,
    };

    const parsed = createTournamentSchema.safeParse(invalidSelfHosted);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.includes('entryFee'));
      expect(issue?.message).toContain('Self-hosted tournaments cannot have an entry fee');
    }
  });

  it('rejects SELF_HOSTED tournament with prizePool > 0', () => {
    const invalidSelfHosted = {
      title: 'Prize Money Self-Host Cup',
      hostType: HostType.SELF_HOSTED,
      startsAt: validFutureDate,
      maxTeams: 16,
      prizePool: 5000,
    };

    const parsed = createTournamentSchema.safeParse(invalidSelfHosted);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.includes('prizePool'));
      expect(issue?.message).toContain('Self-hosted tournaments cannot have a prize pool');
    }
  });

  it('rejects SELF_HOSTED tournament exceeding max limit of 16 teams', () => {
    const oversizedSelfHosted = {
      title: 'Giant Self-Host Cup',
      hostType: HostType.SELF_HOSTED,
      startsAt: validFutureDate,
      maxTeams: 25,
    };

    const parsed = createTournamentSchema.safeParse(oversizedSelfHosted);
    expect(parsed.success).toBe(false);
    if (!parsed.success) {
      const issue = parsed.error.issues.find((i) => i.path.includes('maxTeams'));
      expect(issue?.message).toContain(
        'Self-hosted tournaments are capped at a maximum of 16 teams',
      );
    }
  });

  it('allows display-only entryFee and prizePool for ORGANIZATION tournaments', () => {
    const validOrgTournament = {
      title: 'Official Org Cup',
      hostType: HostType.ORGANIZATION,
      organizationId: '11111111-1111-1111-1111-111111111111',
      startsAt: validFutureDate,
      maxTeams: 32,
      entryFee: 500,
      prizePool: 50000,
      prizeDetails: '1st: ₹30,000 | 2nd: ₹20,000',
    };

    const parsed = createTournamentSchema.safeParse(validOrgTournament);
    expect(parsed.success).toBe(true);
  });
});
