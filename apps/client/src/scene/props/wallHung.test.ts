/**
 * The interior kit's basin and toilet hang on a wall: their tap, drawer and
 * pan reach the floor nowhere. In every home there is, one that asks for that
 * build has a wall at its back.
 */

import { describe, expect, it } from 'vitest';
import {
  DUPLEX_GROUND,
  DUPLEX_UPPER,
  FLAT_3B,
  FLAT_3C,
  GLASSHOUSE,
  HOME_INTERIORS,
  type InteriorDef,
  type InteriorObjectDef,
  INTERIORS,
} from '@roomate/content';

const HUNG = new Set<string>(['basin', 'toilet']);
/** Metres its back may stand off the wall: half a wall's own thickness, and a finger. */
const NEAR = 0.16;

const EVERYWHERE: readonly InteriorDef[] = [
  FLAT_3B,
  FLAT_3C,
  GLASSHOUSE,
  DUPLEX_GROUND,
  DUPLEX_UPPER,
  ...Object.values(HOME_INTERIORS),
  ...Object.values(INTERIORS),
];

/** From the middle of its back edge to the nearest wall of the place. */
function offWall({ x, z, depth, rotation }: InteriorObjectDef, { walls }: InteriorDef): number {
  const turn = (rotation * Math.PI) / 180;
  const [bx, bz] = [x - (Math.sin(turn) * depth) / 2, z - (Math.cos(turn) * depth) / 2];
  return Math.min(
    ...walls.map(({ from, to }) => {
      const [dx, dz] = [to[0] - from[0], to[1] - from[1]];
      const along = ((bx - from[0]) * dx + (bz - from[1]) * dz) / (dx * dx + dz * dz);
      const t = Math.max(0, Math.min(1, along));
      return Math.hypot(bx - from[0] - dx * t, bz - from[1] - dz * t);
    }),
  );
}

/** Wall-hung things with no wall behind them, by name. */
const inTheAir = (place: InteriorDef): string[] =>
  place.objects
    .filter(({ kind, look }) => HUNG.has(kind) && look === 'modern')
    .filter((object) => offWall(object, place) > NEAR)
    .map(({ id }) => `${id} in ${place.id}`);

describe('what hangs on a wall', () => {
  it('has one behind it in every home', () => {
    expect(EVERYWHERE.length).toBeGreaterThan(20);
    expect(EVERYWHERE.flatMap(inTheAir)).toEqual([]);
  });

  it('is caught in the middle of a room, and let be against a wall', () => {
    const basin: InteriorObjectDef = {
      id: 'a-basin',
      kind: 'basin',
      room: 'bathroom',
      look: 'modern',
      x: 2,
      z: 0.23,
      width: 0.8,
      depth: 0.46,
      height: 0.9,
      rotation: 0,
      solid: true,
    };
    const room = (object: InteriorObjectDef): InteriorDef => ({
      ...FLAT_3B,
      walls: [{ id: 'north', from: [0, 0], to: [4, 0], kind: 'exterior', thickness: 0.2 }],
      objects: [object],
    });
    expect(inTheAir(room(basin))).toEqual([]);
    expect(inTheAir(room({ ...basin, z: 2 }))).toHaveLength(1);
    expect(inTheAir(room({ ...basin, rotation: 180 }))).toHaveLength(1);
  });
});
