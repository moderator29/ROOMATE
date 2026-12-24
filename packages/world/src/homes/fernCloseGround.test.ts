/**
 * The close a player walks agrees with the close that is drawn.
 *
 * `content/homes/fern-close-ground.ts` spells out where Fern Close's houses,
 * hedges and front doors are, because content cannot ask this package. If
 * the generator moves a lot, a house or a door, these fail until the walked
 * plan follows, so a raccoon never stops at a hedge that is not there or
 * walks through a wall that is.
 */

import { describe, expect, it } from 'vitest';
import {
  FERN_CLOSE,
  FERN_CLOSE_GROUND,
  FERN_CLOSE_LOTS,
  FERN_CLOSE_ORIGIN,
} from '@roomate/content';
import { leafyLane } from './leafyLane.js';

const lane = leafyLane(FERN_CLOSE);
const home = (design: string) => {
  const found = lane.homes.find((h) => h.placement.design.id === design && h.side === -1);
  if (found === undefined) throw new Error(`Fern Close has no ${design} on its north side`);
  return found.building;
};
/** Within a hand's width: the plan is written to the centimetre the generator prints. */
const NEAR = 0.06;

describe('Fern Close, walked and drawn', () => {
  it.each([
    ['glasshouse', FERN_CLOSE_LOTS.glasshouse],
    ['number-4', FERN_CLOSE_LOTS.number4],
    ['duplex-split', FERN_CLOSE_LOTS.number9],
  ] as const)(
    '%s: its lot, its house and its door are where the generator puts them',
    (design, plan) => {
      const built = home(design);
      expect(Math.abs(built.lot.minX - plan.lot[0])).toBeLessThan(NEAR);
      expect(Math.abs(built.lot.maxX - plan.lot[1])).toBeLessThan(NEAR);
      expect(Math.abs(built.lot.maxZ - plan.front)).toBeLessThan(NEAR);
      /* The house is the largest solid on the lot. */
      const house = [...built.colliders].sort(
        (a, b) => (b.maxX - b.minX) * (b.maxZ - b.minZ) - (a.maxX - a.minX) * (a.maxZ - a.minZ),
      )[0];
      expect(house).toBeDefined();
      expect(Math.abs((house?.minX ?? 0) - plan.house.x[0])).toBeLessThan(NEAR);
      expect(Math.abs((house?.maxX ?? 0) - plan.house.x[1])).toBeLessThan(NEAR);
      expect(Math.abs((house?.maxZ ?? 0) - plan.house.front)).toBeLessThan(NEAR);
      const door = built.doors.find(({ opens }) => opens === 'home');
      expect(Math.abs((door?.x ?? 0) - plan.door.x)).toBeLessThan(NEAR);
      expect(Math.abs((door?.z ?? 0) - plan.door.z)).toBeLessThan(NEAR);
    },
  );

  it('keeps every wall and door inside the plan', () => {
    const { width, depth } = FERN_CLOSE_GROUND;
    for (const wall of FERN_CLOSE_GROUND.walls) {
      for (const [x, z] of [wall.from, wall.to]) {
        expect(x, wall.id).toBeGreaterThanOrEqual(0);
        expect(x, wall.id).toBeLessThanOrEqual(width);
        expect(z, wall.id).toBeGreaterThanOrEqual(0);
        expect(z, wall.id).toBeLessThanOrEqual(depth);
      }
    }
    for (const object of FERN_CLOSE_GROUND.objects.filter(({ kind }) => kind === 'door')) {
      const stand = object.interactAt;
      expect(stand, object.id).toBeDefined();
      expect(stand?.z ?? 0, object.id).toBeGreaterThan(object.z);
    }
  });

  it("starts the plan where it says, in the lane's own metres", () => {
    expect(FERN_CLOSE_ORIGIN.x).toBeLessThan(FERN_CLOSE_LOTS.number4.lot[0]);
    expect(FERN_CLOSE_ORIGIN.z).toBeLessThan(FERN_CLOSE_LOTS.number4.house.front);
  });
});
