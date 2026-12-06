import { describe, expect, it } from 'vitest';
import { GROUND_FLOOR, HOME_FLOOR, HOME_UNIT, SEED_PLACES } from '@roomate/content';
import { arriveThrough, placeArrival, radiansFromDegrees } from './portal.js';
import { placeId } from './address.js';
import { worldGraphFrom } from './graph.js';

const graph = worldGraphFrom(SEED_PLACES);
const id = (path: string) => placeId(...path.split('/'));

describe('coming out of a portal', () => {
  it('turns a degree facing into the radians a mover reads', () => {
    expect(radiansFromDegrees(0)).toBe(0);
    expect(radiansFromDegrees(180)).toBeCloseTo(Math.PI, 10);
    expect(radiansFromDegrees(-90)).toBeCloseTo(-Math.PI / 2, 10);
  });

  it('lands at the counterpart portal and looks away from it', () => {
    // Standing at a door to use it means facing it; coming through means
    // facing the other way, into the room.
    const landed = arriveThrough({ x: 12.6, z: 1.2, facing: 180 }, { x: 9, z: 3, facing: 0 });
    expect(landed.x).toBe(12.6);
    expect(landed.z).toBe(1.2);
    expect(landed.facing).toBeCloseTo(radiansFromDegrees(360), 10);
  });

  it('falls back to the place’s own arrival when there is no counterpart', () => {
    const fallback = { x: 4, z: 9, facing: 1.2 };
    expect(arriveThrough(null, fallback)).toEqual(fallback);
  });

  it('reads a place’s arrival in that place’s own metres', () => {
    const flat = placeArrival(graph, id(HOME_UNIT));
    expect(flat).toEqual({ x: 1, z: 2.7, facing: Math.PI / 2 });
    // A landing's arrival is the middle of the landing, not a wall.
    for (const floor of [GROUND_FLOOR, HOME_FLOOR]) {
      const at = placeArrival(graph, id(floor));
      expect(at.x).toBeGreaterThan(0.5);
      expect(at.z).toBeGreaterThan(0.5);
    }
  });
});
