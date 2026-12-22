/**
 * Finishes shaders one at a time, before the frame that draws with them.
 *
 * A shader the driver says is built still has work left the first time it is
 * asked anything: where its inputs are. A raccoon coming in brings a dozen
 * new ones, and the frame that first drew him asked them all: more than half
 * a second in one draw on a slow machine. Asked here, a few milliseconds a
 * frame while he is still hidden, his first draw finds the answers kept.
 */

import type { WebGLProgram, WebGLRenderer } from 'three';
import { isBuilt } from './isBuilt.ts';

const BUDGET_MS = 4;

const started = new WeakSet<WebGLProgram>();

/**
 * Starts what the driver has built and nothing has used, until this frame's
 * share is spent. True once none is left. One still being built is somebody
 * else's, and asking it would wait for it: it is passed over.
 */
export function startSome(gl: WebGLRenderer, now: number): boolean {
  for (const program of gl.info.programs ?? []) {
    if (started.has(program) || !isBuilt(program)) continue;
    started.add(program);
    program.getUniforms();
    if (performance.now() - now > BUDGET_MS) return false;
  }
  return true;
}
