/**
 * What stands on Glasswharf's public floor, and where people can walk.
 *
 * The benches down the ground-floor spine, the information desk in the
 * entrance hall, the food court's seating in the Level 2 east hall, and the
 * walkways: the lanes along each level's galleries and the places a lane can
 * cross to the other side. The shell draws the furniture from here and the
 * crowd walks the lanes from here, so the two cannot disagree about where a
 * bench is. `docs/design/MALL-LEVEL.md` §2.
 */

import type { MallLevelId, PlanRect } from './types.js';
import type { Brand } from '../brands/types.js';
import { mallLevelY } from './layout.js';
import { mallTenantById } from './tenants.js';
import { MALL_UNITS } from './units.js';

/** Where the atrium's columns stand along x, a metre back from the void on both sides. */
export const MALL_COLUMN_XS: readonly number[] = [-22.5, -15, -7.5, 0, 7.5, 15, 22.5];

/**
 * The heights the mall's furniture is cut to, metres: the raccoon's cut
 * (`docs/DECISIONS.md`, 22 December). Heights only: widths are left alone.
 */
export const MALL_CUT = { seat: 0.3, stool: 0.45, table: 0.56, bar: 0.74 } as const;

/** What the gallery's cafe set was made at, so its models can be brought down to the cut. */
export const CAFE_SET_MADE = { seat: 0.46, table: 0.74 } as const;

/** One backless bench: its middle on plan, length along x, and the seat's height. */
export interface MallBench {
  readonly x: number;
  readonly z: number;
  readonly length: number;
  /** Which way a sitter faces across z: out to the shops on their side. */
  readonly faces: 1 | -1;
}

export const MALL_BENCH_SEAT_Y = MALL_CUT.seat;

export const MALL_BENCHES: readonly MallBench[] = [-15, 6, 20].flatMap((x) => [
  { x, z: -4.2, length: 2.4, faces: -1 as const },
  { x, z: 4.2, length: 2.4, faces: 1 as const },
]);

/** The round information desk just inside the west doors. */
export const MALL_INFO_DESK = { x: -34.5, z: 7.6, radius: 1.3, height: 1.05 } as const;

/**
 * The food court's seating sea, in the Level 2 east hall beyond the
 * counters: four-seat tables on a grid, with the walk to the lifts kept
 * clear. Chairs sit `chairOffset` from a table's middle on both sides of x.
 */
export const MALL_FOOD_COURT = {
  level: 'l2' as MallLevelId,
  /* The east edge stops short of the feature wall's food counters, with a walk between. */
  hall: { x0: 30.8, x1: 38.9, z0: -10.6, z1: 10.6 } satisfies PlanRect,
  /** Table spacing across the hall, metres. */
  pitchX: 2.0,
  pitchZ: 2.65,
  tableTop: MALL_CUT.table,
  tableSize: 0.8,
  chairOffset: 0.62,
  seatY: MALL_CUT.seat,
} as const;

/** Every food-court table's middle, row by row. */
export function foodCourtTables(): readonly { readonly x: number; readonly z: number }[] {
  const f = MALL_FOOD_COURT;
  const out: { x: number; z: number }[] = [];
  const cols = Math.floor((f.hall.x1 - f.hall.x0) / f.pitchX);
  const rows = Math.floor((f.hall.z1 - f.hall.z0) / f.pitchZ);
  const x0 = (f.hall.x0 + f.hall.x1) / 2 - ((cols - 1) * f.pitchX) / 2;
  const z0 = (f.hall.z0 + f.hall.z1) / 2 - ((rows - 1) * f.pitchZ) / 2;
  for (let c = 0; c < cols; c += 1) {
    for (let r = 0; r < rows; r += 1) {
      /* A clear aisle down the middle of the hall, from the galleries to the far wall. */
      const z = z0 + r * f.pitchZ;
      if (Math.abs(z) < 2) continue;
      out.push({ x: x0 + c * f.pitchX, z });
    }
  }
  return out;
}

/**
 * The walkways of one level: lanes run west to east at fixed z between
 * `x0` and `x1`; `crossings` are the x where a walker may cross to a lane on
 * the other side (a bridge, or open floor clear of the void, the escalators,
 * the planters and the lift doors). `window` is the z a window-shopper
 * stops at, a step back from the glass.
 */
export interface MallWalkway {
  readonly lanes: readonly number[];
  readonly x0: number;
  readonly x1: number;
  readonly crossings: readonly number[];
  readonly window: number;
}

export const MALL_WALKWAYS: Readonly<Record<'g' | 'l1' | 'l2', MallWalkway>> = {
  /* Ground: two lanes a side, clear of the benches (z 4.5) and the columns (z 8 ± 0.4). */
  g: {
    lanes: [-9.7, -5.7, 5.7, 9.7],
    x0: -36,
    x1: 28.4,
    crossings: [-31.5, -4, 9.2, 28.4],
    window: 11,
  },
  /* Level 1: the galleries between the columns and the glass; the hall is open below to the west. */
  l1: {
    lanes: [-10.9, -9.4, 9.4, 10.9],
    x0: -25.3,
    x1: 28.8,
    crossings: [-8.8, 5.2, 27],
    window: 11.2,
  },
  /* Level 2: the same galleries, the cinema lobby to the west, the food hall to the east. */
  l2: {
    lanes: [-10.9, -9.4, 9.4, 10.9],
    x0: -29,
    x1: 29.4,
    crossings: [-27.5, -8.8, 6.6, 27],
    window: 11.2,
  },
};

/**
 * The kiosks on the ground-floor concourse: a coffee cart, a sweets kiosk
 * and a phone-case stand, each on open floor clear of the lanes, the
 * crossings, the benches and the planters. `faces` is the side the hatch
 * opens to, along z.
 */
export interface MallKiosk {
  readonly id: string;
  readonly brandId: string;
  readonly x: number;
  readonly z: number;
  readonly faces: 1 | -1;
}

export const MALL_KIOSK_SIZE = { width: 2.2, depth: 1.5, counter: 1.05, canopy: 2.55 } as const;

export const MALL_KIOSKS: readonly MallKiosk[] = [
  { id: 'kiosk-coffee', brandId: 'drip-theory', x: 6.5, z: 0, faces: -1 },
  { id: 'kiosk-sweets', brandId: 'sugar-twist', x: 21, z: 0, faces: 1 },
  { id: 'kiosk-cases', brandId: 'case-closed', x: -35.6, z: -3.4, faces: 1 },
];

/** Where a few people stop to talk, off the walking lanes: by planters and in open corners. */
export const MALL_TALK_SPOTS: readonly {
  readonly level: MallLevelId;
  readonly x: number;
  readonly z: number;
}[] = [
  { level: 'g', x: 15, z: -3.2 },
  { level: 'g', x: 13.4, z: 3.2 },
  { level: 'g', x: 0.6, z: -3.2 },
  { level: 'g', x: -1.2, z: 3.2 },
  { level: 'g', x: -36.5, z: -8.6 },
  { level: 'g', x: -37, z: 2.6 },
  { level: 'l1', x: 28.8, z: -4.6 },
  { level: 'l1', x: 28.8, z: 4.6 },
  { level: 'l2', x: 28.4, z: -5 },
  { level: 'l2', x: -33, z: 3 },
];

/** The floor a point stands over: the highest level at or below it (an eye 1.9 m up reads its own floor). */
export function mallFloorUnder(y: number): number {
  const floors = (['p1', 'g', 'l1', 'l2'] as const).map(mallLevelY);
  return floors
    .filter((floor) => floor <= y + 0.1)
    .reduce((a, b) => Math.max(a, b), floors[0] ?? 0);
}

/**
 * The low planters on the upper galleries, set against the glass every other
 * bay, clear of the walking lanes: `x`, `z` the middle, `length` along x,
 * `depth` across.
 */
export const MALL_GALLERY_PLANTER = { length: 2.4, depth: 0.8, height: 0.5 } as const;

export const MALL_GALLERY_PLANTERS: readonly {
  readonly level: MallLevelId;
  readonly x: number;
  readonly z: number;
}[] = (['l1', 'l2'] as const).flatMap((level) =>
  [-7.75, 7.75].flatMap((z) => [-18.75, 11.25].map((x) => ({ level, x, z }))),
);

/**
 * Where the cleaners stop to mop on their rounds, one per round: the food
 * hall's floor by the gallery, and the two long sides of the ground-floor
 * spine. A wet-floor sign stands beside each (`MALL_DRESSING`), so the sign
 * is always where the work is.
 */
export const MALL_CLEAN_SPOTS = {
  hall: { level: 'l2' as MallLevelId, x: 28, z: 5.5 },
  spineNorth: { level: 'g' as MallLevelId, x: 18, z: 5.7 },
  spineSouth: { level: 'g' as MallLevelId, x: -12, z: -5.7 },
} as const;

/**
 * The food hall's dressing beyond its tables (`docs/design/MALL-LEVEL.md`):
 * a feature wall on the east side (a dark marble plinth, slatted oak
 * panels either side of the tray return, and a row of lit menu boxes
 * above), pendant clusters over the tables and the warm pools they throw.
 * Heights are metres above the hall's floor.
 */
export const MALL_FOOD_HALL = {
  /** The east wall's inside face. */
  wallX: 39.98,
  plinth: 0.35,
  panelTop: 3.1,
  /** The gap the tray return keeps clear in the middle of the wall, half-width. */
  trayGap: 1.6,
  menuBoxes: { count: 6, width: 2.5, height: 0.95, y: 3.55, depth: 0.14 },
  /**
   * The food counter under each menu box: a stone front with a lit, glazed
   * display along the top, standing out from the wall by `depth`.
   */
  counter: {
    width: 2.3,
    depth: 0.62,
    height: 1.02,
    glassHeight: 0.34,
    /** The trays in the display, left to right: bread, greens, roast, rice, curry, pastry. */
    food: ['#c98f52', '#7a9a4a', '#8a5a3a', '#e8d9b8', '#b5652f', '#e3b46a'],
  },
  /** The tray return in the middle of the wall: its depth, width, and where someone stands at it. */
  trays: { depth: 0.6, width: 2.4, stand: 0.4 },
  /** Ceiling of the hall: the storey's clear height. */
  ceiling: 4.65,
  /** A cluster of three lamps over every other table, their bottoms this high. */
  pendantDrops: [2.35, 2.6, 2.85] as const,
  pendantSpread: 0.32,
  /** The warm pool a cluster throws on the floor and the table under it. */
  pool: { radius: 1.5, colour: '#ffcf8f', strength: 0.5 },
} as const;

/** Where each pendant cluster hangs: over every other table, so the hall has rhythm. */
export function foodHallClusters(): readonly { readonly x: number; readonly z: number }[] {
  return foodCourtTables().filter((_, i) => i % 2 === 0);
}

/** The hall's counters that sell from a menu, in unit order, one for each menu box. */
export function foodHallBrands(): Brand[] {
  const out: Brand[] = [];
  for (const unit of MALL_UNITS) {
    if (unit.category !== 'food-court' || unit.brandId === null) continue;
    const brand = mallTenantById(unit.brandId);
    if (brand?.menu !== undefined && brand.menu.length > 0) out.push(brand);
  }
  return out.slice(0, MALL_FOOD_HALL.menuBoxes.count);
}

/** Where someone stands to leave a tray at the return (x). */
export function foodHallTrayStop(): number {
  const h = MALL_FOOD_HALL;
  return h.wallX - 0.06 - h.trays.depth - h.trays.stand;
}

/** Where each menu box hangs along the feature wall (z): half each side of the tray return. */
export function foodHallMenuSpots(count: number): number[] {
  const h = MALL_FOOD_HALL;
  const f = MALL_FOOD_COURT;
  const half = Math.ceil(count / 2);
  const out: number[] = [];
  for (const [a, b] of [
    [f.hall.z0 + 0.4, -h.trayGap - 0.2],
    [h.trayGap + 0.2, f.hall.z1 - 0.4],
  ] as const) {
    for (let i = 0; i < half && out.length < count; i += 1) {
      out.push(a + ((b - a) * (i + 0.5)) / half);
    }
  }
  return out;
}
