/**
 * Whether a body is drawn: always whole, unless the lens is inside it.
 *
 * The world is solid (23 December 2026). Nobody is faded or taken out of the
 * picture for standing between the lens and the player: the follow camera
 * goes round them (`camera/followLens.ts`).
 *
 * 16 December: a director's camera is placed on purpose, so with no play
 * camera running (`registerPlayCamera`), or with a film's camera over it
 * (`registerDirectorCamera`), the distance is smaller still, and keeping a
 * lens out of a body is the framer's job.
 */

import { Mesh, MeshStandardMaterial, type Material, type Object3D } from 'three';
import { NEAR_FADE } from '@roomate/content';

/** Live play cameras (the game's third-person `CameraRig`) and directors' cameras (a film's shot). */
const cameras = { play: 0, director: 0 };

function register(kind: keyof typeof cameras): () => void {
  cameras[kind] += 1;
  let done = false;
  return () => {
    if (done) return;
    done = true;
    cameras[kind] -= 1;
  };
}

/** A play camera is driving the view from now until the returned call. */
export function registerPlayCamera(): () => void {
  return register('play');
}

/**
 * A director's camera has taken the view from now until the returned call:
 * a film shot inside a world whose play camera is still mounted (Film 2).
 */
export function registerDirectorCamera(): () => void {
  return register('director');
}

/** Whether the player's own camera is driving the view, which is the only time a body may fade. */
export function playCameraLive(): boolean {
  return cameras.play > 0 && cameras.director === 0;
}

/** 1 for a body that is drawn and 0 for one the lens is inside, by how far his chest is from it. */
export function solidity(playCamera: boolean, fromCameraM: number): 0 | 1 {
  const { insideM, directorInsideM } = NEAR_FADE;
  return fromCameraM < (playCamera ? insideM : directorInsideM) ? 0 : 1;
}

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
    /* His alone: `bedClip.ts` may change it in place without touching anybody else. */
    copy.userData['ownedByRig'] = true;
    child.material = copy;
    mine.push(copy);
  });
  return mine;
}

/** Puts an opacity on a body's materials, blending only while it is see-through. */
export function applyFade(materials: readonly Material[], opacity: number): void {
  const blended = opacity < 0.995;
  for (const material of materials) {
    material.opacity = opacity;
    material.transparent = blended;
    /* Kept on while see-through, so the nearest surface wins and no inside
       face of the body shows through as a darker patch. */
    material.depthWrite = true;
  }
}
