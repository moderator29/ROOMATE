/**
 * What the guide is told about a place: what is solid, what is shut, where
 * the road is and where it may be crossed.
 *
 * The world already knows all of this. The client hands over the very boxes
 * the raccoon bumps into and the road network the road kit draws, so a route
 * cannot disagree with the street: nothing here is authored twice.
 *
 * Metres in the place's own frame: x east, z south, as everywhere else.
 */

import type { RoadNetwork } from '@roomate/content';
import type { Bounds, Obstacles } from '../world/collision.js';

export interface GuidePoint {
  readonly x: number;
  readonly z: number;
}

/** Ground nobody may be sent over, although nothing there stops the raccoon. */
export interface NoGo {
  readonly why: 'water' | 'shut' | 'furniture';
  readonly bounds: Bounds;
}

/** A painted crossing, kerb to kerb. */
export interface GuideCrossing {
  readonly a: GuidePoint;
  readonly b: GuidePoint;
  /** The signalled junction whose walking figure rules it, or null for a plain zebra. */
  readonly junction: string | null;
}

/** Something a direction can be given by: "left at Green Crate". */
export interface GuideLandmark extends GuidePoint {
  readonly name: string;
}

export interface GuideArea {
  /** The place's address. */
  readonly id: string;
  readonly solid: Obstacles;
  readonly noGo: readonly NoGo[];
  /** Null where there is no road to drive on. */
  readonly roads: RoadNetwork | null;
  readonly crossings: readonly GuideCrossing[];
  /** Cars already standing at the kerb. */
  readonly parked: readonly GuidePoint[];
  readonly landmarks: readonly GuideLandmark[];
  /** Street names by road segment. A segment missing here has no name yet. */
  readonly streetNames: ReadonlyMap<string, string>;
}

/** Everything a body must keep out of, in one set. */
export function guideSolids(area: GuideArea): Obstacles {
  const noGo = area.noGo.map((shut) => shut.bounds);
  return {
    arena: area.solid.arena,
    boxes: [...area.solid.boxes, ...noGo],
    solid: [...(area.solid.solid ?? area.solid.boxes), ...noGo],
  };
}

export function apartM(a: GuidePoint, b: GuidePoint): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  return Math.sqrt(dx * dx + dz * dz);
}

export function lengthOf(points: readonly GuidePoint[]): number {
  let total = 0;
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a !== undefined && b !== undefined) total += apartM(a, b);
  }
  return total;
}
