import { describe, it, expect } from 'vitest';
import { rankTeams, type TeamScoreboardEntry } from '../src/lib/ranking.js';

describe('Scoreboard Tie-Breaker Engine (rankTeams)', () => {
  const baseEntry = (id: string, name: string): TeamScoreboardEntry => ({
    teamId: id,
    teamName: name,
    teamTag: id.toUpperCase(),
    matchesPlayed: 3,
    totalPoints: 30,
    firstPlaceWins: 1,
    totalPlacementPoints: 20,
    totalKills: 10,
    lastMatchPlacement: 5,
    matchRecords: [],
  });

  it('Tie-breaker 1: sorts primarily by totalPoints (descending)', () => {
    const teamA = { ...baseEntry('a', 'Team A'), totalPoints: 40 };
    const teamB = { ...baseEntry('b', 'Team B'), totalPoints: 50 };

    const ranked = rankTeams([teamA, teamB]);
    expect(ranked[0]?.teamId).toBe('b');
    expect(ranked[0]?.rank).toBe(1);
    expect(ranked[1]?.teamId).toBe('a');
    expect(ranked[1]?.rank).toBe(2);
  });

  it('Tie-breaker 2: breaks equal totalPoints using 1st place wins (Chicken Dinners)', () => {
    const teamA = { ...baseEntry('a', 'Team A'), totalPoints: 50, firstPlaceWins: 2 };
    const teamB = { ...baseEntry('b', 'Team B'), totalPoints: 50, firstPlaceWins: 1 };

    const ranked = rankTeams([teamB, teamA]);
    expect(ranked[0]?.teamId).toBe('a');
    expect(ranked[1]?.teamId).toBe('b');
  });

  it('Tie-breaker 3: breaks equal wins using totalPlacementPoints', () => {
    const teamA = {
      ...baseEntry('a', 'Team A'),
      totalPoints: 50,
      firstPlaceWins: 1,
      totalPlacementPoints: 30, // 30 placement + 20 kills
      totalKills: 20,
    };
    const teamB = {
      ...baseEntry('b', 'Team B'),
      totalPoints: 50,
      firstPlaceWins: 1,
      totalPlacementPoints: 25, // 25 placement + 25 kills
      totalKills: 25,
    };

    const ranked = rankTeams([teamB, teamA]);
    expect(ranked[0]?.teamId).toBe('a');
    expect(ranked[1]?.teamId).toBe('b');
  });

  it('Tie-breaker 4: breaks equal placement points using totalKills', () => {
    const teamA = {
      ...baseEntry('a', 'Team A'),
      totalPoints: 40,
      firstPlaceWins: 0,
      totalPlacementPoints: 20,
      totalKills: 20,
    };
    const teamB = {
      ...baseEntry('b', 'Team B'),
      totalPoints: 40,
      firstPlaceWins: 0,
      totalPlacementPoints: 20,
      totalKills: 15,
    };

    const ranked = rankTeams([teamB, teamA]);
    expect(ranked[0]?.teamId).toBe('a');
    expect(ranked[1]?.teamId).toBe('b');
  });

  it('Tie-breaker 5: breaks all equal stats using best placement in the last match', () => {
    const teamA = {
      ...baseEntry('a', 'Team A'),
      totalPoints: 40,
      firstPlaceWins: 1,
      totalPlacementPoints: 25,
      totalKills: 15,
      lastMatchPlacement: 2, // finished 2nd in last match
    };
    const teamB = {
      ...baseEntry('b', 'Team B'),
      totalPoints: 40,
      firstPlaceWins: 1,
      totalPlacementPoints: 25,
      totalKills: 15,
      lastMatchPlacement: 6, // finished 6th in last match
    };

    const ranked = rankTeams([teamB, teamA]);
    // 2nd place is better than 6th place
    expect(ranked[0]?.teamId).toBe('a');
    expect(ranked[1]?.teamId).toBe('b');
  });
});
