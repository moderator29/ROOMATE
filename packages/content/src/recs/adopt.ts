/**
 * From an interior object to the recommendation modules' own defs.
 *
 * Lane 7's `ObjectKind` union stays the one list of things in a place
 * (ruled 14 December). When it gains the four kinds below, an object of that
 * kind is turned into the typed def by one of these functions, so adopting a
 * module is a mechanical step. This file never imports or edits the union:
 * `PlacedObject` is the part of `InteriorObjectDef` these need, and an
 * `InteriorObjectDef` is assignable to it as it stands.
 *
 * The proposed kinds: 'glass-threshold', 'pool', 'roof-deck', 'estate-gate'.
 */

import type { EstateGateDef } from './estate.js';
import { poolFromRect, type PoolDef } from './pool.js';
import { roofDeckFromRect, type RoofDeckDef, type RoofOptions } from './roof.js';
import { thresholdOnWall, type ThresholdDef } from './threshold.js';

/** The kind names proposed for Lane 7's `ObjectKind`. */
export const RECS_OBJECT_KINDS = ['glass-threshold', 'pool', 'roof-deck', 'estate-gate'] as const;
export type RecsObjectKind = (typeof RECS_OBJECT_KINDS)[number];

/** The fields of `InteriorObjectDef` the modules read. Centre, metres, degrees in right angles. */
export interface PlacedObject {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  readonly height: number;
  readonly rotation: number;
}

const quarter = (rotation: number): number => ((Math.round(rotation / 90) % 4) + 4) % 4;

/**
 * A 'glass-threshold' object.
 *
 * `x`, `z`: the middle of the glass, on the wall line. `width`: the length of
 * glass along the wall. `depth`: how far the terrace runs out (0 for none).
 * `height`: the clear height of the glass. `rotation`: which way is outside —
 * 0 is +z, 90 is +x, 180 is -z, 270 is -x.
 */
export function thresholdFromObject(
  object: PlacedObject,
  options: Partial<Pick<ThresholdDef, 'style' | 'panes' | 'open'>> & {
    readonly terrace?: Omit<NonNullable<ThresholdDef['terrace']>, 'depth'>;
  } = {},
): ThresholdDef {
  const turn = quarter(object.rotation);
  const half = object.width / 2;
  const alongX = turn === 0 || turn === 2;
  const from: readonly [number, number] = alongX
    ? [object.x - half, object.z]
    : [object.x, object.z - half];
  const to: readonly [number, number] = alongX
    ? [object.x + half, object.z]
    : [object.x, object.z + half];
  /* Left of from→to is -z for a line along +x, and +x for a line along +z. */
  const outside: 1 | -1 = turn === 0 ? -1 : turn === 2 ? 1 : turn === 1 ? 1 : -1;
  const terrace =
    object.depth <= 0
      ? null
      : {
          depth: object.depth,
          ...(options.terrace ?? {
            surface: 'deck' as const,
            edge: 'glass-rail' as const,
            edgeHeight: 1.1,
            planters: 'temperate' as const,
          }),
        };
  return thresholdOnWall(object.id, from, to, outside, {
    height: object.height,
    terrace,
    ...(options.style === undefined ? {} : { style: options.style }),
    ...(options.panes === undefined ? {} : { panes: options.panes }),
    ...(options.open === undefined ? {} : { open: options.open }),
  });
}

/**
 * A 'pool' object. `x`, `z`, `width`, `depth`: the water. `height`: the
 * deepest water. A quarter turn swaps width and depth, as `boxBounds` does.
 */
export function poolFromObject(
  object: PlacedObject,
  level = 0,
  options: Parameters<typeof poolFromRect>[3] = {},
): PoolDef {
  const turned = quarter(object.rotation) % 2 === 1;
  return poolFromRect(
    object.id,
    {
      x: object.x,
      z: object.z,
      width: turned ? object.depth : object.width,
      depth: turned ? object.width : object.depth,
    },
    object.height,
    { level, ...options },
  );
}

/** A 'roof-deck' object. `x`, `z`, `width`, `depth`: the whole roof. `level`: its height above ground. */
export function roofDeckFromObject(
  object: PlacedObject,
  level: number,
  options: RoofOptions = {},
): RoofDeckDef {
  const turned = quarter(object.rotation) % 2 === 1;
  return roofDeckFromRect(
    object.id,
    {
      x: object.x,
      z: object.z,
      width: turned ? object.depth : object.width,
      depth: turned ? object.width : object.depth,
    },
    level,
    options,
  );
}

/**
 * An 'estate-gate' object. `x`, `z`: the middle of the road at the barrier.
 * `width`: the road's width. `rotation`: 0 has the estate beyond +z.
 */
export function gateFromObject(
  object: PlacedObject,
  estate: string,
  portal: EstateGateDef['portal'],
  options: Partial<Pick<EstateGateDef, 'gatehouseSide' | 'visitorBays'>> = {},
): EstateGateDef {
  return {
    id: object.id,
    estate,
    x: object.x,
    z: object.z,
    rotation: quarter(object.rotation) * 90,
    roadWidth: object.width,
    gatehouseSide: options.gatehouseSide ?? 1,
    visitorBays: options.visitorBays ?? 3,
    portal,
  };
}
