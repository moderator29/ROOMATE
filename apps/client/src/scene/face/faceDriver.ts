/**
 * The seam for raccoon faces.
 *
 * Every rig reads `Motion.expression` each frame and hands it, with its own
 * scene graph, to the registered face driver. Until the characters lane
 * registers one, nothing happens and nothing is paid. One driver for every
 * raccoon, so the faces stay one consistent look (ART-DIRECTION.md).
 */

import type { Object3D } from 'three';
import type { Expression } from '@roomate/content';

export interface FaceInput {
  /** The raccoon's own cloned scene graph: bones, morph targets, materials. */
  readonly scene: Object3D;
  readonly characterId: string;
  /** What the face should show; null is the resting face. */
  readonly expression: Expression | null;
  /** Seconds since the last frame, for blinking and easing between faces. */
  readonly delta: number;
}

export type FaceDriver = (input: FaceInput) => void;

let driver: FaceDriver | null = null;

/** Registers the one face driver; returns the call that removes it. */
export function setFaceDriver(next: FaceDriver): () => void {
  driver = next;
  return () => {
    if (driver === next) driver = null;
  };
}

export function driveFace(input: FaceInput): void {
  driver?.(input);
}
