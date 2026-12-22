/**
 * What the mall's fixed fabric costs in the game, counted on the very scene
 * `PlayShell.tsx` draws, from the worst place a player can stand on each
 * floor. A shop fit, a stall or a planter that puts a floor back over its
 * budget fails here and not on a phone.
 *
 * The view's limits are 150 draw calls and 300,000 triangles. The fabric may
 * take the shares below; the rest is the crowd, the furniture's models, the
 * raccoons and the post stack. Each floor's share is what it cost when all
 * three were first measured inside the limits, and a little air: in the game,
 * from the arrivals, 123 calls and 287,218 triangles on the ground floor, 90
 * and 248,792 on Level 1, 130 and 265,700 on Level 2 (22 December).
 */

import { beforeAll, describe, expect, it } from 'vitest';
import type { BufferGeometry } from 'three';
import {
  GALLERIA_LEVEL_1_INTERIOR,
  GALLERIA_LEVEL_2_INTERIOR,
  GALLERIA_INTERIOR,
  GALLERIA_OFFSET,
} from '@roomate/content';
import { sockGeometry } from './sockModel.ts';
import { awayFrom, buildPlayFabric, shownInFull, type PlayFabric } from './playFabric.ts';

const FABRIC_TRIANGLES = { g: 176_000, l1: 138_000, l2: 187_000 } as const;
const FABRIC_CALLS = 48;

const PLANS = {
  g: GALLERIA_INTERIOR,
  l1: GALLERIA_LEVEL_1_INTERIOR,
  l2: GALLERIA_LEVEL_2_INTERIOR,
} as const;

function trianglesIn(geometry: BufferGeometry): number {
  return (geometry.index?.count ?? geometry.getAttribute('position').count) / 3;
}

/** Everything drawn, the shadow map's second go at the casters included, nothing culled. */
function costFrom(fabric: PlayFabric, x: number, z: number): number {
  const full = fabric.shops.map((shop) => shownInFull(true, awayFrom(shop, x, z)));
  let sum = 0;
  for (const { geometry } of fabric.casters.values()) sum += trianglesIn(geometry) * 2;
  for (const geometry of fabric.rails.values()) sum += trianglesIn(geometry);
  for (const pieces of fabric.pieces.values())
    for (const { geometry, shop, full: inFull } of pieces)
      if (shop === undefined || full[shop] === inFull) sum += trianglesIn(geometry);
  return sum;
}

/* A whole floor of shops is built twice over here: seconds of work on a busy machine. */
describe.each(['g', 'l1', 'l2'] as const)(
  'the fabric of floor %s',
  { timeout: 60_000 },
  (floor) => {
    let fabric: PlayFabric;
    beforeAll(() => {
      fabric = buildPlayFabric(floor, 13);
    }, 60_000);

    it('stays inside its triangles wherever he stands', () => {
      const plan = PLANS[floor];
      let worst = { triangles: 0, x: 0, z: 0 };
      for (let px = 1; px < plan.width; px += 1.5)
        for (let pz = 1; pz < plan.depth; pz += 1.5) {
          const x = px - GALLERIA_OFFSET.x;
          const z = pz - GALLERIA_OFFSET.z;
          const triangles = costFrom(fabric, x, z);
          if (triangles > worst.triangles) worst = { triangles, x, z };
        }
      expect(worst.triangles, JSON.stringify(worst)).toBeLessThan(FABRIC_TRIANGLES[floor]);
    });

    it('stays inside its draw calls', () => {
      /* The casters are drawn twice; everything else is one batch a material. */
      const calls = fabric.casters.size * 2 + fabric.pieces.size + fabric.rails.size;
      expect(calls).toBeLessThanOrEqual(FABRIC_CALLS);
    });

    it('shows every shop in one of its two versions, and the plain one costs a third or less', () => {
      const cost = { full: 0, plain: 0 };
      const shops = new Set<number>();
      for (const pieces of fabric.pieces.values())
        for (const piece of pieces) {
          if (piece.shop === undefined) continue;
          cost[piece.full === true ? 'full' : 'plain'] += trianglesIn(piece.geometry);
          if (piece.full === false) shops.add(piece.shop);
        }
      expect(shops.size).toBe(fabric.shops.length);
      expect(cost.plain).toBeLessThan(cost.full / 3);
    });
  },
);

it('hangs the socks for what forty-six of them may cost', () => {
  const sock = sockGeometry();
  expect(trianglesIn(sock) * 46).toBeLessThan(25_000);
});
