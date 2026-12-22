import { describe, expect, it } from 'vitest';
import { nearestLights } from './nearestLights.ts';

const at = (x: number, intensity = 1) => ({ x, z: 0, intensity });
const pick = (lights: readonly ReturnType<typeof at>[], max: number): number[] => {
  const out: number[] = [];
  const count = nearestLights(lights, 0, 0, max, out);
  return out.slice(0, count);
};

describe('nearestLights', () => {
  it('takes the nearest, nearest first', () => {
    expect(pick([at(9), at(2), at(-5), at(1), at(7)], 3)).toEqual([3, 1, 2]);
  });

  it('leaves out what is off, and stops at what there is', () => {
    expect(pick([at(1, 0), at(4), at(3)], 8)).toEqual([2, 1]);
    expect(pick([at(1, 0)], 8)).toEqual([]);
  });

  it('agrees with a full sort', () => {
    const lights = Array.from({ length: 60 }, (_, i) => at(((i * 37) % 61) + i / 100));
    const sorted = lights
      .map((light, i) => ({ i, d: light.x ** 2 }))
      .sort((a, b) => a.d - b.d)
      .slice(0, 12)
      .map(({ i }) => i);
    expect(pick(lights, 12)).toEqual(sorted);
  });
});
