import { describe, it, expect } from 'vitest';
import {
  calculateMatchPoints,
  DEFAULT_POINTS_CONFIG,
  type PointsConfig,
} from '../src/lib/points.js';

describe('Points Calculation Engine (calculateMatchPoints)', () => {
  it('correctly calculates default BGMI points for a 1st place finish with 10 kills', () => {
    // 1st place: 15 placement points + 10 kills * 1 = 25 total
    const result = calculateMatchPoints(1, 10, DEFAULT_POINTS_CONFIG);
    expect(result).toEqual({
      placementPoints: 15,
      killPoints: 10,
      totalPoints: 25,
    });
  });

  it('correctly calculates points for 2nd through 8th placements', () => {
    expect(calculateMatchPoints(2, 5).placementPoints).toBe(12);
    expect(calculateMatchPoints(3, 4).placementPoints).toBe(10);
    expect(calculateMatchPoints(4, 2).placementPoints).toBe(8);
    expect(calculateMatchPoints(5, 1).placementPoints).toBe(6);
    expect(calculateMatchPoints(6, 0).placementPoints).toBe(4);
    expect(calculateMatchPoints(7, 3).placementPoints).toBe(2);
    expect(calculateMatchPoints(8, 0).placementPoints).toBe(1);
  });

  it('awards 0 placement points for placements 9 through 16', () => {
    const result9 = calculateMatchPoints(9, 7);
    expect(result9.placementPoints).toBe(0);
    expect(result9.killPoints).toBe(7);
    expect(result9.totalPoints).toBe(7);

    const result16 = calculateMatchPoints(16, 2);
    expect(result16.placementPoints).toBe(0);
    expect(result16.totalPoints).toBe(2);
  });

  it('supports custom points matrix configuration', () => {
    const customConfig: PointsConfig = {
      killPoints: 2, // 2 points per kill
      placements: {
        '1': 20,
        '2': 14,
        '3': 10,
      },
    };

    const result = calculateMatchPoints(1, 5, customConfig);
    expect(result).toEqual({
      placementPoints: 20,
      killPoints: 10, // 5 kills * 2
      totalPoints: 30,
    });
  });

  it('throws an error if placement is less than 1', () => {
    expect(() => calculateMatchPoints(0, 5)).toThrow('Placement must be at least 1');
  });

  it('throws an error if kills are negative', () => {
    expect(() => calculateMatchPoints(1, -1)).toThrow('Kills cannot be negative');
  });
});
