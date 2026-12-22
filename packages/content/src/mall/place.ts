/**
 * The Galleria as a place a raccoon walks in: the ground floor's concourse.
 *
 * The building is drawn by the client's own mall (`world/mall/Mall.tsx`),
 * not the interior kit, so this is the plan the feet and the camera read:
 * the concourse between the two rows of shop fronts, from the entrance
 * hall's doors to the supermarket's front, with everything that stands on
 * it as a footprint. The plan's corner is the mall's (-40, -12); add
 * `GALLERIA_OFFSET` to a mall coordinate to get a plan one.
 *
 * The shops themselves are behind their glass. Their doorways are where
 * the shop sheets open; nobody walks through a fitted shop's shelves.
 */

import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { GALLERIA_PLACE } from '../city/places.js';
import { ESCALATOR } from '../building/vertical.js';
import {
  ATRIUM_PLANTERS,
  ENTRANCE_HALL,
  ESCALATOR_RUN,
  MALL_ESCALATORS,
  MALL_LIFTS,
  MALL_VOID,
  SHOPFRONT_Z,
} from './layout.js';
import {
  MALL_BENCHES,
  MALL_COLUMN_XS,
  MALL_INFO_DESK,
  MALL_KIOSKS,
  MALL_KIOSK_SIZE,
} from './floor.js';
import { hallPieceBlocks } from './hallPieces.js';
import { MALL_LIFT } from './tuning.js';
import { CONCOURSE_ARRIVAL, CONCOURSE_STALLS, ORIGINAL_BIN, STALL_SIZE } from './concourse.js';

export { GALLERIA_PLACE };

/** The supermarket's front: the concourse ends against it. */
const EAST_FRONT_X = 30;

/** Mall metres to plan metres. */
export const GALLERIA_OFFSET = { x: -ENTRANCE_HALL.x0, z: SHOPFRONT_Z } as const;

const PLAN_W = EAST_FRONT_X - ENTRANCE_HALL.x0;
const PLAN_D = SHOPFRONT_Z * 2;
const OX = GALLERIA_OFFSET.x;
const OZ = GALLERIA_OFFSET.z;
const ROOM = 'galleria-concourse';

/** The glass doors to the plaza, in the west wall. */
export const GALLERIA_DOOR_ID = 'galleria-door-plaza';
/** The foot of the escalators up to Level 1. */
export const GALLERIA_ESCALATORS_ID = 'galleria-escalators';
/** The landing in front of the two glass lifts. */
export const GALLERIA_LIFT_ID = 'galleria-lifts';

/** Where he comes in, on the plan. Coming through the doors lands here too (`arriveThrough`). */
const ARRIVAL = { x: OX + CONCOURSE_ARRIVAL.x, z: OZ + CONCOURSE_ARRIVAL.z } as const;

/** One solid footprint, in mall metres, on a floor's plan. */
export function hallBlock(
  id: string,
  kind: InteriorObjectDef['kind'],
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  height: number,
  room: string = ROOM,
): InteriorObjectDef {
  return {
    id: `galleria-${id}`,
    kind,
    room,
    x: OX + (x0 + x1) / 2,
    z: OZ + (z0 + z1) / 2,
    width: x1 - x0,
    depth: z1 - z0,
    height,
    rotation: 0,
    solid: true,
  };
}

const COLUMN = 0.4;
const BENCH_DEPTH = 0.6;
/** The ground floor's pair of escalators, side by side with their balustrades. */
const GROUND_ESCALATORS = MALL_ESCALATORS.filter((e) => e.from === 'g');
const ESCALATOR_HALF = ESCALATOR.overallWidth + 0.1;

const lifts = MALL_LIFTS.map((lift) => lift.x);
const LIFT_X = lifts[0] ?? 25;
const LIFT_FACE = MALL_LIFTS[0]?.doorsFace ?? 1;

export const GALLERIA_INTERIOR: InteriorDef = {
  id: 'galleria',
  name: 'The Galleria',
  width: PLAN_W,
  depth: PLAN_D,
  cellSize: 0.25,
  rooms: [
    {
      id: ROOM,
      name: 'The concourse',
      x: [0, PLAN_W],
      z: [0, PLAN_D],
      floor: 'tile',
      warmth: 'warm',
    },
  ],
  walls: [
    { id: 'galleria-south', from: [0, 0], to: [PLAN_W, 0], kind: 'exterior', thickness: 0.3 },
    {
      id: 'galleria-north',
      from: [0, PLAN_D],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    {
      id: 'galleria-east',
      from: [PLAN_W, 0],
      to: [PLAN_W, PLAN_D],
      kind: 'exterior',
      thickness: 0.3,
    },
    { id: 'galleria-west', from: [0, 0], to: [0, PLAN_D], kind: 'exterior', thickness: 0.3 },
  ],
  objects: [
    ...ATRIUM_PLANTERS.map((p, index) =>
      hallBlock(`planter-${String(index + 1)}`, 'planter-bed', p.x0, p.x1, p.z0, p.z1, 0.5),
    ),
    ...MALL_COLUMN_XS.flatMap((x) =>
      [MALL_VOID.z0 - 1, MALL_VOID.z1 + 1].map((z, side) =>
        hallBlock(
          `column-${String(x)}-${side === 0 ? 's' : 'n'}`,
          'terminal-column',
          x - COLUMN,
          x + COLUMN,
          z - COLUMN,
          z + COLUMN,
          3.5,
        ),
      ),
    ),
    ...MALL_BENCHES.map((bench, index) =>
      hallBlock(
        `bench-${String(index + 1)}`,
        'waiting-bench',
        bench.x - bench.length / 2,
        bench.x + bench.length / 2,
        bench.z - BENCH_DEPTH / 2,
        bench.z + BENCH_DEPTH / 2,
        0.5,
      ),
    ),
    ...MALL_KIOSKS.map((kiosk) =>
      hallBlock(
        kiosk.id,
        'info-desk',
        kiosk.x - MALL_KIOSK_SIZE.width / 2,
        kiosk.x + MALL_KIOSK_SIZE.width / 2,
        kiosk.z - MALL_KIOSK_SIZE.depth / 2,
        kiosk.z + MALL_KIOSK_SIZE.depth / 2,
        /* To its canopy: the camera stays out of it, as he does. */
        MALL_KIOSK_SIZE.canopy,
      ),
    ),
    ...hallPieceBlocks('g', hallBlock),
    ...CONCOURSE_STALLS.map((stall) =>
      hallBlock(
        stall.id,
        'info-desk',
        stall.x - STALL_SIZE.width / 2,
        stall.x + STALL_SIZE.width / 2,
        stall.z - STALL_SIZE.depth / 2 - (stall.faces < 0 ? 0.4 : 0),
        stall.z + STALL_SIZE.depth / 2 + (stall.faces > 0 ? 0.4 : 0),
        STALL_SIZE.awning,
      ),
    ),
    hallBlock(
      'original-bin',
      'display-case',
      ORIGINAL_BIN.x - ORIGINAL_BIN.rope,
      ORIGINAL_BIN.x + ORIGINAL_BIN.rope,
      ORIGINAL_BIN.z - ORIGINAL_BIN.rope,
      ORIGINAL_BIN.z + ORIGINAL_BIN.rope,
      1.3,
    ),
    hallBlock(
      'info-desk',
      'info-desk',
      MALL_INFO_DESK.x - MALL_INFO_DESK.radius,
      MALL_INFO_DESK.x + MALL_INFO_DESK.radius,
      MALL_INFO_DESK.z - MALL_INFO_DESK.radius,
      MALL_INFO_DESK.z + MALL_INFO_DESK.radius,
      MALL_INFO_DESK.height,
    ),
    ...(GROUND_ESCALATORS[0] === undefined
      ? []
      : [
          {
            ...hallBlock(
              'escalators',
              'stair',
              GROUND_ESCALATORS[0].x - 0.4,
              GROUND_ESCALATORS[0].x + ESCALATOR_RUN + 0.4,
              -ESCALATOR_HALF,
              ESCALATOR_HALF,
              /* A storey tall at its head: the camera keeps out of the whole run. */
              3.6,
            ),
            interactAt: { x: OX - 22.45, z: OZ - 2.3, facing: 60 },
          },
        ]),
    /* The two glass shafts and the wall between them, with the landing to stand on. */
    {
      ...hallBlock(
        'lift-shafts',
        'glazing',
        LIFT_X - MALL_LIFT.shaftDepth / 2,
        LIFT_X + MALL_LIFT.shaftDepth / 2,
        Math.min(...MALL_LIFTS.map((l) => l.z)) - MALL_LIFT.shaftWidth / 2,
        Math.max(...MALL_LIFTS.map((l) => l.z)) + MALL_LIFT.shaftWidth / 2,
        3.5,
      ),
      id: GALLERIA_LIFT_ID,
      interactAt: {
        x: OX + LIFT_X + LIFT_FACE * (MALL_LIFT.shaftDepth / 2 + 1.1),
        z: OZ,
        /* Side on to the doors, so coming out he looks along the landing, not into the front opposite. */
        facing: 0,
      },
    },
    /* The way out: the automatic doors onto the plaza. Not solid; the wall is the edge. */
    {
      id: GALLERIA_DOOR_ID,
      kind: 'sliding-door',
      room: ROOM,
      x: 0.3,
      z: OZ,
      width: 0.3,
      depth: 6,
      height: 3,
      rotation: 0,
      solid: false,
      interactAt: { ...ARRIVAL, facing: CONCOURSE_ARRIVAL.facing + 180 },
    },
  ],
  /* On the paw in the floor, looking down the atrium. */
  spawnPoints: [ARRIVAL],
};

/**
 * What the game draws of the mall round a player on the ground floor.
 *
 * The harness page draws all three floors and 380 people for the films:
 * 209 draw calls and 896,000 triangles, which no phone is asked to carry.
 * In the game the crowd is the nearest `crowd`, under the street's own
 * rules for who is a full model (`CROWD_LOD`, by device tier).
 */
export const GALLERIA_PLAY = { crowd: 70 } as const;
