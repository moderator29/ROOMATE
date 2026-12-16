/**
 * Where a film 2 face close-up's lens stands, and which side of the face it
 * takes: the side whose whole frame is clear, not just the line to the eyes.
 *
 * A single ray from the eyes to the lens missed a raccoon standing at the
 * edge of the frame, so close-ups were shot through a neighbour's fur. Each
 * side is now tried with five rays from the lens across the frame (the face,
 * either side of it, above it and the chest), and anything hit on the way
 * counts unless it is the speaker's own head and body. The clearest side
 * wins; if every side is mostly blocked there is no close-up and the shot
 * stays on its wide.
 */

import {
  Mesh,
  Points,
  Raycaster,
  Sprite,
  Vector3,
  type Camera,
  type Material,
  type Object3D,
} from 'three';
import { LOOK_HEIGHT_M } from '../scene/motion.ts';

/** A face close-up's lens: metres from the eyes, the angle off the nose, the lens's field. */
export const CLOSE = { fromM: 1.75, toM: 1.45, angleDeg: 24, fov: 32, dropM: 0.06 } as const;

/** Angles tried, in turn, for a lens with nothing between it and the face. */
const CLOSE_TRIES = [1, 1.7, 0.4, -1, -1.7] as const;

/** Across the frame at the face, metres: right, up. The face, its sides, above it, the chest. */
const FRAME_RAYS: readonly (readonly [number, number])[] = [
  [0, 0],
  [0.34, 0],
  [-0.34, 0],
  [0, 0.26],
  [0, -0.3],
];

/** Hits this close to the speaker, across the ground, are the speaker. */
const OWN_BODY_M = 0.42;

/** Blocked rays a side may have and still be shot. */
const MOST_BLOCKED = 1;

export interface FaceSpot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
}

/** Where a close-up's lens stands round a face, for one side. */
export function closeLens(spot: FaceSpot, side: number, distance: number, out: Vector3): Vector3 {
  const angle = spot.facing + ((CLOSE.angleDeg * Math.PI) / 180) * side;
  return out.set(
    spot.x + Math.sin(angle) * distance,
    spot.y + LOOK_HEIGHT_M - CLOSE.dropM,
    spot.z + Math.cos(angle) * distance,
  );
}

/** How many of the frame's rays something other than the speaker blocks, from this lens. */
export function blockedRays(
  scene: Object3D,
  camera: Camera,
  spot: FaceSpot,
  lens: Vector3,
): number {
  const face = new Vector3(spot.x, spot.y + LOOK_HEIGHT_M - CLOSE.dropM, spot.z);
  const forward = face.clone().sub(lens).normalize();
  const right = new Vector3(0, 1, 0).cross(forward).normalize();
  const ray = new Raycaster();
  ray.camera = camera;
  let blocked = 0;
  for (const [across, up] of FRAME_RAYS) {
    const at = face
      .clone()
      .addScaledVector(right, across)
      .add(new Vector3(0, up, 0));
    /* Both ways: a lens standing inside a counter or a coat sees nothing on the way out. */
    if (hitBetween(ray, scene, lens, at, spot) || hitBetween(ray, scene, at, lens, spot)) {
      blocked += 1;
    }
  }
  return blocked;
}

/** Whether anything but the speaker lies on the line from `from` to `to`. */
function hitBetween(
  ray: Raycaster,
  scene: Object3D,
  from: Vector3,
  to: Vector3,
  spot: FaceSpot,
): boolean {
  const dir = to.clone().sub(from);
  ray.set(from, dir.clone().normalize());
  ray.near = 0;
  ray.far = dir.length();
  let hits: ReturnType<Raycaster['intersectObject']>;
  try {
    hits = ray.intersectObject(scene, true);
  } catch {
    /* Something on the stage that cannot be ray-tested: count it as in the way. */
    return true;
  }
  return hits.some(
    (h) =>
      drawn(h.object) &&
      !(h.object instanceof Sprite) &&
      !(h.object instanceof Points) &&
      Math.hypot(h.point.x - spot.x, h.point.z - spot.z) > OWN_BODY_M,
  );
}

/**
 * The side of the face to shoot from, starting with the one the cut asked
 * for: the first try with at most one ray blocked, else the clearest, else
 * `null` when every side is blocked and the close-up should not be shot.
 */
export function clearSide(
  scene: Object3D,
  camera: Camera,
  spot: FaceSpot,
  side: number,
): number | null {
  const lens = new Vector3();
  let best: { side: number; blocked: number } | null = null;
  for (const k of CLOSE_TRIES) {
    const s = side * k;
    /* The lens is tried from the far end of its push in, where it starts. */
    const blocked = blockedRays(scene, camera, spot, closeLens(spot, s, CLOSE.fromM, lens));
    if (blocked === 0) return s;
    if (best === null || blocked < best.blocked) best = { side: s, blocked };
  }
  return best !== null && best.blocked <= MOST_BLOCKED ? best.side : null;
}

/** Whether an object is really on screen: it and every parent shown, its material drawn. */
function drawn(object: Object3D): boolean {
  for (let o: Object3D | null = object; o !== null; o = o.parent) {
    if (!o.visible) return false;
  }
  if (!(object instanceof Mesh)) return true;
  const materials: readonly Material[] = Array.isArray(object.material)
    ? object.material
    : [object.material];
  return materials.some((m) => m.visible && !(m.transparent && m.opacity < 0.05));
}
