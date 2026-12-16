/**
 * The handshake between the bikes and the far crowd.
 *
 * The bikes (`transit/Cyclists.tsx`) drive and draw the bicycles; the
 * riders on them are raccoons, drawn by the crowd's own flipbook in its
 * own single draw (`Crowd.tsx`), posed from the pedal stroke baked there
 * (`crowdBake.ts`). The crowd says how each rider is built — their leg,
 * which sizes the bike — and the bikes say where each rider sits and how
 * far round the pedals are. Plain mutable state, written inside `useFrame`.
 */

import type { CrowdModelId } from '@roomate/content';
import type { RideFit } from './crowdBake.ts';

export interface CrowdRider {
  model: CrowdModelId;
  /** The saddle's top, where the hips go, in the district's metres. */
  x: number;
  y: number;
  z: number;
  facing: number;
  /** Standing height in metres: the rider is drawn at this size. */
  height: number;
  /** Left pedal angle, radians from the top of the stroke. */
  crank: number;
  /** 0 riding, 1 stopped with a foot on the road. */
  footDown: number;
  /** The coat the rider is tinted with, as the crowd tints its walkers. */
  coat: string;
}

export interface RideLink {
  /** The most riders ever out at once: the crowd keeps that many slots. */
  readonly capacity: number;
  /** Written by the crowd once its flipbook is baked. */
  fits: ReadonlyMap<CrowdModelId, RideFit> | null;
  /** Written by the bikes every frame: the first `count` are live. */
  readonly riders: CrowdRider[];
  count: number;
}

export function createRideLink(capacity: number): RideLink {
  return { capacity, fits: null, riders: [], count: 0 };
}
