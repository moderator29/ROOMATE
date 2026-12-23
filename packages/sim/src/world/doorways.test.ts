import { describe, expect, it } from 'vitest';
import { INTERIORS, WAYS } from '@roomate/content';
import { doorwaysOf } from './doorways.testkit.js';

/** Doors with something in them that belongs there. This list may only shrink. */
const MEANT: Readonly<Record<string, string>> = {
  'tern-house-lobby core-front stair-core': 'the stairs are what the door is for',
};

describe('no door is blocked by a piece', () => {
  it.each(Object.values(INTERIORS).map((home) => [home.id, home] as const))('%s', (id, home) => {
    for (const { wall, x, z, by, clear, width, head } of doorwaysOf(home)) {
      const where = `${id} ${wall} ${by.join(' ')}`;
      if (where in MEANT) continue;
      expect(width - clear, `${where} at ${x.toFixed(1)}, ${z.toFixed(1)}`).toBeLessThan(0.05);
      expect(head, where).toBeGreaterThanOrEqual(WAYS.doorTallM);
    }
  });
});

describe('every door of every interior is wide enough to walk through', () => {
  it.each(Object.values(INTERIORS).map((home) => [home.id, home] as const))('%s', (id, home) => {
    for (const { wall, x, z, walk, over } of doorwaysOf(home)) {
      const where = `${id} ${wall} at ${x.toFixed(1)}, ${z.toFixed(1)}`;
      expect(walk, where).toBeGreaterThanOrEqual(WAYS.doorWideM - 1e-6);
      expect(over, `${where} has something hanging over it`).toEqual([]);
    }
  });
});
