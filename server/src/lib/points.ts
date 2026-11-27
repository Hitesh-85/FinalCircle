export interface PointsConfig {
  killPoints: number;
  placements: Record<string, number>;
}

export const DEFAULT_POINTS_CONFIG: PointsConfig = {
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

export interface MatchScoreResult {
  placementPoints: number;
  killPoints: number;
  totalPoints: number;
}

/**
 * Pure function: calculates placement points, kill points, and total points
 * according to the tournament's specific JSON configuration.
 */
export function calculateMatchPoints(
  placement: number,
  kills: number,
  config: PointsConfig = DEFAULT_POINTS_CONFIG,
): MatchScoreResult {
  if (placement < 1) {
    throw new Error('Placement must be at least 1');
  }
  if (kills < 0) {
    throw new Error('Kills cannot be negative');
  }

  const placementPoints = config.placements[String(placement)] ?? 0;
  const killMultiplier = config.killPoints ?? 1;
  const killPoints = kills * killMultiplier;
  const totalPoints = placementPoints + killPoints;

  return {
    placementPoints,
    killPoints,
    totalPoints,
  };
}
