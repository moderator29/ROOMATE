import { describe, expect, it } from 'vitest';
import type { CrowdPerson } from '@roomate/sim';
import { PILE } from './groundProps.ts';
import { runCorner } from './corner.testkit.ts';

describe('the corner outside the grocer, while residents are at it', () => {
  it.each([12.8, 13.3])(
    'is theirs at %s: two others in it as a rule, and three nearly always the most',
    (hour) => {
      const counts: number[] = [];
      runCorner(hour, { x: -5, z: 4 }, 60, (people) => {
        const staying = people.filter(
          (one) => one.resident !== undefined && one.resident.doing !== 'walk',
        );
        const corner = staying.filter((one) => Math.hypot(one.x + 7.6, one.z) < 4);
        expect(corner.length).toBeGreaterThanOrEqual(3);
        counts.push(
          people.filter(
            (one) =>
              one.resident === undefined &&
              !one.id.startsWith('keeper-') &&
              corner.some((at) => Math.hypot(at.x - one.x, at.z - one.z) < 5),
          ).length,
        );
      });
      const sorted = [...counts].sort((a, b) => a - b);
      const at = (share: number): number => sorted[Math.floor((sorted.length - 1) * share)] ?? 99;
      expect({ usual: at(0.5) <= 2, nearlyAlways: at(0.95) <= 3 }, sorted.join('')).toEqual({
        usual: true,
        nearlyAlways: true,
      });
    },
    90_000,
  );

  it('has everybody walk round what the sweeper has swept up', () => {
    let through = 0;
    let passed = 0;
    const see = (people: readonly CrowdPerson[]): void => {
      const pile = people.find((one) => one.resident?.pile)?.resident?.pile;
      expect(pile).toBeDefined();
      for (const one of people) {
        if (one.resident !== undefined || !pile) continue;
        const away = Math.hypot(one.x - pile.x, one.z - pile.z);
        if (away < 3) passed += 1;
        if (away < PILE.radius) through += 1;
      }
    };
    for (const hour of [12.6, 13.3, 14]) runCorner(hour, { x: -5, z: 9 }, 45, see);
    expect(passed).toBeGreaterThan(0);
    expect(through).toBe(0);
  }, 90_000);
});
