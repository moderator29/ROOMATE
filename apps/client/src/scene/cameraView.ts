/**
 * The seam between the camera and the world beyond the flat.
 *
 * Two directions, one file, no dependencies either way:
 *
 *   Camera → world. `cameraView` is a plain mutable record the rig writes
 *   every frame: which stop the player is at, where they are on the ladder
 *   between stops, how far back the camera sits and the point it is watching.
 *   Streaming and level of detail read it the same way the renderer reads a
 *   uniform — no React, no store, no re-render.
 *
 *   World → camera. `registerWorldFrame` hands the rig a source that says
 *   how far up the ladder there is anything to see. Until something
 *   registers one, the ladder stops at the flat, which is what keeps a pinch
 *   from ending in an empty sky before the city exists.
 *
 * `docs/CAMERA_WORLD_CONTRACT.md` is the written version of this, agreed
 * with the lane building the world graph.
 */

import { useEffect, useState } from 'react';
import { CAMERA, CAMERA_LADDER, ladderIndexOf, type CameraLevel } from '@roomate/content';

/** What the camera is doing right now, for anything streaming the world. */
export interface CameraView {
  /** The stop the player would name: the nearest one on the ladder. */
  level: CameraLevel;
  /** Where the camera is between stops. 0 is the character, 1 the whole flat. */
  position: number;
  /** How far back the camera sits, in metres. */
  distance: number;
  /** The point on the floor it is watching, in world metres. */
  x: number;
  z: number;
  /**
   * The compass bearing the camera sits on, in degrees, as drawn this frame.
   * Indoors this is always `CAMERA.yaw`; out of doors the rig turns to an
   * open quarter, and the stick has to turn with it.
   */
  yaw: number;
}

export const cameraView: CameraView = {
  level: 'character',
  position: 0,
  distance: 0,
  x: 0,
  z: 0,
  yaw: CAMERA.yaw,
};

/**
 * Which way the player's raccoon is facing, in radians, with 0 towards +Z —
 * the same angle the rig writes to `rotation.y`.
 *
 * Written every frame by whatever is moving him, read by the camera when
 * the chosen view follows him. A plain mutable record for the same reason
 * as `cameraView` above: it changes sixty times a second and must not
 * re-render anything.
 */
export const playerFacing = { radians: 0 };

/**
 * Opens a place on him: where he stands and which way he faces, told to the
 * camera together, before a frame of it is drawn. His raccoon writes both
 * every frame once he is there, but he may mount after the camera or still
 * be loading, and an arrival read before his first frame was the last
 * place's, or nought (Number 14, 22 December). Nothing that opens a view may
 * wait for him.
 */
export function openViewAt(
  start: { readonly x: number; readonly z: number; readonly facing: number },
  focus: [number, number, number],
): void {
  focus[0] = start.x;
  focus[2] = start.z;
  playerFacing.radians = start.facing;
}

/**
 * Where the player's raccoon is drawn, in world metres: on the cushion when
 * he sits, on the mattress when he lies, where he walks otherwise. The mover
 * keeps where he stood before an action; the camera has to watch the body,
 * or it frames the floor he left while he lies a step away, close under the
 * lens. `stamp` goes up on every write, so the rig can tell a live body from
 * one left over by a scene that has gone. `speed` is the mover's, in metres
 * a second: whether he is walking, which how far the drawn body moved this
 * frame does not say (putting him down somewhere moves him too).
 */
export const playerBody = { x: 0, y: 0, z: 0, speed: 0, stamp: 0 };

/**
 * How high his head joint is drawn, in world metres, seated and lying too:
 * what his eyes look from (`camera/eyeLens.ts`). Written after every pose.
 */
export const playerHead = { y: 0 };

/** Where the room's lens stands, in world metres, written by the rig every frame. `live` once it has. */
export const lensStands = { x: 0, y: 0, z: 0, live: false };

/** What the world can show the camera. Implemented by the world lane. */
export interface WorldFrame {
  /**
   * The highest stop there is anything to see from. The rig will not let the
   * player climb past it, so a world that has only built the flat says
   * `'building'` — the whole flat in frame — and a pinch stops there.
   */
  readonly topLevel: CameraLevel;
}

let world: WorldFrame | null = null;
const listeners = new Set<(level: CameraLevel) => void>();

/**
 * Hand the camera a world, or `null` to take it away again. Safe to call at
 * any time: the rig picks the new ceiling up on its next frame.
 */
export function registerWorldFrame(frame: WorldFrame | null): void {
  world = frame;
  notify(cameraView.level);
}

/** The highest ladder index the player may climb to right now. */
export function topReachableIndex(): number {
  // With no world registered, the flat itself is the ceiling: the whole
  // place in frame, which is as far out as there is anything to see.
  if (world === null) return ladderIndexOf('building');
  return Math.min(ladderIndexOf(world.topLevel), CAMERA_LADDER.length - 1);
}

/** Tell the rest of the app the camera has arrived at a different stop. */
export function setCameraLevel(level: CameraLevel): void {
  if (cameraView.level === level) return;
  cameraView.level = level;
  notify(level);
}

function notify(level: CameraLevel): void {
  for (const listener of listeners) listener(level);
}

/** Watch for the camera changing stop. Returns the unsubscribe. */
export function subscribeCameraLevel(listener: (level: CameraLevel) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** The current stop, for a component that has to re-render when it changes. */
export function useCameraLevel(): CameraLevel {
  const [level, setLevel] = useState<CameraLevel>(cameraView.level);
  useEffect(() => subscribeCameraLevel(setLevel), []);
  return level;
}
