/**
 * Quay Galleria: the plan of the mall inside Lane 11's plaza complex in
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
  MallSide,
  PlanRect,
  ShopUnitSlot,
  UnitCategory,
} from './types.js';

export const MALL_NAME = 'Quay Galleria';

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

/** Frontage of a standard unit. */
const UNIT = 7.5;
const UNITS_FROM = -30;
const UNITS_PER_ROW = 8;

/** What each run of units is laid out for, west to east. */
const ROW_CATEGORIES: Readonly<
  Record<'g' | 'l1' | 'l2', Readonly<Record<MallSide, readonly UnitCategory[]>>>
> = {
  g: {
    south: ['phones', 'pharmacy', 'cafe', 'service', 'service', 'beauty', 'shoes', 'books'],
    north: [
      'service',
      'fashion',
      'fashion',
      'electronics',
      'electronics',
      'sportswear',
      'cafe',
      'beauty',
    ],
  },
  l1: {
    south: ['fashion', 'fashion', 'shoes', 'sportswear', 'home', 'home', 'books', 'phones'],
    north: [
      'service',
      'beauty',
      'fashion',
      'sportswear',
      'electronics',
      'fashion',
      'shoes',
      'cafe',
    ],
  },
  l2: {
    south: [
      'cinema',
      'cinema',
      'fashion',
      'beauty',
      'cafe',
      'food-counter',
      'food-counter',
      'food-counter',
    ],
    north: [
      'service',
      'books',
      'phones',
      'home',
      'food-counter',
      'food-counter',
      'food-counter',
      'food-counter',
    ],
  },
};

function unitRow(level: 'g' | 'l1' | 'l2', side: MallSide): ShopUnitSlot[] {
  const categories = ROW_CATEGORIES[level][side];
  const row: ShopUnitSlot[] = [];
  for (let index = 0; index < UNITS_PER_ROW; index += 1) {
    const category = categories[index] ?? 'service';
    /* The core and the south passage are not lettable. */
    if (category === 'service') continue;
    const x0 = UNITS_FROM + UNIT * index;
    row.push({
      id: `${level}-${side}-${index + 1}`,
      level,
      side,
      x0,
      x1: x0 + UNIT,
      category,
      brandId: null,
    });
  }
  return row;
}

/** The two anchors at the east end, full depth, and the units along the galleries. */
export const MALL_UNITS: readonly ShopUnitSlot[] = [
  ...(['g', 'l1', 'l2'] as const).flatMap((level) =>
    [unitRow(level, 'south'), unitRow(level, 'north')].flat(),
  ),
  {
    id: 'g-anchor',
    level: 'g',
    side: 'north',
    x0: 30,
    x1: 40,
    category: 'supermarket',
    brandId: null,
  },
  { id: 'l1-anchor', level: 'l1', side: 'north', x0: 30, x1: 40, category: 'home', brandId: null },
];

/** Raised planters down the ground-floor spine, each with a tree. */
export const ATRIUM_PLANTERS: readonly PlanRect[] = [
  { x0: -2.5, x1: 2.5, z0: -2.2, z1: 2.2 },
  { x0: 12, x1: 18, z0: -2.2, z1: 2.2 },
  { x0: -27, x1: -23, z0: -2.2, z1: 2.2 },
];
