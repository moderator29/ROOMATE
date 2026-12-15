/**
 * Glasswharf's shop units, with their tenants, and the contract Lane 11
 * fits a brand into (`docs/design/MALL.md` §9).
 *
 * Four units hold the mall's own specialists (`tenants.ts`): a toy shop, a
 * phone shop, a jeweller and a sports shop; one stays shuttered.
 *
 * Tenants follow Lane 11's unit table (`docs/design/PLAZA-COMPLEX.md` §2)
 * level for level: Aisle Nine, Fullbar, Laceway and Copperhold on the
 * ground floor; Mirror Test, Velvet Hour, Well Kept and Short Back on Level
 * 1; Forkyard's eight counters and Quiet Please on Level 2. The other units
 * carry branches of brands from the same bible, chosen by category, and a
 * few stand shuttered, the way a real mall always has one or two. Lane 11
 * owns who goes where: changing a tenant is one `brandId` here.
 *
 * Fronts face the gallery. A unit's frontage is 7.5 m or a double of 15 m;
 * the depth is the 10 m from the shop line to the outside wall; anchors at
 * the east end are 10 m by the full 44 m.
 */

import { MALL_FOOTPRINT, SHOPFRONT_Z, mallLevelY } from './layout.js';
import { MALL_STOREY } from './tuning.js';
import type { MallLevelId, MallSide, PlanRect, ShopUnitSlot } from './types.js';
import type { BrandCategory } from '../brands/types.js';
import type { MallFitId } from './tenants.js';

/** The shop front's own numbers, the same on every unit. Metres above the unit's floor. */
export const MALL_FRONT = {
  /** Width of the stone pier either side of a front. */
  pier: 0.35,
  /** Top of the glazing, where the sign band starts. */
  glazingTo: 3.4,
  /** Height of the sign band over the glass. */
  signBand: 0.8,
  /** The open doorway in the middle of the front. */
  doorWidth: 2.6,
  doorHeight: 3.4,
  /** The dropped ceiling inside the unit and over the galleries. */
  clearHeight: MALL_STOREY.height - MALL_STOREY.slab - 0.4,
} as const;

type Row = readonly (readonly [
  x0: number,
  x1: number,
  category: BrandCategory,
  brandId: string | null,
  fit?: MallFitId,
])[];

function row(level: MallLevelId, side: MallSide, entries: Row): ShopUnitSlot[] {
  return entries.map(([x0, x1, category, brandId, fit], index) => ({
    id: `${level}-${side === 'south' ? 's' : 'n'}${index + 1}`,
    level,
    side,
    x0,
    x1,
    category,
    brandId,
    ...(fit === undefined ? {} : { fit }),
  }));
}

export const MALL_UNITS: readonly ShopUnitSlot[] = [
  /* Ground floor. South: the passage to the south doors is at x -7.5..7.5. North: the core is at -30..-22.5. */
  ...row('g', 'south', [
    [-30, -22.5, 'bank', 'copperhold'],
    [-22.5, -15, 'coffee', 'slow-pour'],
    [-15, -7.5, 'bookshop', 'dog-ear-books', 'books'],
    [7.5, 15, 'florist', 'late-bloom'],
    [15, 30, 'sportswear', 'laceway'],
  ]),
  ...row('g', 'north', [
    [-22.5, -7.5, 'electronics', 'fullbar'],
    [-7.5, 0, 'convenience', 'still-open'],
    [0, 7.5, 'shoes', 'toe-room'],
    [7.5, 15, 'bakery', 'proof-hour'],
    [15, 22.5, 'kiosk', 'tumble-box', 'toys'],
    [22.5, 30, 'fashion', 'off-the-rail', 'fashion'],
  ]),
  /* Level 1. */
  ...row('l1', 'south', [
    [-30, -15, 'fashion', 'mirror-test', 'fashion'],
    [-15, -7.5, 'barber', 'short-back'],
    [-7.5, 0, 'pharmacy', 'well-kept', 'pharmacy'],
    [0, 7.5, 'beauty', 'velvet-hour'],
    [7.5, 15, 'fashion', 'glint-case', 'jewellery'],
    [15, 30, 'gym', 'sweat-equity'],
  ]),
  ...row('l1', 'north', [
    [-22.5, -15, 'coffee', 'grindshift'],
    [-15, -7.5, 'electronics', 'callbox', 'phones'],
    [-7.5, 0, 'kiosk', 'pocket-stop'],
    [0, 15, 'arcade', 'tilt-hall'],
    [15, 22.5, 'burgers', 'hotplate'],
    [22.5, 30, 'florist', null],
  ]),
  /* Level 2: Quiet Please at the west, Forkyard's eight counters at the east. */
  ...row('l2', 'south', [
    [-30, -15, 'cinema', 'quiet-please'],
    [-15, -7.5, 'fine-dining', 'ninth-course'],
    [-7.5, 0, 'food-court', 'crumbcoat'],
    [0, 7.5, 'food-court', 'bunline'],
    [7.5, 15, 'food-court', 'doughwheel'],
    [15, 22.5, 'food-court', 'long-pull'],
    [22.5, 30, 'food-court', 'pearlwell'],
  ]),
  ...row('l2', 'north', [
    [-22.5, -7.5, 'cinema', 'quiet-please'],
    [-7.5, 0, 'food-court', 'pulp-mill'],
    [0, 7.5, 'food-court', 'drip-theory'],
    [7.5, 15, 'food-court', 'grindshift'],
    [15, 30, 'sportswear', 'full-stretch', 'sports'],
  ]),
  /* The anchors, at the east end of the ground floor and Level 1. */
  {
    id: 'g-anchor',
    level: 'g',
    side: 'east',
    x0: 30,
    x1: 40,
    category: 'supermarket',
    brandId: 'aisle-nine',
    fit: 'supermarket',
  },
  {
    id: 'l1-anchor',
    level: 'l1',
    side: 'east',
    x0: 30,
    x1: 40,
    category: 'home-furniture',
    brandId: 'nestwell',
  },
];

/** Everything Lane 11 needs to fit a brand into a unit, derived from the slot. */
export interface UnitContract {
  readonly unit: ShopUnitSlot;
  /** The unit on plan. */
  readonly plan: PlanRect;
  /** Its finished floor. */
  readonly floorY: number;
  /** Width of the front along the gallery, pier to pier. */
  readonly frontage: number;
  /** From the shop line back to the rear wall. */
  readonly depth: number;
  /** Floor to the dropped ceiling. */
  readonly clearHeight: number;
  /** Middle of the front at floor level, and the way it faces (out to the gallery). */
  readonly front: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly nx: number;
    readonly nz: number;
  };
  /** The doorway, centred on `front`. */
  readonly door: { readonly width: number; readonly height: number };
  /** The sign zone on the fascia: its centre, and its size facing `front`'s normal. */
  readonly sign: {
    readonly x: number;
    readonly y: number;
    readonly z: number;
    readonly width: number;
    readonly height: number;
  };
}

export function unitContract(unit: ShopUnitSlot): UnitContract {
  const floorY = mallLevelY(unit.level);
  const f = MALL_FRONT;
  if (unit.side === 'east') {
    const plan = { x0: unit.x0, x1: unit.x1, z0: MALL_FOOTPRINT.z0, z1: MALL_FOOTPRINT.z1 };
    const frontage = SHOPFRONT_Z * 2;
    return {
      unit,
      plan,
      floorY,
      frontage,
      depth: unit.x1 - unit.x0,
      clearHeight: f.clearHeight,
      front: { x: unit.x0, y: floorY, z: 0, nx: -1, nz: 0 },
      door: { width: f.doorWidth * 2, height: f.doorHeight },
      sign: {
        x: unit.x0 - 0.11,
        y: floorY + f.glazingTo + f.signBand / 2,
        z: 0,
        width: frontage - f.pier * 2,
        height: f.signBand,
      },
    };
  }
  const south = unit.side === 'south';
  const frontZ = south ? -SHOPFRONT_Z : SHOPFRONT_Z;
  const nz = south ? 1 : -1;
  const plan = south
    ? { x0: unit.x0, x1: unit.x1, z0: MALL_FOOTPRINT.z0, z1: -SHOPFRONT_Z }
    : { x0: unit.x0, x1: unit.x1, z0: SHOPFRONT_Z, z1: MALL_FOOTPRINT.z1 };
  const frontage = unit.x1 - unit.x0;
  return {
    unit,
    plan,
    floorY,
    frontage,
    depth: plan.z1 - plan.z0,
    clearHeight: f.clearHeight,
    front: { x: (unit.x0 + unit.x1) / 2, y: floorY, z: frontZ, nx: 0, nz },
    door: { width: Math.min(f.doorWidth, frontage * 0.35), height: f.doorHeight },
    sign: {
      x: (unit.x0 + unit.x1) / 2,
      y: floorY + f.glazingTo + f.signBand / 2,
      z: frontZ + nz * 0.11,
      width: frontage - f.pier * 2,
      height: f.signBand,
    },
  };
}

/** The units on one level. */
export function unitsOn(level: MallLevelId): readonly ShopUnitSlot[] {
  return MALL_UNITS.filter((unit) => unit.level === level);
}
