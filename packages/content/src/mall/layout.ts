/**
 * Glasswharf: the plan of the mall inside Lane 11's plaza complex in
 * Tower Quay. The drawing is in `docs/design/MALL.md` §3.
 *
 * Origin at the centre of the ground floor. x runs west to east along the
 * atrium, z south to north across it.
 */

import { ESCALATOR, MALL_STOREY } from './tuning.js';
import type {
  EscalatorDef,
  LiftDef,
  MallBridge,
  MallEntrance,
  MallLevel,
  MallLevelId,
  PlanRect,
} from './types.js';

/**
 * The mall is the inside of Glasswharf, Lane 11's plaza complex
 * (`docs/design/PLAZA-COMPLEX.md`): one name for the building, inside and out.
 */
export const MALL_NAME = 'Glasswharf';

/** The levels, lowest first. */
export const MALL_LEVELS: readonly MallLevel[] = [
  { id: 'p1', plate: 'P1', y: -MALL_STOREY.height },
  { id: 'g', plate: 'G', y: 0 },
  { id: 'l1', plate: '1', y: MALL_STOREY.height },
  { id: 'l2', plate: '2', y: MALL_STOREY.height * 2 },
];

/** The floors the shops and the atrium are on: every level but the car-park lobby. */
export const MALL_PUBLIC_LEVELS: readonly MallLevelId[] = ['g', 'l1', 'l2'];

export function mallLevelY(id: MallLevelId): number {
  const found = MALL_LEVELS.find((level) => level.id === id);
  if (found === undefined) throw new Error(`Unknown mall level ${id}`);
  return found.y;
}

/** The roof slab's top, over Level 2. */
export const MALL_ROOF_Y = MALL_STOREY.height * 3;

/** The building's inside face, on plan. */
export const MALL_FOOTPRINT: PlanRect = { x0: -40, x1: 40, z0: -22, z1: 22 };

/** The atrium void through Level 1, Level 2 and the roof. */
export const MALL_VOID: PlanRect = { x0: -26, x1: 26, z0: -7, z1: 7 };

/** Where the galleries end and the shop fronts begin. */
export const GALLERY_DEPTH = 5;
export const SHOPFRONT_Z = MALL_VOID.z1 + GALLERY_DEPTH;

/** The main entrance hall is double height: no Level 1 floor over it. */
export const ENTRANCE_HALL: PlanRect = { x0: -40, x1: -30, z0: -12, z1: 12 };

export const MALL_BRIDGES: readonly MallBridge[] = [
  { level: 'l1', x0: -10, x1: -6, z0: MALL_VOID.z0, z1: MALL_VOID.z1 },
  { level: 'l1', x0: 4, x1: 8, z0: MALL_VOID.z0, z1: MALL_VOID.z1 },
  { level: 'l2', x0: -10, x1: -6, z0: MALL_VOID.z0, z1: MALL_VOID.z1 },
  { level: 'l2', x0: 4, x1: 8, z0: MALL_VOID.z0, z1: MALL_VOID.z1 },
];

/** Comb plate to comb plate, on plan, for one storey of rise. */
export const ESCALATOR_RUN =
  2 * ESCALATOR.flatSteps * ESCALATOR.stepDepth +
  MALL_STOREY.height / Math.tan((ESCALATOR.inclineDeg * Math.PI) / 180);

/** Centre-line offset of each escalator of a pair from the pair's middle. */
const PAIR = ESCALATOR.overallWidth / 2 + 0.06;

/**
 * Two pairs that criss-cross: G to Level 1 lands on the west bridge, and
 * Level 1 to Level 2 leaves that bridge eastward for the east bridge.
 */
export const MALL_ESCALATORS: readonly EscalatorDef[] = [
  {
    id: 'g-l1-up',
    from: 'g',
    to: 'l1',
    z: -PAIR,
    x: -10 - ESCALATOR_RUN,
    heading: 1,
    direction: 'up',
  },
  {
    id: 'g-l1-down',
    from: 'g',
    to: 'l1',
    z: PAIR,
    x: -10 - ESCALATOR_RUN,
    heading: 1,
    direction: 'down',
  },
  { id: 'l1-l2-up', from: 'l1', to: 'l2', z: PAIR, x: -6.2, heading: 1, direction: 'up' },
  { id: 'l1-l2-down', from: 'l1', to: 'l2', z: -PAIR, x: -6.2, heading: 1, direction: 'down' },
];

/** Two glass panoramic lifts at the east end of the void, down to the car park. */
export const MALL_LIFTS: readonly LiftDef[] = [
  { id: 'atrium-south', x: 25, z: -2.4, stops: ['p1', 'g', 'l1', 'l2'], doorsFace: 1 },
  { id: 'atrium-north', x: 25, z: 2.4, stops: ['p1', 'g', 'l1', 'l2'], doorsFace: 1 },
];

export const MALL_ENTRANCES: readonly MallEntrance[] = [
  { id: 'west', x: MALL_FOOTPRINT.x0, z: 0, width: 12, faces: 'west' },
  { id: 'south', x: 0, z: MALL_FOOTPRINT.z0, width: 6, faces: 'south' },
];

/** The ground-floor passage from the south doors to the atrium. */
export const SOUTH_PASSAGE: PlanRect = { x0: -3, x1: 3, z0: MALL_FOOTPRINT.z0, z1: -SHOPFRONT_Z };

/** The north-west core on every level: toilets, stair, goods lift. */
export const SERVICE_CORE: PlanRect = {
  x0: -30,
  x1: -22.5,
  z0: SHOPFRONT_Z,
  z1: MALL_FOOTPRINT.z1,
};

/**
 * Raised planters down the ground-floor spine. The first two have a tree;
 * the third, inside the doors, is low blooms only, so whoever walks in sees
 * over it to the escalators and the sculpture (`concourse.ts`).
 */
export const ATRIUM_PLANTERS: readonly PlanRect[] = [
  { x0: -2.5, x1: 2.5, z0: -2.2, z1: 2.2 },
  { x0: 12, x1: 18, z0: -2.2, z1: 2.2 },
  { x0: -27, x1: -23, z0: -2.2, z1: 2.2 },
];
export const ATRIUM_TREES: readonly PlanRect[] = ATRIUM_PLANTERS.slice(0, 2);
