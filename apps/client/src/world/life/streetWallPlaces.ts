/** The places along a district's walls where somebody may stand and still leave the clear lane (`clearLane.ts`). */

import type { CrowdBlock, CrowdGround } from '@roomate/sim';
import { facingRadians, type Bounds, type DistrictLayout } from '@roomate/world';
import { furnitureDoors } from '../road/doors.ts';
import { districtRoads } from '../road/districtRoads.ts';
import { streetPieces } from '../road/furnish.ts';
import type { PedCrossing } from '../road/pedCrossings.ts';
import { wallPlaces, type WallPlace } from './clearLane.ts';
import { pavementSlices, type Slice, type Thing } from './pavementLane.ts';

/** Half a tree's trunk, a bench or a bin, metres; a bollard is a post. */
const PIECE_M = 0.25;
const BOLLARD_M = 0.1;
/** Kept free round a door, and round where people wait at a zebra. */
const DOOR_M = 0.75;
const KERB_M = 3.6;
/** And round whoever is being served at a counter on the pavement. */
const SERVED_M = 0.8;

const boxOf = ({ minX, maxX, minZ, maxZ }: Bounds): CrowdBlock => ({
  x: (minX + maxX) / 2,
  z: (minZ + maxZ) / 2,
  halfAlong: (maxX - minX) / 2,
  halfThrough: (maxZ - minZ) / 2,
  facing: 0,
});

export interface PavementNow {
  readonly slices: readonly Slice[];
  /** The road kit's own pieces, along the kerb. */
  readonly things: readonly Thing[];
  /** Counters, stalls, parked cars and what the shops have put out. */
  readonly blocks: readonly CrowdBlock[];
}

export function pavementNow(
  layout: DistrictLayout,
  ground: CrowdGround,
  putOut: readonly Bounds[],
): PavementNow {
  const roads = districtRoads(layout);
  return {
    slices: pavementSlices(layout, roads),
    things: streetPieces(roads, furnitureDoors(layout)).map(({ at, kind }) => ({
      ...at,
      radius: kind === 'bollard' ? BOLLARD_M : PIECE_M,
    })),
    blocks: [...(ground.blocks ?? []), ...putOut.map(boxOf)],
  };
}

export function streetWallPlaces(
  layout: DistrictLayout,
  ground: CrowdGround,
  crossings: readonly PedCrossing[],
  putOut: readonly Bounds[],
): readonly WallPlace[] {
  const { slices, things, blocks } = pavementNow(layout, ground, putOut);
  /* A door is on the wall, a pace in from the point its people come and go by. */
  const doors = layout.buildings.map(({ entrance }) => {
    const inward = facingRadians(entrance.facing);
    return {
      x: entrance.x + Math.sin(inward) * 0.7,
      z: entrance.z + Math.cos(inward) * 0.7,
      radius: DOOR_M,
    };
  });
  const waits = crossings.flatMap(({ a, b }) => [a, b].map((at) => ({ ...at, radius: KERB_M })));
  const served = ground.stations
    .filter(({ id, line }) => line !== undefined || id.startsWith('stall-'))
    .map(({ x, z }) => ({ x, z, radius: SERVED_M }));
  return wallPlaces(slices, things, blocks, [...doors, ...waits, ...served]);
}
