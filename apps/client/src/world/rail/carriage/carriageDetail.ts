/**
 * Which cars of a train draw which band of the carriage kit this frame.
 *
 * A car is measured from the eye to its own box (zero for a rider inside
 * it), in the train's frame, so a train seen end-on down its length and one
 * seen side-on across the tracks are judged alike. A car out of view draws
 * nothing at all; the outside band (bogies, roof pods, door surrounds) is
 * drawn for every car in view, the inside within `coarseM`, and of the
 * seats either the rider's rounded set (within `fineM`, with the poles and
 * straps) or the plain blocks beyond it.
 */

import { RIVERSIDE_CENTRAL } from '@roomate/content';
import type { CarriageBand } from './carriageKit.ts';

const T = RIVERSIDE_CENTRAL.train;
const HALF_LENGTH = T.carLength / 2;
const HALF_WIDTH = T.carWidth / 2;
/** The car's height above the platform top, for the box: from the rail to the roof. */
const BOTTOM = -RIVERSIDE_CENTRAL.platforms.height;
const TOP = BOTTOM + T.carHeight;

export interface DetailReach {
  /** The inside seen through the glass, metres. */
  readonly coarseM: number;
  /** What a rider sees, metres. */
  readonly fineM: number;
}

export interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/** Metres from a point to one car's box, in the train's frame; zero inside it. */
export function distanceToCar(centre: number, eye: Point3): number {
  const dx = Math.max(0, Math.abs(eye.x - centre) - HALF_LENGTH);
  const dz = Math.max(0, Math.abs(eye.z) - HALF_WIDTH);
  const dy = eye.y < BOTTOM ? BOTTOM - eye.y : Math.max(0, eye.y - TOP);
  return Math.hypot(dx, dy, dz);
}

/** The cars, by index into `centres`, each band draws. */
export function carsInBand(
  centres: readonly number[],
  eye: Point3,
  inView: readonly boolean[],
  reach: DetailReach,
  /** The cars drawn whole at any distance. With it, the rest keep plain seats: no car changes as it comes. */
  whole?: readonly number[],
): Readonly<Record<CarriageBand, readonly number[]>> {
  const outside: number[] = [];
  const inside: number[] = [];
  const far: number[] = [];
  const near: number[] = [];
  centres.forEach((centre, car) => {
    if (inView[car] !== true) return;
    outside.push(car);
    if (whole !== undefined) {
      inside.push(car);
      (whole.includes(car) ? near : far).push(car);
      return;
    }
    const distance = distanceToCar(centre, eye);
    if (distance > reach.coarseM) return;
    inside.push(car);
    if (distance <= reach.fineM) near.push(car);
    else far.push(car);
  });
  return { outside, inside, far, near };
}
