/**
 * How much of the frame is the room: the proof `roomFrame.ts` is asked for.
 *
 * A grid of rays from the lens, one per cell of the screen. A ray that goes
 * into the room's box (its floor up to the ceiling) is looking at the room:
 * its floor, its far walls, or in over a near wall cut to a lip. A ray that
 * misses the box is looking past the room: the facade, the storeys below,
 * the street. The share of rays that go in is the share of the frame that is
 * the room. Read in debug only.
 */

import { Box3, type Camera, Raycaster, Vector2, Vector3 } from 'three';
import type { RoomBounds } from './roomFrame.ts';

/** Rays across and down the frame. */
const ACROSS = 16;
const DOWN = 9;

const ray = new Raycaster();
const ndc = new Vector2();
const box = new Box3();
const hit = new Vector3();

export function roomShare(
  camera: Camera,
  room: RoomBounds,
  floorY: number,
  ceilingY: number,
): number {
  camera.updateMatrixWorld();
  box.min.set(room.minX, floorY, room.minZ);
  box.max.set(room.maxX, ceilingY, room.maxZ);
  let inside = 0;
  for (let j = 0; j < DOWN; j++) {
    for (let i = 0; i < ACROSS; i++) {
      ndc.set(((i + 0.5) / ACROSS) * 2 - 1, ((j + 0.5) / DOWN) * 2 - 1);
      ray.setFromCamera(ndc, camera);
      if (ray.ray.intersectBox(box, hit) !== null) inside++;
    }
  }
  return inside / (ACROSS * DOWN);
}
