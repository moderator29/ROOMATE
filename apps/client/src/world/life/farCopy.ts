/**
 * When somebody may be drawn as the far copy, the baked figure of a thousand
 * triangles or fewer. Close to the lens it reads as broken glass, so it is
 * never drawn there. The full models are given out and fetched well before
 * that line (`nearTier.ts`); whoever still has none is left out until he has
 * one, or is further off, and nothing of his is drawn without him.
 *
 * Distances are from the lens to the person himself, in the metres of the
 * place he is in: a place may be moved to sit on its plan, and the
 * Galleria's shoppers at two metres once measured forty.
 */

import type { Camera, Object3D, Vector3 } from 'three';
import { CROWD_LOD } from '@roomate/content';

/** Where the lens is, in `space`'s own metres; with the rule off, in the world's, as it was. */
export function lensIn(camera: Camera, space: Object3D, out: Vector3): Vector3 {
  if (!on) return out.copy(camera.position);
  return space.worldToLocal(out.setFromMatrixPosition(camera.matrixWorld));
}

const { on, neverM, leaveM, backM, fadeS } = CROWD_LOD.farFromLens;

/**
 * How solid the far copy is, 0 to 1, eased from last frame's `was`. It goes
 * as he comes inside `leaveM`, comes back past `backM`, and is nothing at all
 * inside `neverM` whatever it was. `was` undefined is his first frame: he
 * comes up from nothing, so a crowd that is late is never there all at once.
 */
export function farSolid(was: number | undefined, fromLensM: number, delta: number): number {
  if (!on) return 1;
  if (fromLensM < neverM) return 0;
  const from = was ?? 0;
  const between = was === undefined || was >= 0.5 ? 1 : 0;
  const wanted = fromLensM < leaveM ? 0 : fromLensM > backM ? 1 : between;
  const step = delta / fadeS;
  return from < wanted ? Math.min(wanted, from + step) : Math.max(wanted, from - step);
}

/** Everybody on screen who is not being drawn, by id, for whatever else is drawn with them. */
const leftOut = new Set<string>();

/** Whether this person is not drawn now: what he carries must not be either. */
export function isLeftOut(id: string): boolean {
  return leftOut.has(id);
}

export function leaveOut(id: string, out: boolean): void {
  if (out) leftOut.add(id);
  else leftOut.delete(id);
}
