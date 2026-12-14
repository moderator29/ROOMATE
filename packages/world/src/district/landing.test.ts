import { describe, expect, it } from 'vitest';
import { clearLanding } from './landing.js';

const SEARCH = { clearanceM: 0.5, stepM: 0.5, maxM: 10, directions: 16 } as const;
const ARENA = { minX: -20, maxX: 20, minZ: -20, maxZ: 20 };
const HOUSE = { minX: -2, maxX: 2, minZ: -2, maxZ: 2 };

describe('clearLanding', () => {
  it('keeps a point that is already clear', () => {
    expect(clearLanding({ x: 5, z: 5 }, { boxes: [HOUSE], arena: ARENA }, SEARCH)).toEqual({
      x: 5,
      z: 5,
    });
  });

  it('moves a point out of a building to the nearest clear ring', () => {
    const out = clearLanding({ x: 1.5, z: 0 }, { boxes: [HOUSE], arena: ARENA }, SEARCH);
    expect(out).not.toBeNull();
    if (out === null) return;
    const inHouse = out.x > -2.5 && out.x < 2.5 && out.z > -2.5 && out.z < 2.5;
    expect(inHouse).toBe(false);
    /* East is nearest: one metre out puts it on the 0.5 m margin, at 2.5. */
    expect(out.x).toBeCloseTo(2.5, 5);
    expect(out.z).toBeCloseTo(0, 5);
  });

  it('never leaves the arena', () => {
    const out = clearLanding({ x: 19.9, z: 0 }, { boxes: [], arena: ARENA }, SEARCH);
    expect(out).not.toBeNull();
    expect(out?.x ?? 99).toBeLessThanOrEqual(19.5);
  });

  it('gives up rather than inventing a spot when nothing near is clear', () => {
    const wall = { minX: -100, maxX: 100, minZ: -100, maxZ: 100 };
    expect(clearLanding({ x: 0, z: 0 }, { boxes: [wall], arena: ARENA }, SEARCH)).toBeNull();
  });

  it('gives the same answer every time', () => {
    const a = clearLanding({ x: 0.3, z: -0.7 }, { boxes: [HOUSE], arena: ARENA }, SEARCH);
    const b = clearLanding({ x: 0.3, z: -0.7 }, { boxes: [HOUSE], arena: ARENA }, SEARCH);
    expect(a).toEqual(b);
  });
});
