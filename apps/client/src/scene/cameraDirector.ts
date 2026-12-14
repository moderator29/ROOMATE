/**
 * The camera director: how another lane asks the rig for a shot without
 * editing the rig.
 *
 * Story scenes (Lane 8) want a low frame behind the player, a cut to a
 * doorstep, a held look at somebody. They write a `DirectedShot` here with
 * `directShot`, and `CameraRig` reads it every frame (`getState`, never a
 * re-render) and frames that instead of its own resting view. `releaseShot`
 * hands the camera back, and the rig eases home from wherever the shot left
 * it. Anything left out of a shot keeps the rig's own value, so the walls,
 * the street's buildings and the readability ceiling still have the last
 * word: no directed shot can put the lens inside a facade.
 */

import { create } from 'zustand';

/** A point in world metres. */
export interface ShotPoint {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface DirectedShot {
  /**
   * The compass bearing of the camera from what it looks at, in degrees,
   * 0 towards +Z, turning like a raccoon's facing. `null` keeps the rig's
   * own bearing, which out of doors is behind the player.
   */
  readonly yaw: number | null;
  /** How far back the camera sits, in metres. The rig's own when left out. */
  readonly distance?: number;
  /** Degrees below the horizon. The rig's own when left out. */
  readonly pitch?: number;
  /** Vertical field of view, in degrees. The rig's own when left out. */
  readonly fov?: number;
  /** What to look at. The player when left out. */
  readonly at?: ShotPoint;
  /**
   * True to jump straight there on the next frame (a cut, as to a doorstep);
   * false to ease there on the rig's own clocks.
   */
  readonly cut: boolean;
}

interface CameraDirectorState {
  /** The shot asked for, or `null` for the rig's own camera. */
  readonly shot: DirectedShot | null;
  /** Goes up by one per request, so the rig can tell a new cut from an old one. */
  readonly serial: number;
}

export const useCameraDirector = create<CameraDirectorState>(() => ({
  shot: null,
  serial: 0,
}));

/** Ask for a shot. It holds until the next `directShot` or `releaseShot`. */
export function directShot(shot: DirectedShot): void {
  useCameraDirector.setState((state) => ({ shot, serial: state.serial + 1 }));
}

/** Hand the camera back to the rig, which eases home. */
export function releaseShot(): void {
  useCameraDirector.setState((state) => ({ shot: null, serial: state.serial + 1 }));
}
