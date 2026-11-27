import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { signAccessToken } from '../src/lib/jwt.js';
import { UserRole, HostType, TournamentStatus, MatchStatus } from '@prisma/client';

describe('Security & Data Privacy Integration Tests', () => {
  const app = createApp();

  let adminToken: string;
  let regularUserToken: string;
  let testTournamentSlug: string;
  let testTournamentId: string;
  let testMatchId: string;

  beforeAll(async () => {
    // 1. Create test admin
    const admin = await prisma.user.upsert({
      where: { email: 'sec_admin@finalcircle.gg' },
      update: {},
      create: {
        email: 'sec_admin@finalcircle.gg',
        displayName: 'Sec Admin',
        passwordHash: 'hash',
        role: UserRole.ADMIN,
      },
    });
    adminToken = signAccessToken({ userId: admin.id, email: admin.email, role: admin.role });

    // 2. Create regular user (not registered in the tournament)
    const regular = await prisma.user.upsert({
      where: { email: 'sec_random@finalcircle.gg' },
      update: {},
      create: {
        email: 'sec_random@finalcircle.gg',
        displayName: 'Sec Random Player',
        passwordHash: 'hash',
        role: UserRole.USER,
      },
    });
    regularUserToken = signAccessToken({
      userId: regular.id,
      email: regular.email,
      role: regular.role,
    });

    // 3. Create test tournament with a match and room credentials
    const tournament = await prisma.tournament.upsert({
      where: { slug: 'sec-test-tournament' },
      update: {},
      create: {
        title: 'Security Verification Tournament',
        slug: 'sec-test-tournament',
        hostType: HostType.SELF_HOSTED,
        hostUserId: admin.id,
        status: TournamentStatus.ONGOING,
        startsAt: new Date(),
        pointsConfig: {},
      },
    });
    testTournamentSlug = tournament.slug;
    testTournamentId = tournament.id;

    const match = await prisma.match.upsert({
      where: {
        tournamentId_matchNumber: {
          tournamentId: testTournamentId,
          matchNumber: 1,
        },
      },
      update: {},
      create: {
        tournamentId: testTournamentId,
        matchNumber: 1,
        mapName: 'Erangel',
        scheduledAt: new Date(),
        status: MatchStatus.LIVE,
      },
    });
    testMatchId = match.id;

    // Set secret room credentials releasing in future
    const futureRelease = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24h in future
    await prisma.roomCredential.upsert({
      where: { matchId: testMatchId },
      update: {
        roomId: 'SECRET_BGMI_ROOM_888',
        roomPassword: 'SUPER_SECRET_PIN_999',
        releaseAt: futureRelease,
      },
      create: {
        matchId: testMatchId,
        roomId: 'SECRET_BGMI_ROOM_888',
        roomPassword: 'SUPER_SECRET_PIN_999',
        releaseAt: futureRelease,
      },
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  describe('File Upload Security Guardrails', () => {
    it('rejects non-image file uploads with 400 Bad Request', async () => {
      const textBuffer = Buffer.from('This is a text file, not an image proof');

      const res = await request(app)
        .post(`/matches/${testMatchId}/results`)
        .set('Authorization', `Bearer ${adminToken}`)
        .field(
          'results',
          JSON.stringify([
            { teamId: '00000000-0000-0000-0000-000000000001', placement: 1, kills: 5 },
          ]),
        )
        .attach('proof', textBuffer, {
          filename: 'standings.txt',
          contentType: 'text/plain',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Only image files/i);
    });

    it('rejects PDF or executable files with 400 Bad Request', async () => {
      const pdfBuffer = Buffer.from('%PDF-1.4 ... fake pdf content');

      const res = await request(app)
        .post(`/matches/${testMatchId}/results`)
        .set('Authorization', `Bearer ${adminToken}`)
        .field('results', '[]')
        .attach('proof', pdfBuffer, {
          filename: 'exploit.pdf',
          contentType: 'application/pdf',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/Only image files/i);
    });

    it('rejects file uploads exceeding the 5MB size limit with 400 Bad Request', async () => {
      // 5.5 MB dummy buffer
      const largeBuffer = Buffer.alloc(5.5 * 1024 * 1024);

      const res = await request(app)
        .post(`/matches/${testMatchId}/results`)
        .set('Authorization', `Bearer ${adminToken}`)
        .field('results', '[]')
        .attach('proof', largeBuffer, {
          filename: 'huge_screenshot.png',
          contentType: 'image/png',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.message).toMatch(/File size limit exceeded/i);
    });
  });

  describe('Room Credentials Confidentiality', () => {
    it('never leaks room credentials or passwords in public tournament endpoints', async () => {
      const res = await request(app).get(`/tournaments/${testTournamentSlug}`);

      expect(res.status).toBe(200);
      expect(res.body.matches).toBeDefined();

      const responseString = JSON.stringify(res.body);
      expect(responseString).not.toContain('SECRET_BGMI_ROOM_888');
      expect(responseString).not.toContain('SUPER_SECRET_PIN_999');
      expect(responseString).not.toContain('roomCredential');
      expect(responseString).not.toContain('roomPassword');
    });

    it('rejects unauthenticated requests to retrieve room credentials (401 Unauthorized)', async () => {
      const res = await request(app).get(`/matches/${testMatchId}/room`);
      expect(res.status).toBe(401);
      expect(res.body.error.message).toContain('Missing Bearer token');
    });

    it('rejects authenticated users who are not approved squad members (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/matches/${testMatchId}/room`)
        .set('Authorization', `Bearer ${regularUserToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.message).toContain('Access denied');
    });
  });

  describe('Self-Hosted Tournament Money Validation', () => {
    it('strictly forbids entry fee on self-hosted tournament creation', async () => {
      const res = await request(app)
        .post('/tournaments')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          title: 'Illegal Money Tournament',
          hostType: 'SELF_HOSTED',
          visibility: 'PUBLIC',
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          entryFee: 500, // FORBIDDEN for SELF_HOSTED
        });

      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).toContain(
        'Self-hosted tournaments cannot have an entry fee',
      );
    });

    it('strictly forbids prize pool on self-hosted tournament creation', async () => {
      const res = await request(app)
        .post('/tournaments')
        .set('Authorization', `Bearer ${regularUserToken}`)
        .send({
          title: 'Illegal Prize Tournament',
          hostType: 'SELF_HOSTED',
          visibility: 'PUBLIC',
          startsAt: new Date(Date.now() + 86400000).toISOString(),
          prizePool: 10000, // FORBIDDEN for SELF_HOSTED
        });

      expect(res.status).toBe(400);
      expect(JSON.stringify(res.body)).toContain(
        'Self-hosted tournaments cannot have a prize pool',
      );
    });
  });
});
