/**
 * A raccoon who walks between the camera and the room is thinned out.
 *
 * The flat's own furniture is dissolved by the cutaway tube in
 * `props/materials.ts`, but a character carries his own material and is not
 * part of that pass — so a roommate crossing in front of the camera stood
 * over the bottom of the screen as a wall of fur, which is what the audit
 * of 9 December found in the flat and the meeting shots.
 *
 * The fade is alpha-hashed rather than blended: a stochastic screen of
 * holes, the same read as the dithered cutaway, and it needs no sorting —
 * which blending a skinned mesh in a scene full of them would.
 */

import { Mesh, MeshStandardMaterial, type Object3D } from 'three';
import { NEAR_FADE } from '@roomate/content';

/**
 * Gives one raccoon his own copy of every material under him, so he can fade
 * without taking the other raccoons wearing the same model with him.
 *
 * The clone keeps the per-pixel sort `tuneCharacterMaterials` installed, and
 * its program cache key with it, so this costs no extra shader compile.
 * Call it after that tuning, and dispose what comes back on unmount.
 */
export function ownMaterials(root: Object3D): readonly MeshStandardMaterial[] {
  const mine: MeshStandardMaterial[] = [];
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const material: unknown = child.material;
    if (!(material instanceof MeshStandardMaterial)) return;
    const copy = material.clone();
    copy.alphaHash = true;
    child.material = copy;
    mine.push(copy);
  });
  return mine;
}

/** How solid a raccoon this far from the camera should be, 0 to 1. */
export function nearFadeAt(metres: number): number {
  const { goneBy, solidBy } = NEAR_FADE;
  if (metres <= goneBy) return 0;
  if (metres >= solidBy) return 1;
  return (metres - goneBy) / (solidBy - goneBy);
}
