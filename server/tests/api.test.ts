import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';

describe('FinalCircle Backend Integration Tests', () => {
  const app = createApp();
  let userToken: string;
  let sampleTournamentSlug: string;
  let sampleTournamentId: string;

  beforeAll(async () => {
    const tournament = await prisma.tournament.findFirst({
      where: { slug: 'bgmi-pro-showdown-s1' },
    });
    if (tournament) {
      sampleTournamentSlug = tournament.slug;
      sampleTournamentId = tournament.id;
    }
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('GET /health returns status ok', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.service).toBe('finalcircle-server');
  });

  it('POST /auth/register creates a new user and returns JWT tokens', async () => {
    const uniqueEmail = `test_${Date.now()}@finalcircle.gg`;
    const res = await request(app).post('/auth/register').send({
      email: uniqueEmail,
      password: 'password123',
      displayName: 'Test Player',
    });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe(uniqueEmail);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();

    userToken = res.body.accessToken;
  });

  it('POST /auth/login successfully authenticates valid credentials', async () => {
    const res = await request(app).post('/auth/login').send({
      email: 'admin@finalcircle.gg',
      password: 'password123',
    });

    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('admin@finalcircle.gg');
    expect(res.body.accessToken).toBeDefined();
  });

  it('GET /auth/me returns profile for authenticated user', async () => {
    const res = await request(app).get('/auth/me').set('Authorization', `Bearer ${userToken}`);

    expect(res.status).toBe(200);
    expect(res.body.email).toBeDefined();
    expect(res.body.displayName).toBe('Test Player');
  });

  it('GET /auth/me rejects missing or invalid token with 401', async () => {
    const res = await request(app).get('/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.error.message).toContain('Missing Bearer token');
  });

  it('GET /tournaments returns seeded public tournaments list', async () => {
    const res = await request(app).get('/tournaments');
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
    expect(res.body.meta).toBeDefined();
  });

  it('GET /tournaments/:slug returns tournament details and matches', async () => {
    if (!sampleTournamentSlug) return;
    const res = await request(app).get(`/tournaments/${sampleTournamentSlug}`);
    expect(res.status).toBe(200);
    expect(res.body.slug).toBe(sampleTournamentSlug);
    expect(res.body.matches).toBeInstanceOf(Array);
  });

  it('GET /tournaments/:id/scoreboard aggregates and ranks completed match results', async () => {
    if (!sampleTournamentId) return;
    const res = await request(app).get(`/tournaments/${sampleTournamentId}/scoreboard`);
    expect(res.status).toBe(200);
    expect(res.body.scoreboard).toBeInstanceOf(Array);
    expect(res.body.totalMatchesCompleted).toBe(3);

    // Verify ranks are 1, 2, 3...
    if (res.body.scoreboard.length > 0) {
      expect(res.body.scoreboard[0].rank).toBe(1);
      expect(res.body.scoreboard[0].totalPoints).toBeGreaterThanOrEqual(
        res.body.scoreboard[1]?.totalPoints ?? 0,
      );
    }
  });
});
