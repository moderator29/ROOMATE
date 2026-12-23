/**
 * Keeps the shaders of the places he has been to.
 *
 * three.js throws a shader away with the last material that wears it, so
 * leaving a place threw away every shader it had and coming back built them
 * all again: the longest part of a wait on a phone. A shader is small and
 * there is a limited number of them, so the canvas holds on to each one it
 * has built, up to `MOST`.
 */

import type { WebGLProgram, WebGLRenderer } from 'three';

/** The most one canvas holds on to. Past it, new ones come and go as three.js has it. */
const MOST = 320;

interface Kept {
  readonly held: WeakSet<WebGLProgram>;
  count: number;
  /** How many the renderer had when last looked at: nothing new, nothing to do. */
  seen: number;
}

const kept = new WeakMap<WebGLRenderer, Kept>();

/** Holds on to whatever this renderer has built since last asked. Cheap enough for every frame. */
export function keepShaders(gl: WebGLRenderer): void {
  const programs = gl.info.programs ?? [];
  const mine = kept.get(gl) ?? { held: new WeakSet<WebGLProgram>(), count: 0, seen: 0 };
  kept.set(gl, mine);
  if (programs.length === mine.seen) return;
  mine.seen = programs.length;
  for (const program of programs) {
    if (mine.count >= MOST) return;
    if (mine.held.has(program)) continue;
    mine.held.add(program);
    mine.count += 1;
    /* One more wearer than there are, so three.js never counts down to none. */
    program.usedTimes += 1;
  }
}
