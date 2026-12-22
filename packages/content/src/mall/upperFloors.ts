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

/** Where he comes in on each, in mall metres and degrees: off the escalator, or by the cinema. */
export const UPPER_ARRIVALS = {
  l1: { x: -8.1, z: 1.4, facing: 36 },
  l2: { x: -28.4, z: 0, facing: 90 },
} as const satisfies Record<UpperFloor, unknown>;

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
): InteriorObjectDef {
  return {
    ...hallBlock(id, kind, x - 0.2, x + 0.2, z - 0.2, z + 0.2, 1.1, room),
    id,
    solid: false,
    interactAt: { x: GALLERIA_OFFSET.x + x, z: GALLERIA_OFFSET.z + z, facing },
  };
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
      },
      ...(level === 'l1'
        ? [
            at(UPPER_FLOOR_IDS.l1.down, room, -8.1, 1.4, arrival.facing + 180, 'stair'),
            at(UPPER_FLOOR_IDS.l1.up, room, -7.9, -3.4, 330, 'stair'),
          ]
        : [
            at(UPPER_FLOOR_IDS.l2.down, room, 6.6, -2.8, 0, 'stair'),
            at(UPPER_FLOOR_IDS.l2.forkyard, room, 29.2, 9.6, 90, 'sliding-door'),
          ]),
    ],
    spawnPoints: [{ x: GALLERIA_OFFSET.x + arrival.x, z: GALLERIA_OFFSET.z + arrival.z }],
  };
}

export const GALLERIA_LEVEL_1_INTERIOR = floorPlan('l1', 'Galleria, Level 1');
export const GALLERIA_LEVEL_2_INTERIOR = floorPlan('l2', 'Galleria, Level 2');
