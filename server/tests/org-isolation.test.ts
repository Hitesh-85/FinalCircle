import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { signAccessToken } from '../src/lib/jwt.js';
import {
  UserRole,
  OrgMemberRole,
  HostType,
  TournamentStatus,
  MatchStatus,
  OrganizationStatus,
} from '@prisma/client';

describe('Cross-Organization HTTP API Isolation & Access Control', () => {
  const app = createApp();

  let tokenOrgAOwner: string;
  let tokenOrgBOwner: string;
  let tokenOrgAScorekeeper: string;

  let orgAId: string;
  let orgBId: string;
  let tournamentAId: string;
  let tournamentBId: string;
  let matchBId: string;

  beforeAll(async () => {
    // 1. Create Org A Owner & Scorekeeper
    const userA = await prisma.user.upsert({
      where: { email: 'owner_alpha@iso.gg' },
      update: {},
      create: {
        email: 'owner_alpha@iso.gg',
        displayName: 'Alpha Owner',
        passwordHash: 'dummy_hash',
        role: UserRole.USER,
      },
    });
    tokenOrgAOwner = signAccessToken({ userId: userA.id, email: userA.email, role: userA.role });

    const scorekeeperA = await prisma.user.upsert({
      where: { email: 'scorekeeper_alpha@iso.gg' },
      update: {},
      create: {
        email: 'scorekeeper_alpha@iso.gg',
        displayName: 'Alpha Scorekeeper',
        passwordHash: 'dummy_hash',
        role: UserRole.USER,
      },
    });
    tokenOrgAScorekeeper = signAccessToken({
      userId: scorekeeperA.id,
      email: scorekeeperA.email,
      role: scorekeeperA.role,
    });

    const orgA = await prisma.organization.upsert({
      where: { name: 'Alpha Esports Org' },
      update: {},
      create: {
        name: 'Alpha Esports Org',
        status: OrganizationStatus.VERIFIED,
        ownerId: userA.id,
        members: {
          create: [
            { userId: userA.id, role: OrgMemberRole.OWNER },
            { userId: scorekeeperA.id, role: OrgMemberRole.SCOREKEEPER },
          ],
        },
      },
    });
    orgAId = orgA.id;

    // 2. Create Org B Owner
    const userB = await prisma.user.upsert({
      where: { email: 'owner_beta@iso.gg' },
      update: {},
      create: {
        email: 'owner_beta@iso.gg',
        displayName: 'Beta Owner',
        passwordHash: 'dummy_hash',
        role: UserRole.USER,
      },
    });
    tokenOrgBOwner = signAccessToken({ userId: userB.id, email: userB.email, role: userB.role });

    const orgB = await prisma.organization.upsert({
      where: { name: 'Beta Esports Org' },
      update: {},
      create: {
        name: 'Beta Esports Org',
        status: OrganizationStatus.VERIFIED,
        ownerId: userB.id,
        members: {
          create: [{ userId: userB.id, role: OrgMemberRole.OWNER }],
        },
      },
    });
    orgBId = orgB.id;

    // 3. Create Tournament for Org A
    const tournA = await prisma.tournament.upsert({
      where: { slug: 'alpha-championship-2026' },
      update: {},
      create: {
        title: 'Alpha Championship 2026',
        slug: 'alpha-championship-2026',
        hostType: HostType.ORGANIZATION,
        organizationId: orgAId,
        status: TournamentStatus.REGISTRATION_OPEN,
        startsAt: new Date(Date.now() + 86400000),
        pointsConfig: {},
      },
    });
    tournamentAId = tournA.id;

    // 4. Create Tournament & Match for Org B
    const tournB = await prisma.tournament.upsert({
      where: { slug: 'beta-invitational-2026' },
      update: {},
      create: {
        title: 'Beta Invitational 2026',
        slug: 'beta-invitational-2026',
        hostType: HostType.ORGANIZATION,
        organizationId: orgBId,
        status: TournamentStatus.REGISTRATION_OPEN,
        startsAt: new Date(Date.now() + 86400000),
        pointsConfig: {},
      },
    });
    tournamentBId = tournB.id;

    const matchB = await prisma.match.upsert({
      where: {
        tournamentId_matchNumber: {
          tournamentId: tournamentBId,
          matchNumber: 1,
        },
      },
      update: {},
      create: {
        tournamentId: tournamentBId,
        matchNumber: 1,
        mapName: 'Erangel',
        scheduledAt: new Date(Date.now() + 3600000),
        status: MatchStatus.UPCOMING,
      },
    });
    matchBId = matchB.id;
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('rejects Org A Owner trying to update Org B tournament details (403 Forbidden)', async () => {
    const res = await request(app)
      .patch(`/tournaments/${tournamentBId}`)
      .set('Authorization', `Bearer ${tokenOrgAOwner}`)
      .send({
        pinnedAnnouncement: 'Hacked announcement from Org A',
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/permission/i);
  });

  it('rejects Org A Scorekeeper trying to create matches on Org B tournament (403 Forbidden)', async () => {
    const res = await request(app)
      .post(`/tournaments/${tournamentBId}/matches`)
      .set('Authorization', `Bearer ${tokenOrgAScorekeeper}`)
      .send({
        matchNumber: 99,
        mapName: 'Miramar',
        scheduledAt: new Date(Date.now() + 7200000).toISOString(),
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/permission/i);
  });

  it('rejects Org A staff trying to change Org B match status to LIVE (403 Forbidden)', async () => {
    const res = await request(app)
      .patch(`/matches/${matchBId}/status`)
      .set('Authorization', `Bearer ${tokenOrgAOwner}`)
      .send({
        status: MatchStatus.LIVE,
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/permission/i);
  });

  it('rejects Org A staff trying to set room credentials on Org B match (403 Forbidden)', async () => {
    const res = await request(app)
      .put(`/matches/${matchBId}/room`)
      .set('Authorization', `Bearer ${tokenOrgAOwner}`)
      .send({
        roomId: '1234567',
        roomPassword: 'secretpassword',
        releaseAt: new Date().toISOString(),
      });

    expect(res.status).toBe(403);
    expect(res.body.error.message).toMatch(/permission/i);
  });

  it('allows Org B Owner to legitimately manage Org B tournament and match (200 OK)', async () => {
    expect(tournamentAId).toBeDefined();
    // Org B owner updates announcement
    const updateRes = await request(app)
      .patch(`/tournaments/${tournamentBId}`)
      .set('Authorization', `Bearer ${tokenOrgBOwner}`)
      .send({
        pinnedAnnouncement: 'Welcome to official Beta Invitational!',
      });

    expect(updateRes.status).toBe(200);
    expect(updateRes.body.pinnedAnnouncement).toBe('Welcome to official Beta Invitational!');

    // Org B owner sets room credentials
    const roomRes = await request(app)
      .put(`/matches/${matchBId}/room`)
      .set('Authorization', `Bearer ${tokenOrgBOwner}`)
      .send({
        roomId: 'BETA-ROOM-101',
        roomPassword: 'beta-password-2026',
        releaseAt: new Date().toISOString(),
      });

    expect(roomRes.status).toBe(200);
    expect(roomRes.body.message).toContain('Room credentials updated successfully');
  });
});
