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
  Vector3,
  type Camera,
  type DirectionalLight,
  type Scene,
} from 'three';

/** Nothing else in the game uses it; 27 and 28 are the still shadows' (`StillShadows.ts`). */
export const SHADOW_ONLY_LAYER = 29;

interface Taking {
  readonly sun: DirectionalLight;
  /** Further from the lens than this nobody throws one, metres. */
  readonly within: number;
}
const suns = new WeakMap<Scene, Taking>();

/** As tall as anybody is with his hat on, metres, and the room round him his arms and what he carries take. */
const TALL_M = 1.7;
const ARMS_M = 1;
/** A sun lower than this throws no shadow worth the map: its length stops growing. */
const LOWEST_SLOPE = 0.06;
/**
 * The lens is asked where it was a frame ago. A quick turn has moved the
 * picture since, by this share of how far off he stands.
 */
const TURNING = 0.2;
const him = new Sphere();
const toSun = new Vector3();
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

/** The ball that holds him and all of his shadow, which a low sun throws many times his height. */
function roundHimAndHisShadow({ position, target }: DirectionalLight, at: Vector3): void {
  toSun.copy(position).sub(target.position);
  const across = Math.hypot(toSun.x, toSun.z);
  const long = across === 0 ? 0 : TALL_M / Math.max(LOWEST_SLOPE, toSun.y / across);
  const half = long / 2 / Math.max(across, 1e-6);
  him.center.set(at.x - toSun.x * half, at.y + TALL_M / 2, at.z - toSun.z * half);
  him.radius = Math.hypot(long / 2, TALL_M / 2) + ARMS_M;
}

/**
 * Whether the shadow of somebody standing here could be seen: near enough,
 * within what the sun shades, and in the picture or about to come into it.
 */
export function shadowSeen(scene: Scene, camera: Camera, at: Vector3): boolean {
  const taking = suns.get(scene);
  if (taking === undefined) return true;
  const away = camera.position.distanceTo(at);
  roundHimAndHisShadow(taking.sun, at);
  him.radius += away * TURNING;
  return away < taking.within && reaches(taking.sun.shadow.camera) && reaches(camera);
}
