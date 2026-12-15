/**
 * Where Tuesday sits on a spot's object, and which way she faces.
 *
 * On top of it, in the middle (the sofa's back, the worktop, the wardrobe),
 * or on the floor just in front of it (under the bed, by the bowl, in the
 * sun at the long window). The front is the object's +z before its turn, as
 * it is for every prop. On the floor she faces out into the room; on top
 * she faces the way the object does.
 */

import type { InteriorObjectDef } from '@roomate/content';

const DEG = Math.PI / 180;

/** How far past the object's front edge a cat on the floor sits, metres. */
const FLOOR_CLEARANCE = 0.18;

export interface CatPlace {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, 0 is +z. */
  readonly facing: number;
}

export function catPlace(object: InteriorObjectDef, perch: 'top' | 'floor'): CatPlace {
  const turn = object.rotation * DEG;
  if (perch === 'top') {
    return {
      x: object.x,
      y: (object.elevation ?? 0) + object.height,
      z: object.z,
      facing: turn,
    };
  }
  const out = object.depth / 2 + FLOOR_CLEARANCE;
  return {
    x: object.x + Math.sin(turn) * out,
    y: 0,
    z: object.z + Math.cos(turn) * out,
    facing: turn,
  };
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
