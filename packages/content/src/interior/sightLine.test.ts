import { describe, expect, it } from 'vitest';
import { FLAT_3B, FLAT_START } from '../apartment/flat-3b.js';
import type { WallDef } from '../apartment/types.js';
import { clearSight, seenFrom } from './sightLine.js';

const wall: WallDef = { id: 'w', from: [4, 0], to: [4, 4], kind: 'partition', thickness: 0.1 };
const seen = (one: Partial<WallDef>): boolean =>
  clearSight({ walls: [{ ...wall, ...one }] }, { x: 1, z: 2 }, { x: 7, z: 2 });

describe('what hides', () => {
  it('is a wall, with or without a door in it', () => {
    expect(seen({})).toBe(false);
    expect(seen({ openings: [{ at: 2, width: 1 }] })).toBe(false);
  });

  it('is not a low wall, a way with no door, nor a wall that ends short', () => {
    expect(seen({ kind: 'low' })).toBe(true);
    expect(seen({ openings: [{ at: 2, width: 1, doorless: true }] })).toBe(true);
    expect(seen({ openings: [{ at: 1, width: 1, doorless: true }] })).toBe(false);
    expect(seen({ to: [4, 1.5] })).toBe(true);
  });
});

describe('the flat as its door opens', () => {
  const rooms = (inSight: boolean): string[] => [
    ...new Set(
      FLAT_3B.objects
        .filter((object) => seenFrom(FLAT_3B, FLAT_START, object) === inSight)
        .map(({ room }) => room),
    ),
  ];

  it('is seen right through the hall, the living room and the kitchen', () => {
    for (const room of ['hall', 'living', 'kitchen']) {
      const all = FLAT_3B.objects.filter((object) => object.room === room);
      const hidden = all.filter((object) => !seenFrom(FLAT_3B, FLAT_START, object));
      expect(hidden.map(({ id }) => id)).toEqual([]);
    }
  });

  it('is not seen behind its doors', () => {
    for (const room of ['bedroom-a', 'bedroom-b', 'bedroom-c', 'bathroom', 'dressing', 'terrace'])
      expect(rooms(true)).not.toContain(room);
  });
});
