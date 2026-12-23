/**
 * Meshes that only the sun sees: a light figure that throws a shadow in place
 * of the full one, which the camera still draws.
 *
 * A street's shadow map has a texel of about five centimetres, so a raccoon
 * of eleven thousand triangles and one of two and a half throw the same
 * shadow. Only a scene whose sun says so takes them (`SunShadow.tsx`): a
 * room's map is finer and its other lights would not see them.
 */

import type { DirectionalLight, Scene } from 'three';

/** Nothing else in the game uses it; 27 and 28 are the still shadows' (`StillShadows.ts`). */
export const SHADOW_ONLY_LAYER = 29;

const suns = new WeakMap<Scene, { readonly sun: DirectionalLight; readonly withinM: number }>();

/**
 * Lets this scene's sun see them. Returns the undoing of it. Further than
 * `withinM` from the camera nobody throws one: the scene shades their feet.
 */
export function takeShadowOnly(
  scene: Scene,
  sun: DirectionalLight,
  withinM = Number.POSITIVE_INFINITY,
): () => void {
  const { layers } = sun.shadow.camera;
  /* Three looks through the shadow camera's layers once it has any but the first. */
  layers.enable(0);
  layers.enable(SHADOW_ONLY_LAYER);
  suns.set(scene, { sun, withinM });
  return () => {
    layers.disable(SHADOW_ONLY_LAYER);
    if (suns.get(scene)?.sun === sun) suns.delete(scene);
  };
}

export function takesShadowOnly(scene: Scene): boolean {
  return suns.has(scene);
}

/** How far from the camera this scene's raccoons throw shadows of their own. */
export function ownShadowWithin(scene: Scene): number {
  return suns.get(scene)?.withinM ?? Number.POSITIVE_INFINITY;
}
