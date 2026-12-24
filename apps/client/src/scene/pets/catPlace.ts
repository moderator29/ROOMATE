/**
 * Where Tuesday sits on a spot's object, and which way she faces.
 *
 * She lies on something or she does not lie there. On top of a thing she
 * keeps clear of what stands on it and of whoever is sat by it, moving along
 * it if she can; with no room left the spot is taken, and she has others.
 * On the floor she faces out into the room; on top, the way the object does,
 * unless her perch turns her round.
 */

import type { CatPerch, InteriorObjectDef } from '@roomate/content';
import { cutWithItsWall } from '../props/wallMounts.ts';

const DEG = Math.PI / 180;

/** Half of her, curled up, and how high she is, in metres. */
const HALF = 0.2;
const TALL = 0.3;
/** A sitter this near has the place, in metres: his shoulders, and his head when he leans back. */
const ELBOW = 0.42;
/** How far along a long thing she looks for room, a paw's length at a time. */
const ALONG = [0, 0.25, -0.25, 0.5, -0.5, 0.75, -0.75, 1, -1] as const;

export interface CatPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
}

type Spot = { readonly x: number; readonly z: number };

/** Whether a thing takes up any of the room she needs at a place. */
function inHerWay(place: CatPlace, thing: InteriorObjectDef): boolean {
  /* A curtain or a pane is the wall's, and gives. */
  if (cutWithItsWall(thing)) return false;
  const base = thing.elevation ?? 0;
  if (base >= place.y + TALL || base + thing.height <= place.y + 0.03) return false;
  const turn = thing.rotation * DEG;
  const dx = place.x - thing.x;
  const dz = place.z - thing.z;
  const across = Math.abs(dx * Math.cos(turn) - dz * Math.sin(turn));
  const forward = Math.abs(dx * Math.sin(turn) + dz * Math.cos(turn));
  return across < thing.width / 2 + HALF && forward < thing.depth / 2 + HALF;
}

/** Her place at a spot, or null when there is no room for her there. */
export function catPlace(
  object: InteriorObjectDef,
  perch: CatPerch,
  others: readonly InteriorObjectDef[],
  sitters: readonly Spot[],
): CatPlace | null {
  const turn = object.rotation * DEG;
  const [across, forward] = perch.at;
  const wide = object.width >= object.depth;
  const half = Math.max(object.width, object.depth) / 2 - HALF;
  for (const along of perch.on === 'top' ? ALONG : [0]) {
    if (Math.abs(along + (wide ? across : forward)) > Math.max(half, 0) && along !== 0) continue;
    const u = across + (wide ? along : 0);
    const v = forward + (wide ? 0 : along);
    const place = {
      x: object.x + u * Math.cos(turn) + v * Math.sin(turn),
      y: perch.on === 'floor' ? 0 : (object.elevation ?? 0) + object.height + perch.up,
      z: object.z - u * Math.sin(turn) + v * Math.cos(turn),
      facing: turn + (perch.turn ?? 0) * DEG,
    };
    const taken =
      others.some((thing) => thing.id !== object.id && inHerWay(place, thing)) ||
      sitters.some(({ x, z }) => Math.hypot(x - place.x, z - place.z) < ELBOW);
    if (!taken) return place;
  }
  return null;
}

/** The yaw that points from one place to another, radians, 0 is +z. */
export function yawTowards(from: { x: number; z: number }, to: { x: number; z: number }): number {
  return Math.atan2(to.x - from.x, to.z - from.z);
}

/** Turn `current` towards `target` by at most `step` radians, the short way round. */
export function turnTowards(current: number, target: number, step: number): number {
  const delta = Math.atan2(Math.sin(target - current), Math.cos(target - current));
  if (Math.abs(delta) <= step) return target;
  return current + Math.sign(delta) * step;
}
