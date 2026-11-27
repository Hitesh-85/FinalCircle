import { describe, it, expect } from 'vitest';
import { calculateMatchPoints, DEFAULT_POINTS_CONFIG } from '../src/lib/points.js';
import { rankTeams, type TeamScoreboardEntry } from '../src/lib/ranking.js';

describe('16-Team Realistic BGMI Tournament Match & Scoreboard Calculation', () => {
  // 16 Official BGMI Esports team names and tags
  const teams = [
    { id: 'team-1', name: 'Team Soul', tag: 'SOUL' },
    { id: 'team-2', name: 'GodLike Esports', tag: 'GODL' },
    { id: 'team-3', name: 'Blind Esports', tag: 'BLND' },
    { id: 'team-4', name: 'Entity Gaming', tag: 'ENT' },
    { id: 'team-5', name: 'Orangutan Gaming', tag: 'OG' },
    { id: 'team-6', name: 'Revenant Esports', tag: 'RNT' },
    { id: 'team-7', name: 'Gladiators Esports', tag: 'GLAD' },
    { id: 'team-8', name: 'Team XSpark', tag: 'TX' },
    { id: 'team-9', name: 'Hydra Official', tag: 'HYD' },
    { id: 'team-10', name: 'Carnival Gaming', tag: 'CG' },
    { id: 'team-11', name: 'Medal Esports', tag: 'MED' },
    { id: 'team-12', name: 'Global Esports', tag: 'GE' },
    { id: 'team-13', name: 'Gujarat Tigers', tag: 'GT' },
    { id: 'team-14', name: 'Big Brother Esports', tag: 'BB' },
    { id: 'team-15', name: 'Enigma Gaming', tag: 'EG' },
    { id: 'team-16', name: 'Team Insane', tag: 'INS' },
  ];

  it('calculates points accurately for all 16 placements in a BGMI battle royale match', () => {
    expect(teams).toHaveLength(16);
    // Expected placement points table
    const expectedPlacementPoints: Record<number, number> = {
      1: 15,
      2: 12,
      3: 10,
      4: 8,
      5: 6,
      6: 4,
      7: 2,
      8: 1,
      9: 0,
      10: 0,
      11: 0,
      12: 0,
      13: 0,
      14: 0,
      15: 0,
      16: 0,
    };

    // Realistic kill distribution across the lobby (summing to ~40-60 kills)
    const killsPerPlacement: Record<number, number> = {
      1: 11, // Winner with 11 kills
      2: 7, // 2nd with 7 kills
      3: 5, // 3rd with 5 kills
      4: 4, // 4th with 4 kills
      5: 6, // 5th with 6 kills
      6: 3, // 6th with 3 kills
      7: 2, // 7th with 2 kills
      8: 1, // 8th with 1 kill
      9: 4, // 9th early exit with high kills
      10: 2,
      11: 1,
      12: 0,
      13: 2,
      14: 0,
      15: 1,
      16: 0,
    };

    for (let placement = 1; placement <= 16; placement++) {
      const kills = killsPerPlacement[placement] ?? 0;
      const result = calculateMatchPoints(placement, kills, DEFAULT_POINTS_CONFIG);

      const expectedPlacement = expectedPlacementPoints[placement];
      const expectedKillPoints = kills * 1;
      const expectedTotal = expectedPlacement + expectedKillPoints;

      expect(result.placementPoints).toBe(expectedPlacement);
      expect(result.killPoints).toBe(expectedKillPoints);
      expect(result.totalPoints).toBe(expectedTotal);
    }
  });

  it('aggregates and ranks 16 teams over 3 matches with complete tie-breaking precision', () => {
    // Simulate 3 matches for all 16 teams
    // Match 1: Winner = Team 1 (SOUL), 2nd = Team 2 (GODL)
    // Match 2: Winner = Team 3 (BLND), 2nd = Team 4 (ENT)
    // Match 3: Winner = Team 2 (GODL), 2nd = Team 1 (SOUL)

    // Build realistic aggregated stats for all 16 teams
    const entries: TeamScoreboardEntry[] = [
      {
        teamId: 'team-1',
        teamName: 'Team Soul',
        teamTag: 'SOUL',
        matchesPlayed: 3,
        totalPoints: 52,
        firstPlaceWins: 1,
        totalPlacementPoints: 37, // 15 + 10 + 12
        totalKills: 15,
        lastMatchPlacement: 2,
        matchRecords: [],
      },
      {
        teamId: 'team-2',
        teamName: 'GodLike Esports',
        teamTag: 'GODL',
        matchesPlayed: 3,
        totalPoints: 52, // Tied in points with SOUL!
        firstPlaceWins: 1, // Tied in Chicken Dinners with SOUL!
        totalPlacementPoints: 35, // SOUL has 37, GODL has 35 (Tie-breaker 3 resolves this!)
        totalKills: 17,
        lastMatchPlacement: 1,
        matchRecords: [],
      },
      {
        teamId: 'team-3',
        teamName: 'Blind Esports',
        teamTag: 'BLND',
        matchesPlayed: 3,
        totalPoints: 46,
        firstPlaceWins: 1,
        totalPlacementPoints: 31,
        totalKills: 15,
        lastMatchPlacement: 4,
        matchRecords: [],
      },
      {
        teamId: 'team-4',
        teamName: 'Entity Gaming',
        teamTag: 'ENT',
        matchesPlayed: 3,
        totalPoints: 40,
        firstPlaceWins: 0,
        totalPlacementPoints: 26,
        totalKills: 14,
        lastMatchPlacement: 3,
        matchRecords: [],
      },
      // Team 5 & Team 6 tied on Total Points (35) AND Wins (0) AND Placement Points (20)
      // Tie-breaker 4 (Total Kills) will separate them!
      {
        teamId: 'team-5',
        teamName: 'Orangutan Gaming',
        teamTag: 'OG',
        matchesPlayed: 3,
        totalPoints: 35,
        firstPlaceWins: 0,
        totalPlacementPoints: 20,
        totalKills: 15, // OG has 15 kills -> Wins tie-breaker 4
        lastMatchPlacement: 6,
        matchRecords: [],
      },
      {
        teamId: 'team-6',
        teamName: 'Revenant Esports',
        teamTag: 'RNT',
        matchesPlayed: 3,
        totalPoints: 35,
        firstPlaceWins: 0,
        totalPlacementPoints: 20,
        totalKills: 15, // Tied in kills too!
        lastMatchPlacement: 5, // RNT finished 5th in Match 3 vs OG 6th -> RNT wins tie-breaker 5!
        matchRecords: [],
      },
      {
        teamId: 'team-7',
        teamName: 'Gladiators Esports',
        teamTag: 'GLAD',
        matchesPlayed: 3,
        totalPoints: 30,
        firstPlaceWins: 0,
        totalPlacementPoints: 18,
        totalKills: 12,
        lastMatchPlacement: 7,
        matchRecords: [],
      },
      {
        teamId: 'team-8',
        teamName: 'Team XSpark',
        teamTag: 'TX',
        matchesPlayed: 3,
        totalPoints: 28,
        firstPlaceWins: 0,
        totalPlacementPoints: 16,
        totalKills: 12,
        lastMatchPlacement: 8,
        matchRecords: [],
      },
      {
        teamId: 'team-9',
        teamName: 'Hydra Official',
        teamTag: 'HYD',
        matchesPlayed: 3,
        totalPoints: 24,
        firstPlaceWins: 0,
        totalPlacementPoints: 14,
        totalKills: 10,
        lastMatchPlacement: 9,
        matchRecords: [],
      },
      {
        teamId: 'team-10',
        teamName: 'Carnival Gaming',
        teamTag: 'CG',
        matchesPlayed: 3,
        totalPoints: 20,
        firstPlaceWins: 0,
        totalPlacementPoints: 10,
        totalKills: 10,
        lastMatchPlacement: 10,
        matchRecords: [],
      },
      {
        teamId: 'team-11',
        teamName: 'Medal Esports',
        teamTag: 'MED',
        matchesPlayed: 3,
        totalPoints: 18,
        firstPlaceWins: 0,
        totalPlacementPoints: 8,
        totalKills: 10,
        lastMatchPlacement: 11,
        matchRecords: [],
      },
      {
        teamId: 'team-12',
        teamName: 'Global Esports',
        teamTag: 'GE',
        matchesPlayed: 3,
        totalPoints: 15,
        firstPlaceWins: 0,
        totalPlacementPoints: 7,
        totalKills: 8,
        lastMatchPlacement: 12,
        matchRecords: [],
      },
      {
        teamId: 'team-13',
        teamName: 'Gujarat Tigers',
        teamTag: 'GT',
        matchesPlayed: 3,
        totalPoints: 12,
        firstPlaceWins: 0,
        totalPlacementPoints: 4,
        totalKills: 8,
        lastMatchPlacement: 13,
        matchRecords: [],
      },
      {
        teamId: 'team-14',
        teamName: 'Big Brother Esports',
        teamTag: 'BB',
        matchesPlayed: 3,
        totalPoints: 9,
        firstPlaceWins: 0,
        totalPlacementPoints: 3,
        totalKills: 6,
        lastMatchPlacement: 14,
        matchRecords: [],
      },
      {
        teamId: 'team-15',
        teamName: 'Enigma Gaming',
        teamTag: 'EG',
        matchesPlayed: 3,
        totalPoints: 6,
        firstPlaceWins: 0,
        totalPlacementPoints: 2,
        totalKills: 4,
        lastMatchPlacement: 15,
        matchRecords: [],
      },
      {
        teamId: 'team-16',
        teamName: 'Team Insane',
        teamTag: 'INS',
        matchesPlayed: 3,
        totalPoints: 3,
        firstPlaceWins: 0,
        totalPlacementPoints: 0,
        totalKills: 3,
        lastMatchPlacement: 16,
        matchRecords: [],
      },
    ];

    // Shuffle entries to ensure sorting doesn't depend on input order
    const shuffled = [...entries].sort(() => 0.5 - Math.random());
    const ranked = rankTeams(shuffled);

    // Assert exactly 16 teams ranked
    expect(ranked).toHaveLength(16);

    // Verify ranks are strictly 1 through 16 sequentially
    ranked.forEach((entry, idx) => {
      expect(entry.rank).toBe(idx + 1);
    });

    // Check Rank 1 and Rank 2:
    // SOUL and GODL both have 52 points and 1 Chicken Dinner.
    // SOUL has 37 placement points vs GODL's 35 -> SOUL is Rank 1, GODL is Rank 2!
    expect(ranked[0]?.teamTag).toBe('SOUL');
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.teamTag).toBe('GODL');
    expect(ranked[1]?.rank).toBe(2);

    // Check Rank 3:
    expect(ranked[2]?.teamTag).toBe('BLND');
    expect(ranked[2]?.rank).toBe(3);

    // Check Tie-breaker 5 between RNT and OG:
    // Both 35 pts, 0 wins, 20 placement pts, 15 kills.
    // RNT had placement 5 in Match 3, OG had 6 -> RNT ranks above OG!
    const rntRank = ranked.find((r) => r.teamTag === 'RNT')?.rank;
    const ogRank = ranked.find((r) => r.teamTag === 'OG')?.rank;
    expect(rntRank).toBeDefined();
    expect(ogRank).toBeDefined();
    expect(rntRank!).toBeLessThan(ogRank!);

    // Check last team (Rank 16)
    expect(ranked[15]?.teamTag).toBe('INS');
    expect(ranked[15]?.rank).toBe(16);
  });
});
