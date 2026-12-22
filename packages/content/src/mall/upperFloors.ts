/**
 * The Galleria's Level 1 and Level 2 as places a raccoon walks: the two
 * long galleries, the bridges between them and the landing by the lifts.
 *
 * Each is a plan of its own with the same corner as the ground floor's
 * (`place.ts`), so `GALLERIA_OFFSET` turns a mall coordinate into a plan one
 * on every floor, and the client lowers the whole mall by the floor's height
 * under his feet. The drop into the atrium is solid and low: he stops at
 * the glass, and the camera looks over it.
 */

import type { InteriorDef, InteriorObjectDef } from '../apartment/types.js';
import { GALLERIA_LEVEL_1, GALLERIA_LEVEL_2, GALLERIA_PLACE } from '../city/places.js';
import { DOUGHNUT_SHRINE, LONG_QUEUE } from './concourse.js';
import { MALL_COLUMN_XS, MALL_GALLERY_PLANTER, MALL_GALLERY_PLANTERS } from './floor.js';
import { ENTRANCE_HALL, MALL_BRIDGES, MALL_LIFTS, MALL_VOID, SHOPFRONT_Z } from './layout.js';
import { hallPieceBlocks } from './hallPieces.js';
import { GALLERIA_OFFSET, hallBlock } from './place.js';
import { MALL_LIFT } from './tuning.js';
import type { MallLevelId } from './types.js';

export type UpperFloor = 'l1' | 'l2';

/** What on each floor leads to another. */
export const UPPER_FLOOR_IDS = {
  l1: { down: 'galleria-l1-down', up: 'galleria-l1-up', lift: 'galleria-l1-lifts' },
  l2: {
    down: 'galleria-l2-down',
    lift: 'galleria-l2-lifts',
    forkyard: 'galleria-l2-forkyard',
  },
} as const;

interface Landing {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
}

/**
 * Where he comes in on each, in mall metres and degrees. Every one is on the
 * open gallery with `ARRIVAL_CLEAR_M` behind him, so the lens is never in a
 * railing, a lift or an escalator's head, and each looks at something: the
 * floor's joke, or the fronts he has come up for.
 */
export const UPPER_ARRIVALS = {
  /** The queue, whose last raccoon is two steps on and has turned round to him. */
  l1: { x: 15.8, z: 9.9, facing: 90 },
  /** The doughnut and its mourners, six metres on and to his left, so that he is not standing before the sign. */
  l2: { x: -18.4, z: 9.9, facing: 84 },
} as const satisfies Record<UpperFloor, Landing>;

/** Off the escalators and out of the lifts: a few paces on from where they are used. */
export const UPPER_LANDINGS = {
  /** Past the head of the pair from the ground floor, with the shops down the left. */
  l1Escalator: { x: -12.6, z: 9.9, facing: 90 },
  /** The queue again, from its side. */
  l1Lift: { x: 27.6, z: 2.4, facing: 350 },
  /** Along the counters toward the food hall. */
  l2Escalator: { x: 9.2, z: 9.9, facing: 90 },
  l2Lift: { x: 28.4, z: -2.6, facing: 20 },
} as const satisfies Record<string, Landing>;

/** Clear floor behind an arrival, metres: what the following camera stands off, and a little. */
export const ARRIVAL_CLEAR_M = 5;

/** The floor a place stands on, for whoever draws the mall. */
export const GALLERIA_FLOOR_OF: Readonly<Record<string, MallLevelId>> = {
  [GALLERIA_PLACE]: 'g',
  [GALLERIA_LEVEL_1]: 'l1',
  [GALLERIA_LEVEL_2]: 'l2',
};

const PLAN_W = GALLERIA_OFFSET.x + 30;
const PLAN_D = SHOPFRONT_Z * 2;
/** A balustrade's top: over his waist, under the lens. */
const GLASS = 1.1;
const COLUMN = 0.4;
/** The west bridge's far edge, where the drop begins again. */
const WEST_BRIDGE_X1 = -6;

/** What is left of the atrium's drop once this floor's bridges are over it. */
function drops(level: UpperFloor): readonly (readonly [number, number])[] {
  const bridges = MALL_BRIDGES.filter((b) => b.level === level)
    .map((b) => [b.x0, b.x1] as const)
    .sort((a, b) => a[0] - b[0]);
  const out: (readonly [number, number])[] = [];
  let from = MALL_VOID.x0;
  for (const [x0, x1] of bridges) {
    out.push([from, x0]);
    from = x1;
  }
  out.push([from, MALL_VOID.x1]);
  return out;
}

function at(
  id: string,
  room: string,
  x: number,
  z: number,
  facing: number,
  kind: InteriorObjectDef['kind'],
  lands?: Landing,
): InteriorObjectDef {
  return {
    ...hallBlock(id, kind, x - 0.2, x + 0.2, z - 0.2, z + 0.2, 1.1, room),
    id,
    solid: false,
    interactAt: { x: GALLERIA_OFFSET.x + x, z: GALLERIA_OFFSET.z + z, facing },
    ...(lands === undefined ? {} : { landAt: onPlan(lands) }),
  };
}

function onPlan(at: Landing): Landing {
  return { x: GALLERIA_OFFSET.x + at.x, z: GALLERIA_OFFSET.z + at.z, facing: at.facing };
}

function floorPlan(level: UpperFloor, name: string): InteriorDef {
  const id = level === 'l1' ? 'galleria-level-1' : 'galleria-level-2';
  const room = `${id}-gallery`;
  const wall = (side: string, from: [number, number], to: [number, number]) => ({
    id: `${id}-${side}`,
    from,
    to,
    kind: 'exterior' as const,
    thickness: 0.3,
  });
  const put = (
    part: string,
    kind: InteriorObjectDef['kind'],
    x0: number,
    x1: number,
    z0: number,
    z1: number,
    height: number,
  ): InteriorObjectDef => hallBlock(`${level}-${part}`, kind, x0, x1, z0, z1, height, room);
  const arrival = UPPER_ARRIVALS[level];
  const liftX = MALL_LIFTS[0]?.x ?? 25;
  const q = LONG_QUEUE;
  const d = DOUGHNUT_SHRINE;
  return {
    id,
    name,
    width: PLAN_W,
    depth: PLAN_D,
    cellSize: 0.25,
    rooms: [{ id: room, name, x: [0, PLAN_W], z: [0, PLAN_D], floor: 'tile', warmth: 'warm' }],
    walls: [
      wall('south', [0, 0], [PLAN_W, 0]),
      wall('north', [0, PLAN_D], [PLAN_W, PLAN_D]),
      wall('east', [PLAN_W, 0], [PLAN_W, PLAN_D]),
      wall('west', [0, 0], [0, PLAN_D]),
    ],
    objects: [
      ...drops(level).map(([x0, x1], i) =>
        put(`drop-${String(i + 1)}`, 'glazing', x0, x1, MALL_VOID.z0, MALL_VOID.z1, GLASS),
      ),
      ...(level === 'l1'
        ? [
            /* No floor over the entrance hall. */
            put(
              'hall-drop',
              'glazing',
              ENTRANCE_HALL.x0,
              ENTRANCE_HALL.x1,
              -SHOPFRONT_Z,
              SHOPFRONT_Z,
              GLASS,
            ),
            /* The pair up from the ground floor steps off here, and the pair to Level 2 leaves. */
            put('escalator-in', 'stair', -10.7, -9.3, -1.7, 1.7, GLASS),
            put('escalator-out', 'stair', -6.9, WEST_BRIDGE_X1, -1.7, 1.7, GLASS),
            put('queue', 'gate-totem', q.x0, q.x1, q.z0, q.z1, q.postHeight),
          ]
        : [
            /* The last steps of the pair up from Level 1 land on the east bridge. */
            put('escalator-head', 'stair', 4, 5.5, -1.7, 1.7, GLASS),
            put(
              'doughnut',
              'gate-totem',
              d.x - d.tape,
              d.x + d.tape,
              d.z - d.tape,
              d.z + d.tape,
              1,
            ),
          ]),
      ...hallPieceBlocks(level, put),
      ...MALL_COLUMN_XS.flatMap((x) =>
        [MALL_VOID.z0 - 1, MALL_VOID.z1 + 1].map((z, side) =>
          put(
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
      ...MALL_GALLERY_PLANTERS.filter((p) => p.level === level).map((p, i) =>
        put(
          `planter-${String(i + 1)}`,
          'planter-bed',
          p.x - MALL_GALLERY_PLANTER.length / 2,
          p.x + MALL_GALLERY_PLANTER.length / 2,
          p.z - MALL_GALLERY_PLANTER.depth / 2,
          p.z + MALL_GALLERY_PLANTER.depth / 2,
          MALL_GALLERY_PLANTER.height,
        ),
      ),
      {
        ...put(
          'shafts',
          'glazing',
          liftX - MALL_LIFT.shaftDepth / 2,
          liftX + MALL_LIFT.shaftDepth / 2,
          Math.min(...MALL_LIFTS.map((l) => l.z)) - MALL_LIFT.shaftWidth / 2,
          Math.max(...MALL_LIFTS.map((l) => l.z)) + MALL_LIFT.shaftWidth / 2,
          3.5,
        ),
        id: UPPER_FLOOR_IDS[level].lift,
        interactAt: {
          x: GALLERIA_OFFSET.x + liftX + MALL_LIFT.shaftDepth / 2 + 1.1,
          z: GALLERIA_OFFSET.z,
          facing: 0,
        },
        landAt: onPlan(level === 'l1' ? UPPER_LANDINGS.l1Lift : UPPER_LANDINGS.l2Lift),
      },
      ...(level === 'l1'
        ? [
            at(UPPER_FLOOR_IDS.l1.down, room, -8.1, 1.4, 216, 'stair', UPPER_LANDINGS.l1Escalator),
            at(UPPER_FLOOR_IDS.l1.up, room, -7.9, -3.4, 330, 'stair', UPPER_LANDINGS.l1Escalator),
          ]
        : [
            at(UPPER_FLOOR_IDS.l2.down, room, 6.6, -2.8, 0, 'stair', UPPER_LANDINGS.l2Escalator),
            at(UPPER_FLOOR_IDS.l2.forkyard, room, 29.2, 9.6, 90, 'sliding-door'),
          ]),
    ],
    spawnPoints: [{ x: GALLERIA_OFFSET.x + arrival.x, z: GALLERIA_OFFSET.z + arrival.z }],
  };
}

export const GALLERIA_LEVEL_1_INTERIOR = floorPlan('l1', 'Galleria, Level 1');
export const GALLERIA_LEVEL_2_INTERIOR = floorPlan('l2', 'Galleria, Level 2');
