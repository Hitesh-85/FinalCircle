import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { prisma } from '../src/lib/prisma.js';
import { signAccessToken } from '../src/lib/jwt.js';
import {
  UserRole,
  HostType,
  TournamentStatus,
  MatchStatus,
  RegistrationStatus,
  TeamMemberRole,
} from '@prisma/client';

describe('End-to-End Core Platform Workflow Test', () => {
  const app = createApp();

  // Test state
  let organizerToken: string;
  let organizerId: string;
  let player1Token: string;
  let player1Id: string;
  let player2Token: string;
  let team1Id: string;
  let team2Id: string;
  let team1MemberIds: string[];
  let team2MemberIds: string[];
  let tournamentId: string;
  let tournamentSlug: string;
  let registration1Id: string;
  let registration2Id: string;
  let matchId: string;

  beforeAll(async () => {
    // 1. Create tournament organizer with unique email to avoid self-host 3-active tournament limit
    const uniqueOrganizerEmail = `core_organizer_${Date.now()}@flow.gg`;
    const organizer = await prisma.user.create({
      data: {
        email: uniqueOrganizerEmail,
        displayName: 'College Host Lead',
        passwordHash: 'dummy_hash',
        role: UserRole.USER,
      },
    });
    organizerId = organizer.id;
    organizerToken = signAccessToken({
      userId: organizer.id,
      email: organizer.email,
      role: organizer.role,
    });
  });

  afterAll(async () => {
    await prisma.$disconnect();
  });

  it('Step 1: Visitor browses tournaments without logging in (GET /tournaments)', async () => {
    const res = await request(app).get('/tournaments');
    expect(res.status).toBe(200);
    expect(res.body.data).toBeInstanceOf(Array);
  });

  it('Step 2: Two visitors register new user accounts (POST /auth/register)', async () => {
    // Player 1
    const res1 = await request(app)
      .post('/auth/register')
      .send({
        email: `captain1_${Date.now()}@flow.gg`,
        password: 'password123',
        displayName: 'Captain Immortal',
      });
    expect(res1.status).toBe(201);
    player1Id = res1.body.user.id;
    player1Token = res1.body.accessToken;

    // Player 2
    const res2 = await request(app)
      .post('/auth/register')
      .send({
        email: `captain2_${Date.now()}@flow.gg`,
        password: 'password123',
        displayName: 'Captain Shadow',
      });
    expect(res2.status).toBe(201);
    player2Token = res2.body.accessToken;
  });

  it('Step 3: Players create their respective BGMI teams (POST /teams) and assemble 4-player rosters', async () => {
    // Team 1
    const res1 = await request(app)
      .post('/teams')
      .set('Authorization', `Bearer ${player1Token}`)
      .send({
        name: `Immortal Kings ${Date.now()}`,
        tag: 'IK',
        captainInGameName: 'IK_Immortal',
        captainInGameId: '512345678',
      });
    expect(res1.status).toBe(201);
    expect(res1.body.captainId).toBe(player1Id);
    team1Id = res1.body.id;

    // Add 3 squad members to team 1 to complete the 4-player BGMI squad
    const u2 = await prisma.user.create({
      data: { email: `p2_${Date.now()}@flow.gg`, displayName: 'Sniper', passwordHash: 'h' },
    });
    const u3 = await prisma.user.create({
      data: { email: `p3_${Date.now()}@flow.gg`, displayName: 'Rusher', passwordHash: 'h' },
    });
    const u4 = await prisma.user.create({
      data: { email: `p4_${Date.now()}@flow.gg`, displayName: 'Medic', passwordHash: 'h' },
    });

    const t1m1Id = res1.body.members[0].id;
    const t1m2 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team1Id } },
        user: { connect: { id: u2.id } },
        inGameName: 'IK_Sniper',
        inGameId: '512345679',
        role: TeamMemberRole.PLAYER,
      },
    });
    const t1m3 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team1Id } },
        user: { connect: { id: u3.id } },
        inGameName: 'IK_Rusher',
        inGameId: '512345680',
        role: TeamMemberRole.PLAYER,
      },
    });
    const t1m4 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team1Id } },
        user: { connect: { id: u4.id } },
        inGameName: 'IK_Medic',
        inGameId: '512345681',
        role: TeamMemberRole.PLAYER,
      },
    });
    team1MemberIds = [t1m1Id, t1m2.id, t1m3.id, t1m4.id];

    // Team 2
    const res2 = await request(app)
      .post('/teams')
      .set('Authorization', `Bearer ${player2Token}`)
      .send({
        name: `Shadow Strikers ${Date.now()}`,
        tag: 'SS',
        captainInGameName: 'SS_Shadow',
        captainInGameId: '598765432',
      });
    expect(res2.status).toBe(201);
    team2Id = res2.body.id;

    const u5 = await prisma.user.create({
      data: { email: `p5_${Date.now()}@flow.gg`, displayName: 'Blaze', passwordHash: 'h' },
    });
    const u6 = await prisma.user.create({
      data: { email: `p6_${Date.now()}@flow.gg`, displayName: 'Phantom', passwordHash: 'h' },
    });
    const u7 = await prisma.user.create({
      data: { email: `p7_${Date.now()}@flow.gg`, displayName: 'Ghost', passwordHash: 'h' },
    });

    const t2m1Id = res2.body.members[0].id;
    const t2m2 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team2Id } },
        user: { connect: { id: u5.id } },
        inGameName: 'SS_Blaze',
        inGameId: '598765433',
        role: TeamMemberRole.PLAYER,
      },
    });
    const t2m3 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team2Id } },
        user: { connect: { id: u6.id } },
        inGameName: 'SS_Phantom',
        inGameId: '598765434',
        role: TeamMemberRole.PLAYER,
      },
    });
    const t2m4 = await prisma.teamMember.create({
      data: {
        team: { connect: { id: team2Id } },
        user: { connect: { id: u7.id } },
        inGameName: 'SS_Ghost',
        inGameId: '598765435',
        role: TeamMemberRole.PLAYER,
      },
    });
    team2MemberIds = [t2m1Id, t2m2.id, t2m3.id, t2m4.id];
  });

  it('Step 4: Organizer creates a self-hosted tournament in DRAFT (POST /tournaments)', async () => {
    const uniqueTitle = `College BGMI Championship ${Date.now()}`;
    const res = await request(app)
      .post('/tournaments')
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        title: uniqueTitle,
        hostType: HostType.SELF_HOSTED,
        visibility: 'PUBLIC',
        startsAt: new Date(Date.now() + 86400000).toISOString(),
        city: 'Mumbai',
        description: 'Inter-college BGMI showcase event',
      });

    expect(res.status).toBe(201);
    expect(res.body.id).toBeDefined();
    expect(res.body.slug).toBeDefined();
    expect(res.body.status).toBe(TournamentStatus.DRAFT);

    tournamentId = res.body.id;
    tournamentSlug = res.body.slug;
    expect(tournamentSlug).toBeDefined();
  });

  it('Step 5: Organizer publishes tournament to open registration (POST /tournaments/:id/publish)', async () => {
    const res = await request(app)
      .post(`/tournaments/${tournamentId}/publish`)
      .set('Authorization', `Bearer ${organizerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(TournamentStatus.REGISTRATION_OPEN);
  });

  it('Step 6: Teams register for tournament with roster snapshot (POST /tournaments/:id/registrations)', async () => {
    // Team 1 Registration
    const res1 = await request(app)
      .post(`/tournaments/${tournamentId}/registrations`)
      .set('Authorization', `Bearer ${player1Token}`)
      .send({
        teamId: team1Id,
        selectedMemberIds: team1MemberIds,
      });
    expect(res1.status).toBe(201);
    expect(res1.body.status).toBe(RegistrationStatus.PENDING);
    registration1Id = res1.body.id;

    // Team 2 Registration
    const res2 = await request(app)
      .post(`/tournaments/${tournamentId}/registrations`)
      .set('Authorization', `Bearer ${player2Token}`)
      .send({
        teamId: team2Id,
        selectedMemberIds: team2MemberIds,
      });
    expect(res2.status).toBe(201);
    expect(res2.body.status).toBe(RegistrationStatus.PENDING);
    registration2Id = res2.body.id;
  });

  it('Step 7: Organizer approves both team registrations (PATCH /registrations/:id/status)', async () => {
    const res1 = await request(app)
      .patch(`/registrations/${registration1Id}/status`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ status: RegistrationStatus.APPROVED });
    expect(res1.status).toBe(200);
    expect(res1.body.status).toBe(RegistrationStatus.APPROVED);

    const res2 = await request(app)
      .patch(`/registrations/${registration2Id}/status`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ status: RegistrationStatus.APPROVED });
    expect(res2.status).toBe(200);
    expect(res2.body.status).toBe(RegistrationStatus.APPROVED);
  });

  it('Step 8: Organizer creates Match 1 for the tournament (POST /tournaments/:id/matches)', async () => {
    const res = await request(app)
      .post(`/tournaments/${tournamentId}/matches`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        matchNumber: 1,
        mapName: 'Erangel',
        scheduledAt: new Date(Date.now() + 1800000).toISOString(),
      });

    expect(res.status).toBe(201);
    expect(res.body.matchNumber).toBe(1);
    expect(res.body.status).toBe(MatchStatus.UPCOMING);

    matchId = res.body.id;
  });

  it('Step 9: Organizer sets room credentials with past release time (PUT /matches/:id/room)', async () => {
    const pastRelease = new Date(Date.now() - 60000).toISOString();
    const res = await request(app)
      .put(`/matches/${matchId}/room`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({
        roomId: 'FLOW-BGMI-999',
        roomPassword: 'safe-password',
        releaseAt: pastRelease,
      });

    expect(res.status).toBe(200);
    expect(res.body.message).toContain('Room credentials updated successfully');
  });

  it('Step 10: Approved captain retrieves room credentials (GET /matches/:id/room)', async () => {
    const res = await request(app)
      .get(`/matches/${matchId}/room`)
      .set('Authorization', `Bearer ${player1Token}`);

    expect(res.status).toBe(200);
    expect(res.body.roomId).toBe('FLOW-BGMI-999');
    expect(res.body.roomPassword).toBe('safe-password');
  });

  it('Step 11: Organizer starts match -> changes status to LIVE (PATCH /matches/:id/status)', async () => {
    const res = await request(app)
      .patch(`/matches/${matchId}/status`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .send({ status: MatchStatus.LIVE });

    expect(res.status).toBe(200);
    expect(res.body.status).toBe(MatchStatus.LIVE);

    // Verify tournament status automatically switched to ONGOING
    const tourn = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    expect(tourn?.status).toBe(TournamentStatus.ONGOING);
  });

  it('Step 12: Scorekeeper submits match results with screenshot proof in single transaction (POST /matches/:id/results)', async () => {
    const sampleProof = Buffer.from('fake-screenshot-bytes-image-data');

    const res = await request(app)
      .post(`/matches/${matchId}/results`)
      .set('Authorization', `Bearer ${organizerToken}`)
      .field(
        'results',
        JSON.stringify([
          { teamId: team1Id, placement: 1, kills: 12 }, // Winner: 15 + 12 = 27 pts
          { teamId: team2Id, placement: 2, kills: 6 }, // 2nd: 12 + 6 = 18 pts
        ]),
      )
      .attach('proof', sampleProof, {
        filename: 'standings_match1.png',
        contentType: 'image/png',
      });

    expect(res.status).toBe(201);
    expect(res.body.message).toContain('Match results submitted');
    expect(res.body.results).toHaveLength(2);

    // Verify Match status became COMPLETED
    const match = await prisma.match.findUnique({ where: { id: matchId } });
    expect(match?.status).toBe(MatchStatus.COMPLETED);

    // Verify Audit Log was recorded
    const audit = await prisma.auditLog.findFirst({
      where: {
        actorId: organizerId,
        action: 'RESULT_SUBMITTED',
        entityId: matchId,
      },
    });
    expect(audit).toBeDefined();
  });

  it('Step 13: Visitor views public live scoreboard and confirms re-ranked leaderboard (GET /tournaments/:id/scoreboard)', async () => {
    const res = await request(app).get(`/tournaments/${tournamentId}/scoreboard`);

    expect(res.status).toBe(200);
    expect(res.body.totalMatchesCompleted).toBe(1);
    expect(res.body.scoreboard).toHaveLength(2);

    const leader = res.body.scoreboard[0];
    expect(leader.rank).toBe(1);
    expect(leader.teamId).toBe(team1Id);
    expect(leader.firstPlaceWins).toBe(1);
    expect(leader.totalPlacementPoints).toBe(15);
    expect(leader.totalKills).toBe(12);
    expect(leader.totalPoints).toBe(27);

    const runnerUp = res.body.scoreboard[1];
    expect(runnerUp.rank).toBe(2);
    expect(runnerUp.teamId).toBe(team2Id);
    expect(runnerUp.totalPlacementPoints).toBe(12);
    expect(runnerUp.totalKills).toBe(6);
    expect(runnerUp.totalPoints).toBe(18);
  });
});
