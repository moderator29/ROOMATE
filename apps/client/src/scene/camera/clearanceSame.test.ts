/** The quick measuring says what the plain one says, to the last figure that matters, in rooms and out of a hat. */
import { describe, expect, it } from 'vitest';
import { FLAT_3B, INTERIORS } from '@roomate/content';
import { clearReach, insideAny, seesPast, solidBox, type SolidBox } from './clearance.ts';
import * as plain from './clearance.testkit.ts';
import { roomOf } from './walkThrough.testkit.ts';

/** The same numbers every time. */
function hat(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1_103_515_245 + 12_345) % 2_147_483_648;
    return state / 2_147_483_648;
  };
}

const next = hat(23);
const between = (low: number, high: number): number => low + next() * (high - low);
const strewn = (): SolidBox[] =>
  Array.from({ length: 40 }, () => {
    const base = between(-0.2, 2);
    return solidBox(
      between(0, 10),
      between(0, 10),
      between(0.01, 1.5),
      between(0.01, 1.5),
      next() < 0.4 ? 0 : between(-4, 4),
      base,
      base + between(0.05, 2.5),
    );
  });
const ROOMS = [
  ['3B', roomOf(FLAT_3B).boxes],
  ...Object.values(INTERIORS)
    .slice(0, 8)
    .map((place) => [place.id, roomOf(place).boxes] as const),
  ...Array.from({ length: 12 }, (_, i) => [`strewn ${String(i)}`, strewn()] as const),
] as const;

describe('the quick measuring is the plain one', () => {
  it.each(ROOMS)('%s', (_, boxes) => {
    const wide = Math.max(4, ...boxes.map((box) => box.x));
    const deep = Math.max(4, ...boxes.map((box) => box.z));
    let shut = 0;
    for (let i = 0; i < 4000; i += 1) {
      const [x, z] = [between(0, wide), between(0, deep)];
      const y = between(0.3, 1.4);
      const way = i % 9 === 0 ? (Math.round(next() * 4) * Math.PI) / 2 : between(0, Math.PI * 2);
      const [dx, dz] = [Math.sin(way), Math.cos(way)];
      const height = i % 5 === 0 ? y : between(0.2, 3);
      const wanted = between(0.05, 6);
      const spare = [0, 0.02, 0.06, 0.24][i % 4] ?? 0;
      const reach = clearReach(boxes, x, y, z, dx, dz, height, wanted, spare);
      expect(reach).toBeCloseTo(plain.clearReach(boxes, x, y, z, dx, dz, height, wanted, spare), 9);
      if (reach < wanted) shut += 1;
      const [ex, ez] = [x + dx * wanted, z + dz * wanted];
      expect(seesPast(boxes, x, y, z, ex, height, ez)).toBe(
        plain.seesPast(boxes, x, y, z, ex, height, ez),
      );
      expect(insideAny(boxes, x, y, z, spare)).toBe(plain.insideAny(boxes, x, y, z, spare));
    }
    /* And it was no walk in an empty field. */
    expect(shut).toBeGreaterThan(40);
  });
});
