/**
 * What a scene does to every material in it before its shader is built.
 *
 * The winter lays snow on whatever stands in the street. Done after a shader
 * was built, that shader is thrown away and a second one built, and a bench
 * turns white in front of the player (22 December). So whoever builds
 * shaders asks for the last touches first.
 */

import type { Object3D } from 'three';

type Touch = (root: Object3D) => void;

const touches = new Map<Object3D, Set<Touch>>();

/** `touch` is given everything of this scene before it is built. Returns what ends that. */
export function touchUp(scene: Object3D, touch: Touch): () => void {
  const own = touches.get(scene) ?? new Set();
  touches.set(scene, own.add(touch));
  return () => {
    own.delete(touch);
    if (own.size === 0) touches.delete(scene);
  };
}

/** `root`, somewhere in this scene, is about to have its shaders built. */
export function lastTouches(scene: Object3D, root: Object3D): void {
  for (const touch of touches.get(scene) ?? []) touch(root);
}
