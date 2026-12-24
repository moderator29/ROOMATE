import { describe, expect, it } from 'vitest';
import { CAT_LOOK, CAT_SPOTS, FLAT_3B } from '@roomate/content';
import { seatGeometry } from '../props/seatGeometry.testkit.ts';
import { catPlace, turnTowards, yawTowards } from './catPlace.ts';

const OBJECTS = FLAT_3B.objects;
const perchOf = (id: (typeof CAT_SPOTS)[number]['id']) => {
  const spot = CAT_SPOTS.find((one) => one.id === id);
  const object = OBJECTS.find((one) => one.id === spot?.objectId);
  if (object === undefined) throw new Error(`Nothing in the flat at ${id}.`);
  return { object, perch: CAT_LOOK.perch[id] };
};
const FEET = [
  [0, 0],
  [0.1, 0],
  [-0.1, 0],
] as const;

describe('catPlace', () => {
  it.each(CAT_SPOTS.map(({ id }) => id))(
    'has something drawn right under her at %s',
    async (id) => {
      const { object, perch } = perchOf(id);
      const place = catPlace(object, perch, OBJECTS, []);
      /* The worktop is full of the kitchen's own things: she lies somewhere warm instead. */
      if (place === null) {
        expect(id).toBe('counter');
        return;
      }
      expect(place.y + CAT_LOOK.heightM).toBeLessThan(2.8);
      if (perch.on === 'floor') {
        expect(place.y).toBe(0);
        expect(
          place.x > 0 && place.x < FLAT_3B.width && place.z > 0 && place.z < FLAT_3B.depth,
        ).toBe(true);
        return;
      }
      const drawn = await seatGeometry(object);
      for (const [dx, dz] of FEET) {
        const top = drawn.roofAt(place.x + dx, place.z + dz);
        expect(top, 'nothing there').not.toBeNull();
        expect(Math.abs(place.y - (object.elevation ?? 0) - (top ?? 9))).toBeLessThan(0.05);
      }
    },
  );

  it('keeps her place up behind the sofa while they sit on it, and looks over them', () => {
    const { object, perch } = perchOf('sofa-back');
    const sofa = OBJECTS.find((one) => one.id === 'sofa');
    const sitters = sofa?.restAt ?? [];
    expect(sitters.length).toBeGreaterThan(0);
    const place = catPlace(object, perch, OBJECTS, sitters);
    expect(place).toEqual(catPlace(object, perch, OBJECTS, []));
    expect(place?.y).toBeGreaterThan(sofa?.height ?? 9);
    /* The sofa is on the low side of z from her: she looks that way, not at the wall. */
    expect(Math.cos(place?.facing ?? 0)).toBeCloseTo(-1);
  });

  it('is not where somebody is: she moves along, or the spot is taken', () => {
    const { object, perch } = perchOf('sofa-back');
    const hers = catPlace(object, perch, OBJECTS, []);
    if (hers === null) throw new Error('No room behind the sofa.');
    const moved = catPlace(object, perch, OBJECTS, [hers]);
    if (moved !== null) expect(Math.hypot(moved.x - hers.x, moved.z - hers.z)).toBeGreaterThan(0.4);
    const everywhere = [3.2, 3.7, 4.2, 4.7, 5.2].map((x) => ({ x, z: object.z }));
    expect(catPlace(object, perch, OBJECTS, everywhere)).toBeNull();
  });

  it('keeps clear of what stands on the worktop', () => {
    const { object, perch } = perchOf('counter');
    const place = catPlace(object, perch, OBJECTS, []);
    for (const thing of OBJECTS) {
      if (thing.elevation !== object.height || place === null) continue;
      expect(Math.hypot(thing.x - place.x, thing.z - place.z), thing.id).toBeGreaterThan(0.2);
    }
  });

  it('turns the short way round, never past the target', () => {
    expect(turnTowards(0.1, -0.1, 1)).toBe(-0.1);
    expect(turnTowards(3, -3, 0.1)).toBeCloseTo(3.1);
    expect(yawTowards({ x: 0, z: 0 }, { x: 0, z: 1 })).toBeCloseTo(0);
  });
});
