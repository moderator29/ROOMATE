/**
 * The one thing that softens for the lens: a body right against it.
 *
 * The world is solid (23 December 2026). Nobody is taken out of the picture
 * for standing between the lens and the player: the follow camera stands
 * where it can see. A body the lens is nearly touching would be a wall of
 * fur, so within arm's reach it eases away, and that is all.
 *
 * 16 December: a director's camera is placed on purpose, so with no play
 * camera running (`registerPlayCamera`), or with a film's camera over it
 * (`registerDirectorCamera`), every body is drawn solid until the lens is
 * inside it, and keeping a lens out of a body is the framer's job.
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

/**
 * How solid a body is drawn, 1 whole to 0 gone, by how far his chest is from
 * the lens. `fadeable` is false for whoever is being looked at on purpose: a
 * film's actor, somebody going to bed.
 */
export function solidity(fadeable: boolean, playCamera: boolean, fromCameraM: number): number {
  if (!playCamera) return fromCameraM < NEAR_FADE.directorInsideM ? 0 : 1;
  if (!fadeable) return 1;
  const { softFromM, goneM } = NEAR_FADE;
  const t = Math.min(1, Math.max(0, (fromCameraM - goneM) / (softFromM - goneM)));
  return t * t * (3 - 2 * t);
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
