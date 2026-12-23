import { describe, expect, it } from 'vitest';
import { FLAT_3B, GLASSHOUSE, INTERIORS } from '@roomate/content';
import { planBounds } from '../Surround.tsx';
import { inFront } from '../surround.ts';
import { doorsOut, landingParts } from './doorLanding.ts';

describe('behind a front door', () => {
  it('is a landing, not the building over the road', () => {
    const doors = doorsOut(FLAT_3B, planBounds(FLAT_3B));
    expect(doors).toHaveLength(1);
    const [door] = doors;
    if (door === undefined) throw new Error('no way out of the flat');
    /* A straight look out through the doorway, at every height of it, meets something near. */
    for (const y of [0.3, 1, 1.7, 2.1]) {
      const met = landingParts(door).some(({ shape, at }) => {
        if (shape.form !== 'box') return false;
        const [w, h, d] = shape.size;
        return (
          Math.abs(at[1] - y) <= h / 2 &&
          Math.abs(at[2] - door.z) <= d / 2 &&
          at[0] + w / 2 < door.x &&
          at[0] > door.x - 3
        );
      });
      expect(met, `at ${String(y)} m`).toBe(true);
    }
  });

  /* A film's set is a copy with things taken out: it had the open street behind its door (23 December). */
  it('is there for a set made from the home too', () => {
    const set = { ...FLAT_3B, objects: FLAT_3B.objects.filter(({ kind }) => kind !== 'mug') };
    expect(doorsOut(set, planBounds(set))).toEqual(doorsOut(FLAT_3B, planBounds(FLAT_3B)));
  });

  it('is never built in front of a room, where it would hide the player', () => {
    for (const interior of Object.values(INTERIORS)) {
      const bounds = planBounds(interior);
      for (const door of doorsOut(interior, bounds)) {
        for (const { at } of landingParts(door)) expect(inFront(bounds, at[0], at[2])).toBe(false);
      }
    }
  });

  it('leaves the front door of a house to its own close', () => {
    /* Glasshouse opens on Fern Close, which is a street. */
    expect(doorsOut(GLASSHOUSE, planBounds(GLASSHOUSE))).toEqual([]);
  });
});
