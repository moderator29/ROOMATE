/**
 * A character right in front of the lens, on the way to the player, is not
 * drawn; everybody else is drawn whole.
 *
 * The founder's photos of 14 December showed the raccoons nearest the
 * camera broken into heavy dots: every character within five metres of the
 * lens was alpha-hashed out, whether or not it hid anything. Now the test
 * is occlusion, not distance. From 22 December nobody is ever half there: a
 * body is whole, or, with its back across the bottom of the picture or the
 * lens inside it, gone.
 *
 * The flat's furniture has its own cutaway tube (`props/materials.ts`);
 * this is the same line, read for characters.
 *
 * 16 December: the founder's Film 2 stills showed a raccoon close to a film
 * camera gone half see-through, the one behind him showing through: two
 * bodies blended into a ghost. A fade is for the player's own camera, which
 * swings where it must and can end up behind somebody. A director's camera
 * is placed on purpose, so with no play camera running (`registerPlayCamera`),
 * or with a film's camera over it (`registerDirectorCamera`), every body is drawn solid, and keeping a lens out of a body is the framer's
 * job.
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
 * Whether a body is drawn: 1 or 0, never between. Under a play camera, a
 * body that may go does so while it is in the way (`occlusionFade`); the
 * player, a film's actor and a sleeper never do. Under any other camera a
 * body goes only while the lens is inside him (`NEAR_FADE.directorInsideM`
 * from his chest). `fromCameraM` is his chest's distance from the lens.
 */
export function solidity(
  fadeable: boolean,
  playCamera: boolean,
  fromCameraM: number,
  occlusion: () => number,
): number {
  if (!playCamera) return fromCameraM < NEAR_FADE.directorInsideM ? 0 : 1;
  return fadeable ? occlusion() : 1;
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

interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

/**
 * Whether a body with its chest at `chest` is drawn (1) or not (0), with the
 * camera at `camera` looking at the player's chest `player`. Null `player`
 * (no player in the scene) leaves everybody drawn unless the lens is in them.
 * `gone` is whether he is out of the picture now: he comes back a little
 * further out than he went.
 */
export function occlusionFade(
  camera: Point3,
  chest: Point3,
  player: Point3 | null,
  gone = false,
): number {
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
  const share = NEAR_FADE.clearShare + (gone ? NEAR_FADE.backShare : 0);
  const radius = NEAR_FADE.clearRadius + (gone ? NEAR_FADE.backRadius : 0);
  return t < share && off < radius ? 0 : 1;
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
