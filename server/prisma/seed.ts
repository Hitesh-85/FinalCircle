import {
  PrismaClient,
  UserRole,
  HostType,
  TournamentStatus,
  MatchStatus,
  RegistrationStatus,
  OrgMemberRole,
  OrganizationStatus,
  StreamPlatform,
} from '@prisma/client';
import bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// Default BGMI official tournament points matrix
const DEFAULT_POINTS_CONFIG = {
  killPoints: 1,
  placements: {
    '1': 15,
    '2': 12,
    '3': 10,
    '4': 8,
    '5': 6,
    '6': 4,
    '7': 2,
    '8': 1,
    '9': 0,
    '10': 0,
    '11': 0,
    '12': 0,
    '13': 0,
    '14': 0,
    '15': 0,
    '16': 0,
  },
};

async function main() {
  console.log('Seeding FinalCircle database...');

  // Common password hash for test accounts
  const passwordHash = await bcrypt.hash('password123', 10);

  // 1. Create Platform Admin
  const admin = await prisma.user.upsert({
    where: { email: 'admin@finalcircle.gg' },
    update: {},
    create: {
      email: 'admin@finalcircle.gg',
      displayName: 'System Admin',
      passwordHash,
      role: UserRole.ADMIN,
    },
  });

  // 2. Create Org Owner & Verified Organization
  const orgOwner = await prisma.user.upsert({
    where: { email: 'owner@esportsarena.gg' },
    update: {},
    create: {
      email: 'owner@esportsarena.gg',
      displayName: 'Arena Esports Owner',
      passwordHash,
      role: UserRole.USER,
    },
  });

  const scorekeeper = await prisma.user.upsert({
    where: { email: 'scorer@esportsarena.gg' },
    update: {},
    create: {
      email: 'scorer@esportsarena.gg',
      displayName: 'Official Scorer',
      passwordHash,
      role: UserRole.USER,
    },
  });

  const commentator = await prisma.user.upsert({
    where: { email: 'caster@esportsarena.gg' },
    update: {},
    create: {
      email: 'caster@esportsarena.gg',
      displayName: 'Apex Caster',
      passwordHash,
      role: UserRole.USER,
    },
  });

  const verifiedOrg = await prisma.organization.upsert({
    where: { name: 'Arena Esports India' },
    update: {},
    create: {
      name: 'Arena Esports India',
      description: 'Premier collegiate and tier-2 BGMI tournament organizers.',
      ownerId: orgOwner.id,
      status: OrganizationStatus.VERIFIED,
      verifiedAt: new Date(),
      members: {
        create: [
          { userId: orgOwner.id, role: OrgMemberRole.OWNER },
          { userId: scorekeeper.id, role: OrgMemberRole.SCOREKEEPER },
          { userId: commentator.id, role: OrgMemberRole.COMMENTATOR },
        ],
      },
    },
  });

  // 3. Create Sample Teams and Players
  const teamConfigs = [
    {
      name: 'Team Soulmates',
      tag: 'SOUL',
      email: 'soul@finalcircle.gg',
      ign: 'SoulMortal',
      bgmiId: '5123456781',
    },
    {
      name: 'GodLike Warriors',
      tag: 'GODL',
      email: 'godl@finalcircle.gg',
      ign: 'GodLJonathan',
      bgmiId: '5123456782',
    },
    {
      name: 'Team XSpark',
      tag: 'TX',
      email: 'tx@finalcircle.gg',
      ign: 'TXScout',
      bgmiId: '5123456783',
    },
    {
      name: 'Reckoning Esports',
      tag: 'RCK',
      email: 'rck@finalcircle.gg',
      ign: 'RCKPunk',
      bgmiId: '5123456784',
    },
    {
      name: 'Entity Gaming',
      tag: 'ENT',
      email: 'ent@finalcircle.gg',
      ign: 'ENTSecret',
      bgmiId: '5123456785',
    },
    {
      name: 'Blind Esports',
      tag: 'BLIND',
      email: 'blind@finalcircle.gg',
      ign: 'BlindSpower',
      bgmiId: '5123456786',
    },
  ];

  const createdTeams = [];

  for (const cfg of teamConfigs) {
    const user = await prisma.user.upsert({
      where: { email: cfg.email },
      update: {},
      create: {
        email: cfg.email,
        displayName: `${cfg.tag} Captain`,
        passwordHash,
      },
    });

    const team = await prisma.team.upsert({
      where: { name: cfg.name },
      update: {},
      create: {
        name: cfg.name,
        tag: cfg.tag,
        captainId: user.id,
        members: {
          create: {
            userId: user.id,
            inGameName: cfg.ign,
            inGameId: cfg.bgmiId,
            role: 'CAPTAIN',
          },
        },
      },
    });

    createdTeams.push({ team, user, cfg });
  }

  // 4. Completed Sample Tournament with Matches and Scoreboard Data
  const sampleTournament = await prisma.tournament.upsert({
    where: { slug: 'bgmi-pro-showdown-s1' },
    update: {},
    create: {
      title: 'BGMI Pro Showdown Season 1',
      slug: 'bgmi-pro-showdown-s1',
      description: 'The ultimate weekend showdown featuring top community squads.',
      rules:
        '1. BGMI standard esports rules. 2. Mobile devices only, emulators prohibited. 3. End-screen screenshots required.',
      hostType: HostType.ORGANIZATION,
      organizationId: verifiedOrg.id,
      city: 'Mumbai',
      startsAt: new Date(Date.now() - 3600 * 1000 * 48), // 2 days ago
      maxTeams: 16,
      status: TournamentStatus.COMPLETED,
      pointsConfig: DEFAULT_POINTS_CONFIG,
      entryFee: 0,
      prizePool: 50000,
      prizeDetails: '1st: ₹25,000 | 2nd: ₹15,000 | 3rd: ₹10,000',
      streamPlatform: StreamPlatform.YOUTUBE,
      streamId: 'dQw4w9WgXcQ',
      pinnedAnnouncement: 'Tournament completed! Congratulations to the champions Team Soulmates!',
    },
  });

  // Register teams to sample tournament
  const registrations = [];
  for (const { team, user, cfg } of createdTeams) {
    const reg = await prisma.registration.upsert({
      where: {
        tournamentId_teamId: {
          tournamentId: sampleTournament.id,
          teamId: team.id,
        },
      },
      update: {},
      create: {
        tournamentId: sampleTournament.id,
        teamId: team.id,
        status: RegistrationStatus.APPROVED,
        players: {
          create: {
            userId: user.id,
            inGameName: cfg.ign,
            inGameId: cfg.bgmiId,
          },
        },
      },
    });
    registrations.push(reg);
  }

  // 5. Create 3 Matches (Erangel, Miramar, Sanhok) with Results
  const matchMaps = [
    { matchNumber: 1, mapName: 'Erangel' },
    { matchNumber: 2, mapName: 'Miramar' },
    { matchNumber: 3, mapName: 'Sanhok' },
  ];

  // Placements and kills for 6 teams across 3 matches
  const matchResultData = [
    // Match 1
    [
      { teamIdx: 0, placement: 1, kills: 10 }, // Soul: 15 + 10 = 25
      { teamIdx: 1, placement: 2, kills: 8 }, // GodL: 12 + 8 = 20
      { teamIdx: 2, placement: 3, kills: 6 }, // TX: 10 + 6 = 16
      { teamIdx: 3, placement: 4, kills: 3 }, // RCK: 8 + 3 = 11
      { teamIdx: 4, placement: 5, kills: 2 }, // ENT: 6 + 2 = 8
      { teamIdx: 5, placement: 6, kills: 1 }, // Blind: 4 + 1 = 5
    ],
    // Match 2
    [
      { teamIdx: 1, placement: 1, kills: 12 }, // GodL: 15 + 12 = 27
      { teamIdx: 0, placement: 2, kills: 7 }, // Soul: 12 + 7 = 19
      { teamIdx: 3, placement: 3, kills: 5 }, // RCK: 10 + 5 = 15
      { teamIdx: 2, placement: 4, kills: 4 }, // TX: 8 + 4 = 12
      { teamIdx: 5, placement: 5, kills: 3 }, // Blind: 6 + 3 = 9
      { teamIdx: 4, placement: 6, kills: 0 }, // ENT: 4 + 0 = 4
    ],
    // Match 3
    [
      { teamIdx: 0, placement: 1, kills: 8 }, // Soul: 15 + 8 = 23
      { teamIdx: 2, placement: 2, kills: 9 }, // TX: 12 + 9 = 21
      { teamIdx: 1, placement: 3, kills: 4 }, // GodL: 10 + 4 = 14
      { teamIdx: 4, placement: 4, kills: 5 }, // ENT: 8 + 5 = 13
      { teamIdx: 3, placement: 5, kills: 2 }, // RCK: 6 + 2 = 8
      { teamIdx: 5, placement: 6, kills: 2 }, // Blind: 4 + 2 = 6
    ],
  ];

  for (const mapCfg of matchMaps) {
    const match = await prisma.match.upsert({
      where: {
        tournamentId_matchNumber: {
          tournamentId: sampleTournament.id,
          matchNumber: mapCfg.matchNumber,
        },
      },
      update: {},
      create: {
        tournamentId: sampleTournament.id,
        matchNumber: mapCfg.matchNumber,
        mapName: mapCfg.mapName,
        scheduledAt: new Date(
          sampleTournament.startsAt.getTime() + mapCfg.matchNumber * 3600 * 1000,
        ),
        status: MatchStatus.COMPLETED,
        roomCredential: {
          create: {
            roomId: `ROOM_FC_${mapCfg.matchNumber}00`,
            roomPassword: `PASS_${mapCfg.matchNumber}23`,
            releaseAt: new Date(
              sampleTournament.startsAt.getTime() + (mapCfg.matchNumber - 0.25) * 3600 * 1000,
            ),
          },
        },
      },
    });

    // Proof screenshot record
    await prisma.resultProof.create({
      data: {
        matchId: match.id,
        imageUrl: `/uploads/proofs/match_${mapCfg.matchNumber}_score.png`,
        uploadedById: scorekeeper.id,
      },
    });

    // Insert results
    const resultsForMatch = matchResultData[mapCfg.matchNumber - 1];
    if (resultsForMatch) {
      for (const res of resultsForMatch) {
        const team = createdTeams[res.teamIdx]?.team;
        if (!team) continue;

        const placementPoints =
          DEFAULT_POINTS_CONFIG.placements[
            String(res.placement) as keyof typeof DEFAULT_POINTS_CONFIG.placements
          ] ?? 0;
        const killPoints = res.kills * DEFAULT_POINTS_CONFIG.killPoints;
        const totalPoints = placementPoints + killPoints;

        await prisma.matchResult.upsert({
          where: {
            matchId_teamId: {
              matchId: match.id,
              teamId: team.id,
            },
          },
          update: {},
          create: {
            matchId: match.id,
            teamId: team.id,
            placement: res.placement,
            kills: res.kills,
            placementPoints,
            killPoints,
            totalPoints,
            submittedById: scorekeeper.id,
          },
        });
      }
    }
  }

  // 6. Create Audit Log Entry
  await prisma.auditLog.create({
    data: {
      actorId: admin.id,
      action: 'ORGANIZATION_VERIFIED',
      entityType: 'Organization',
      entityId: verifiedOrg.id,
      metadata: { reason: 'Initial seed verification' },
    },
  });

  console.log('Seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error('Error during seeding:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
