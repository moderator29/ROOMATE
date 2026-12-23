/**
 * What the people round a game share: standing somewhere, easing towards a
 * thing, and a short list of things to do about what just happened.
 */

import type { CharacterClip, Expression } from '@roomate/content';
import { Vector3 } from 'three';
import type { Motion } from '../../scene/CharacterRig.tsx';

/** Part of the way from one number to another, the same at any frame rate. */
export function ease(from: number, to: number, rate: number, delta: number): number {
  return from + (to - from) * (1 - Math.exp(-rate * delta));
}

/** A raccoon stood on a spot, facing a way (radians, 0 is towards the camera). */
export function standing(x: number, z: number, facing: number): Motion {
  return { x, z, facing, speed: 0, action: null };
}

/**
 * Two points for his paws, left then right, to put on `motion.grip`. Move
 * them every frame, in the world's metres; a raccoon's arm is about 0.4 m.
 */
export function pawTargets(): [Vector3, Vector3] {
  return [new Vector3(), new Vector3()];
}

export type Reaction = 'laugh' | 'wince' | 'duck' | 'point';

interface Act {
  readonly clip: CharacterClip | null;
  readonly face: Expression;
  readonly seconds: number;
}

const REACTIONS: Readonly<Record<Reaction, Act>> = {
  laugh: { clip: 'laugh', face: 'laughing', seconds: 1.8 },
  wince: { clip: 'facepalm', face: 'frustrated', seconds: 2 },
  duck: { clip: 'crouch-hide', face: 'gasp', seconds: 1.4 },
  point: { clip: 'argue-point', face: 'cheeky', seconds: 1.6 },
};

/**
 * Do one of them on a raccoon, by how long ago it began. True while it
 * lasts; after that his clip and his face are his own again.
 */
export function react(motion: Motion, reaction: Reaction, since: number): boolean {
  const act = REACTIONS[reaction];
  const on = since < act.seconds;
  if (on) {
    motion.clip = act.clip;
    motion.expression = act.face;
  }
  return on;
}
