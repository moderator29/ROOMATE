/**
 * Planting, as the placement rules hand it to whoever draws it.
 *
 * Plain data, like the rest of `packages/world`: no three.js. A record says
 * which species stands where, how big this one grew, which way it leans and
 * what it stands in. The client turns a list of these into instanced
 * geometry (`apps/client/src/world/landscape/Planting.tsx`).
 */

import type { ClimateBand, PlantingSetting, SpeciesId } from '@roomate/content';
import type { Bounds } from '../district/types.js';

/** What a plant stands in, if not the open ground. */
export type PlantContainer = 'pit' | 'planter' | 'pot';

export interface PlantRecord {
  /** Stable: the same plant on every device, and the seed of its own variety. */
  readonly id: string;
  readonly species: SpeciesId;
  readonly x: number;
  readonly z: number;
  /** Metres above the street: 0 on the ground, a storey up on a balcony. */
  readonly y: number;
  readonly rotationY: number;
  /** Metres, ground (or soil) to top. */
  readonly height: number;
  /** Metres across the crown, or the hedge's depth. */
  readonly spread: number;
  /** Radians off upright, and the bearing it leans towards. */
  readonly lean: number;
  readonly leanToward: number;
  /** -1 to 1: how far this one's leaf sits from the species' middle colour. */
  readonly tint: number;
  /** Hedges and green walls only: metres along `rotationY`'s X axis. */
  readonly length?: number;
  readonly container?: PlantContainer;
  /** Top of the container's soil, above `y`, when there is one. */
  readonly soil?: number;
  /**
   * A long planter this plant stands in with others, drawn once: its centre
   * and its size along X and Z. Only the first plant of a shared planter
   * carries it; the others have `soil` and no `container`.
   */
  readonly planterBox?: {
    readonly x: number;
    readonly z: number;
    readonly width: number;
    readonly depth: number;
  };
}

/** A lawn: a rectangle of grass laid on the ground or a roof. */
export interface LawnRecord {
  readonly id: string;
  readonly bounds: Bounds;
  readonly y: number;
}

/**
 * Everything a plant must keep off. The placement rules test every record
 * against this before they hand it back.
 */
export interface Keepouts {
  /** Carriageways: nothing grows in the road. */
  readonly roads: readonly Bounds[];
  /** Buildings, garages, pools: no trunk inside, no crown through a wall. */
  readonly footprints: readonly Bounds[];
  /** Front doors and gates: a clear circle in front of each. */
  readonly doors: readonly { readonly x: number; readonly z: number }[];
  /** Driveways, paths and crossings: walked or driven on, so kept clear. */
  readonly openings: readonly Bounds[];
}

export const NO_KEEPOUTS: Keepouts = { roads: [], footprints: [], doors: [], openings: [] };

/** A point in district metres. */
export interface Point {
  readonly x: number;
  readonly z: number;
}

/** What every rule needs to know about where it is planting. */
export interface PlantingContext {
  /** Prefix for every id the rule makes; the rule appends its own index. */
  readonly id: string;
  readonly band: ClimateBand;
  readonly setting: PlantingSetting;
  readonly keepouts: Keepouts;
}
