import type { BrandCategory } from '../brands/types.js';
import type { MallFitId } from './tenants.js';

/**
 * The shape of the mall: levels, the atrium void, galleries, bridges,
 * escalators, lifts, entrances and the shop units Lane 11's brands fill.
 *
 * Axes: x runs the length of the mall (west to east), z across it (south
 * to north), y up. Metres throughout. `docs/design/MALL.md` §3.
 */

/** A floor of the mall. P1 is the car-park lobby under the ground floor. */
export type MallLevelId = 'p1' | 'g' | 'l1' | 'l2';

export interface MallLevel {
  readonly id: MallLevelId;
  /** What the slab edge and the lift plate say. */
  readonly plate: string;
  /** The finished floor height. */
  readonly y: number;
}

/** An axis-aligned rectangle on plan. */
export interface PlanRect {
  readonly x0: number;
  readonly x1: number;
  readonly z0: number;
  readonly z1: number;
}

/** A bridge across the void, on one level. */
export interface MallBridge extends PlanRect {
  readonly level: MallLevelId;
}

/** Which way the steps go, seen from the bottom landing. */
export type EscalatorDirection = 'up' | 'down';

/**
 * One escalator. The bottom comb plate is at `(x, from.y, z)`; it rises
 * along +x when `heading` is 1 and along -x when it is -1.
 */
export interface EscalatorDef {
  readonly id: string;
  readonly from: MallLevelId;
  readonly to: MallLevelId;
  /** Centre line across the mall. */
  readonly z: number;
  /** The bottom comb plate along the mall. */
  readonly x: number;
  readonly heading: 1 | -1;
  readonly direction: EscalatorDirection;
}

/** A lift car and its glass shaft, standing in the void. */
export interface LiftDef {
  readonly id: string;
  /** Centre of the car on plan. */
  readonly x: number;
  readonly z: number;
  /** The levels it stops at, lowest first. */
  readonly stops: readonly MallLevelId[];
  /** Which way the doors face: +1 east, -1 west. */
  readonly doorsFace: 1 | -1;
}

export type MallSide = 'north' | 'south';

/**
 * A shop unit: the shell Lane 11's brand fits out. The contract Lane 11
 * places tenants against is `unitContract` in `units.ts` and `docs/design/MALL.md` §9.
 */
export interface ShopUnitSlot {
  readonly id: string;
  readonly level: MallLevelId;
  /** Which gallery the front faces from; anchors stand at the east end. */
  readonly side: MallSide | 'east';
  /** Frontage along the gallery, west to east (for an anchor, the unit's own x span). */
  readonly x0: number;
  readonly x1: number;
  /** The kind of tenant the slot is laid out for, in the brand bible's own words. */
  readonly category: BrandCategory;
  /** The tenant from Lane 11's bible or the mall's own (`tenants.ts`), or null while shuttered. */
  readonly brandId: string | null;
  /** How the unit is fitted out, where that is not simply its tenant's category. */
  readonly fit?: MallFitId;
}

/** A way in from the plaza. */
export interface MallEntrance {
  readonly id: string;
  /** Where the doors stand on plan. */
  readonly x: number;
  readonly z: number;
  /** Opening width. */
  readonly width: number;
  /** The way the doors face outward: 'west' or 'south'. */
  readonly faces: 'west' | 'south';
}
