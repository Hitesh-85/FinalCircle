export interface TeamMatchRecord {
  matchNumber: number;
  placement: number;
  kills: number;
  placementPoints: number;
  killPoints: number;
  totalPoints: number;
}

export interface TeamScoreboardEntry {
  teamId: string;
  teamName: string;
  teamTag: string;
  matchesPlayed: number;
  totalPoints: number;
  firstPlaceWins: number;
  totalPlacementPoints: number;
  totalKills: number;
  lastMatchPlacement: number; // 999 if no match played
  matchRecords: TeamMatchRecord[];
  rank?: number;
}

/**
 * Pure function: sorts teams based on official BGMI esports tie-breaker rules:
 * 1. Total points (descending)
 * 2. Number of 1st places / Chicken Dinners (descending)
 * 3. Total placement points (descending)
 * 4. Total kills (descending)
 * 5. Best placement in the last match (ascending: lower placement number is better)
 */
export function rankTeams(entries: TeamScoreboardEntry[]): TeamScoreboardEntry[] {
  const sorted = [...entries].sort((a, b) => {
    // 1. Total points
    if (b.totalPoints !== a.totalPoints) {
      return b.totalPoints - a.totalPoints;
    }

    // 2. Number of 1st places (WWCD / Chicken Dinners)
    if (b.firstPlaceWins !== a.firstPlaceWins) {
      return b.firstPlaceWins - a.firstPlaceWins;
    }

    // 3. Total placement points
    if (b.totalPlacementPoints !== a.totalPlacementPoints) {
      return b.totalPlacementPoints - a.totalPlacementPoints;
    }

    // 4. Total kills
    if (b.totalKills !== a.totalKills) {
      return b.totalKills - a.totalKills;
    }

    // 5. Best placement in the last match (1 is better than 2)
    return a.lastMatchPlacement - b.lastMatchPlacement;
  });

  return sorted.map((entry, index) => ({
    ...entry,
    rank: index + 1,
  }));
}
