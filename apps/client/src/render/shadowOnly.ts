/**
 * Meshes that only the sun sees: a light figure that throws a shadow in place
 * of the full one, which the camera still draws.
 *
 * A street's shadow map has a texel of about five centimetres, so a raccoon
 * of eleven thousand triangles and one of two and a half throw the same
 * shadow. Only a scene whose sun says so takes them: a street's does
 * (`SunShadow.tsx`), and so does any place that asks for `PeopleShadows`.
 * No other light in the scene sees them.
 */

import {
  Frustum,
  Matrix4,
  Sphere,
  type Camera,
  type DirectionalLight,
  type Scene,
  type Vector3,
} from 'three';

/** Nothing else in the game uses it; 27 and 28 are the still shadows' (`StillShadows.ts`). */
export const SHADOW_ONLY_LAYER = 29;

interface Taking {
  readonly sun: DirectionalLight;
  /** Further from the lens than this nobody throws one, metres. */
  readonly within: number;
}
const suns = new WeakMap<Scene, Taking>();

/** Somebody, and the longest shadow a low sun gives him: outside the picture by this much nothing of either is in it. */
const ROUND_HIM_M = 4.5;
const him = new Sphere(undefined, ROUND_HIM_M);
const box = new Frustum();
const sees = new Matrix4();

/** Lets this scene's sun see them. Returns the undoing of it. */
export function takeShadowOnly(
  scene: Scene,
  sun: DirectionalLight,
  within = Number.POSITIVE_INFINITY,
): () => void {
  const { layers } = sun.shadow.camera;
  /* Three looks through the shadow camera's layers once it has any but the first. */
  layers.enable(0);
  layers.enable(SHADOW_ONLY_LAYER);
  suns.set(scene, { sun, within });
  return () => {
    layers.disable(SHADOW_ONLY_LAYER);
    if (suns.get(scene)?.sun === sun) suns.delete(scene);
  };
}

export function takesShadowOnly(scene: Scene): boolean {
  return suns.has(scene);
}

const reaches = (camera: Camera): boolean =>
  box
    .setFromProjectionMatrix(
      sees.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse),
    )
    .intersectsSphere(him);

/**
 * Whether the shadow of somebody standing here could be seen: near enough,
 * within what the sun shades, and in the picture or about to come into it.
 */
export function shadowSeen(scene: Scene, camera: Camera, at: Vector3): boolean {
  const taking = suns.get(scene);
  if (taking === undefined) return true;
  him.center.copy(at);
  return (
    camera.position.distanceTo(at) < taking.within &&
    reaches(taking.sun.shadow.camera) &&
    reaches(camera)
  );
}
