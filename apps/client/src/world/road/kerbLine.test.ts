/**
 * One clean line along the kerb (the founder's "organized neat street"):
 * everything upright on Market Row stands on it, out of the way people walk,
 * and nobody comes up to a door he can walk in at past a post or a trunk.
 */

import { describe, expect, it } from 'vitest';
import { KERB, LOOP_ROUTE, PAVEMENT_ROOM, PORTALS } from '@roomate/content';
import { MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { marketRowRoads } from '../marketRowSolid.ts';
import { furnitureDoors } from './doors.ts';
import { streetPieces } from './furnish.ts';
import { distance, p2, rightOf, type P2 } from './geometry2d.ts';
import { signalPoles } from './signalPoles.ts';
import { streetlightSpots } from './streetlights.ts';

/** As close as a post comes to the middle of the way people walk, metres. */
const CLEAR_OF_WALKERS_M = 0.7;
/** Straight out from a door, and to either side of it at the kerb, metres. */
const BEFORE_DOOR_M = 1.5;
const BESIDE_DOOR_M = 4;

const roads = marketRowRoads();
const doors = furnitureDoors(MARKET_ROW_LAYOUT);

/** Not the streets' ends past the district, where only the traffic goes. */
const walked = ({ id }: { readonly id: string }): boolean => !id.includes('-out-');

const UPRIGHT: readonly { readonly id: string; readonly at: P2 }[] = [
  ...streetPieces(roads, doors),
  ...signalPoles(roads),
  ...streetlightSpots(roads, doors).map(({ id, foot }) => ({ id, at: foot })),
  ...LOOP_ROUTE.stops.map(({ id, x, z }) => ({ id: `stop ${id}`, at: p2(x, z) })),
].filter(walked);

/** How far a point is from the nearest kerb face, on the footway's side, and what that footway is. */
function fromKerb(at: P2): { readonly inM: number; readonly footwayM: number } | null {
  let best: { readonly inM: number; readonly footwayM: number } | null = null;
  for (const { centre, dirs, halfWidth, cls } of roads.segments)
    centre.forEach((point, i) => {
      const right = rightOf(dirs[i] ?? p2(1, 0));
      const [dx, dz] = [at.x - point.x, at.z - point.z];
      const across = Math.abs(dx * right.x + dz * right.z);
      const along = Math.abs(dx * right.z - dz * right.x);
      const inM = across - halfWidth;
      const footwayM = KERB.width + cls.verge + cls.pavement;
      if (along > 2 || inM < -0.2 || inM > footwayM + 0.3) return;
      if (best === null || inM < best.inM) best = { inM, footwayM };
    });
  return best;
}

describe('the kerb line of Market Row', () => {
  it('holds everything upright, clear of the way people walk', () => {
    const inTheWay = UPRIGHT.flatMap(({ id, at }) => {
      const spot = fromKerb(at);
      if (spot === null) return [`${id}: on no footway`];
      /* The walkers' lane lies along the wall side of the footway; its middle is where they walk. */
      const walkersM = spot.footwayM - PAVEMENT_ROOM.laneM / 2;
      return walkersM - spot.inM < CLEAR_OF_WALKERS_M
        ? [`${id}: ${spot.inM.toFixed(2)} m in, at ${at.x.toFixed(1)}, ${at.z.toFixed(1)}`]
        : [];
    });
    expect(inTheWay).toEqual([]);
  });

  it('is one line: no post stands more than a hand in from the others', () => {
    const lines = new Set(
      [
        ...streetPieces(roads, doors).filter(({ id }) => !id.endsWith('-bin')),
        ...signalPoles(roads),
      ].map(({ at }) => (fromKerb(at)?.inM ?? 9).toFixed(1)),
    );
    expect([...lines]).toEqual(['0.4']);
  });

  it('leaves every door he walks in at free, straight before it and beside it', () => {
    const waysIn = new Set(
      PORTALS.filter(({ from }) => from === MARKET_ROW_LAYOUT.def.id).map(
        ({ objectId }) => objectId,
      ),
    );
    const crowded = MARKET_ROW_LAYOUT.buildings
      .filter(({ id, landmarkId }) => waysIn.has(id) || waysIn.has(landmarkId ?? ''))
      .flatMap(({ id, entrance }) =>
        UPRIGHT.filter(({ id: what }) => !/bollard|-bin|near|far/.test(what))
          .filter(
            ({ at }) =>
              distance(at, p2(entrance.x, entrance.z)) < Math.hypot(BEFORE_DOOR_M, BESIDE_DOOR_M),
          )
          .map((one) => `${id}: ${one.id}`),
      );
    expect(crowded).toEqual([]);
  });
});
