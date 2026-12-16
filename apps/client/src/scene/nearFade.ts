/**
 * A character standing between the camera and the player is faded, and
 * nobody else is.
 *
 * The founder's photos of 14 December showed the raccoons nearest the
 * camera broken into heavy dots: every character within five metres of the
 * lens was alpha-hashed out, whether or not it hid anything. Now the test
 * is occlusion, not distance: a body fades while its chest is near the line
 * from the camera to the player, and the fade is a plain blend to a ghost,
 * so it reads as a deliberate see-through rather than broken rendering. A
 * body with the lens inside it is not drawn at all.
 *
 * The flat's furniture has its own cutaway tube (`props/materials.ts`);
 * this is the same line, read for characters.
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
    /* His alone: `bedClip.ts` may change it in place without touching anybody else. */
    copy.userData['ownedByRig'] = true;
    child.material = copy;
    mine.push(copy);
  });
  return mine;
}

interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * How solid a body with its chest at `chest` should be, 0 to 1, with the
 * camera at `camera` looking at the player's chest `player`. Null `player`
 * (no player in the scene) leaves everybody solid unless the lens is in them.
 */
export function occlusionFade(camera: Point3, chest: Point3, player: Point3 | null): number {
  const toChest = Math.hypot(chest.x - camera.x, chest.y - camera.y, chest.z - camera.z);
  if (toChest < NEAR_FADE.insideM) return 0;
  if (player === null) return 1;
  const lx = player.x - camera.x;
  const ly = player.y - camera.y;
  const lz = player.z - camera.z;
  const length2 = lx * lx + ly * ly + lz * lz;
  if (length2 < 1e-6) return 1;
  const besideX = chest.x - player.x;
  const besideY = chest.y - player.y;
  const besideZ = chest.z - player.z;
  if (Math.hypot(besideX, besideY, besideZ) < NEAR_FADE.besidePlayerM) return 1;
  const t =
    ((chest.x - camera.x) * lx + (chest.y - camera.y) * ly + (chest.z - camera.z) * lz) / length2;
  /* Behind the camera, or past the player: not in the way. */
  if (t <= 0 || t >= 1) return 1;
  const off = Math.hypot(
    camera.x + lx * t - chest.x,
    camera.y + ly * t - chest.y,
    camera.z + lz * t - chest.z,
  );
  return off < NEAR_FADE.occludeRadius ? NEAR_FADE.occludedOpacity : 1;
}

/**
 * How solid a body should be for the thumbs: faded when it is near the
 * camera and drawn in a bottom corner of the screen, where the stick and
 * the action keys are. `ndc` is its chest on screen, -1 to 1 with y up.
 */
export function cornerFade(
  ndc: { readonly x: number; readonly y: number },
  distanceM: number,
  thumbsOnGlass = true,
): number {
  /* With the buttons put away there is no thumb in the corner to keep clear. */
  if (!thumbsOnGlass || distanceM > NEAR_FADE.cornerNearM) return 1;
  const inCorner = Math.abs(ndc.x) > NEAR_FADE.cornerX && ndc.y < NEAR_FADE.cornerY;
  return inCorner ? NEAR_FADE.cornerOpacity : 1;
}

/** Puts an opacity on a body's materials, blending only while it is see-through. */
export function applyFade(materials: readonly MeshStandardMaterial[], opacity: number): void {
  const blended = opacity < 0.995;
  for (const material of materials) {
    material.opacity = opacity;
    material.transparent = blended;
    /* Kept on while see-through, so the nearest surface wins and no inside
       face of the body shows through as a darker patch. */
    material.depthWrite = true;
  }
}
