import { describe, expect, it } from 'vitest';
import { LENS_BERTH } from '@roomate/content';
import type { CrowdPerson } from '@roomate/sim';
import { asideOfLens, roundLens } from './roundLens.ts';

const walker = (x: number, z: number, speed = 1.2): CrowdPerson => ({
  id: `${String(x)}:${String(z)}`,
  index: 0,
  tier: 'middle',
  x,
  z,
  facing: 0,
  speed,
  activity: speed > 0 ? 'walking' : 'standing',
  look: {} as unknown as CrowdPerson['look'],
  workwear: null,
  seatY: null,
  reason: null,
});

describe('walking past the camera', () => {
  it("goes by at arm's length and further, never through it", () => {
    for (const aside of [-0.9, -0.3, -0.05, 0.05, 0.4, 1])
      for (let ahead = LENS_BERTH.fullM; ahead >= -0.1; ahead -= 0.1)
        expect(Math.abs(asideOfLens(ahead, aside))).toBeGreaterThan(LENS_BERTH.besideM - 0.02);
  });

  it('eases out and back: no step longer than a walk', () => {
    const paceM = 1.45 / 30;
    for (const aside of [0.02, 0.5]) {
      let was = asideOfLens(8, aside);
      for (let ahead = 8; ahead > -6; ahead -= paceM) {
        const now = asideOfLens(ahead, aside);
        expect(Math.abs(now - was)).toBeLessThan(paceM * 1.2);
        was = now;
      }
      expect(was).toBe(aside);
    }
  });

  it('leaves alone whoever stands, and whoever is well to one side', () => {
    const people = [walker(1, 0.1, 0), walker(1, 3), walker(1, 0.1)];
    const before = people.map((p) => ({ ...p }));
    roundLens(people, { x: 0, z: 0 }, { x: 1, z: 0 });
    expect(people[0]).toEqual(before[0]);
    expect(people[1]).toEqual(before[1]);
    expect(Math.abs(people[2]?.z ?? 0)).toBeCloseTo(LENS_BERTH.besideM, 1);
    expect(people[2]?.x).toBeCloseTo(1, 6);
  });
});
