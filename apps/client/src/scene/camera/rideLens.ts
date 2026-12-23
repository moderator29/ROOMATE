/**
 * The one place a ride may take the lens from the rig.
 *
 * A ride that wants its own view (a car on a stiff arm) hands a function in.
 * Once a frame it is told where the rig's own lens is and what the player's
 * hand has done to the view, and gives back a lens or nothing. What it gives
 * is shown as it is: none of the rig's easing, its outdoor heights or the
 * size it keeps him at touch it. The blend in and out is the ride's too.
 *
 * Meanwhile the rig's own camera goes on, unseen, so what the ride blends
 * from and to is always where the rig would be. The rig does not turn by the
 * player's drag then: that turn is the ride's to use.
 */

import { Vector3, type PerspectiveCamera } from 'three';
import { CAMERA, CAMERA_ORBIT } from '@roomate/content';
import type { Orbit } from '../../input/orbitGesture.ts';

interface Spot {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

export interface RideShot {
  readonly position: Spot;
  /** A point it looks at. */
  readonly look: Spot;
  /** Vertical, in degrees. */
  readonly fov: number;
}

/** What the player's hand has done to the view, to read and not to write. */
export interface RideDrag {
  /** Degrees, as he left them: nothing eases them while a ride holds the lens. */
  readonly yaw: number;
  readonly tilt: number;
  /** A finger or the mouse is down on a drag, moving or not. */
  readonly fingerDown: boolean;
  /** Since the view was last turned by hand, or infinite if it never was. */
  readonly secondsSinceMoved: number;
}

export interface RideAsk {
  /** The rig's own lens this frame. */
  readonly mine: RideShot;
  readonly aspect: number;
  readonly drag: RideDrag;
  readonly seconds: number;
}

export type RideLens = (ask: RideAsk) => RideShot | null;

let ride: RideLens | null = null;

/** Hands a ride's lens in; what comes back takes it out again. The last one in has the slot. */
export function registerRideLens(lens: RideLens): () => void {
  ride = lens;
  return () => {
    if (ride === lens) ride = null;
  };
}

/** The rig's side of it: what has to be kept while the lens is somebody else's. */
export class RideStage {
  #held = false;
  /** Where the rig's own lens is while the ride's is shown. */
  readonly #mine = new Vector3();
  readonly #shownAt = new Vector3();
  readonly #shownLook = new Vector3();
  #shownFov = 0;
  /** What is left of the player's turn from before the ride took the lens, easing out of the rig's own. */
  #kept = { yaw: 0, tilt: 0 };
  /** What the lens was wider or narrower by when the ride let go, easing out. */
  #wider = 0;

  get held(): boolean {
    return this.#held;
  }

  /** Before the rig moves its lens: puts back the one it was moving. */
  begin(camera: PerspectiveCamera): void {
    if (this.#held) camera.position.copy(this.#mine);
  }

  /** The turn and tilt the rig adds to its own view this frame. */
  turn(orbit: Pick<Orbit, 'yaw' | 'tilt'>, seconds: number): { yaw: number; tilt: number } {
    const keep = Math.exp((-seconds * 1000) / CAMERA_ORBIT.returnMs);
    this.#kept = { yaw: this.#kept.yaw * keep, tilt: this.#kept.tilt * keep };
    if (this.#held) return this.#kept;
    return { yaw: orbit.yaw + this.#kept.yaw, tilt: orbit.tilt + this.#kept.tilt };
  }

  /** What the rig adds to its own field of view this frame. */
  widened(seconds: number): number {
    this.#wider = this.#held ? 0 : this.#wider * Math.exp((-seconds * 1000) / CAMERA.smoothingMs);
    if (Math.abs(this.#wider) < 0.01) this.#wider = 0;
    return this.#wider;
  }

  /**
   * After the rig has placed its own lens. `open` is false behind a loading
   * card and while the game is paused: nobody is asked, and a ride that had
   * the lens has it still, where it left it.
   */
  finish(
    camera: PerspectiveCamera,
    look: Vector3,
    orbit: Orbit,
    aspect: number,
    seconds: number,
    now: number,
    open: boolean,
  ): void {
    if (ride !== null && !open) {
      if (this.#held) {
        this.#mine.copy(camera.position);
        this.#show(camera);
      }
      return;
    }
    const shot =
      ride?.({
        mine: { position: camera.position.clone(), look: look.clone(), fov: camera.fov },
        aspect,
        drag: {
          yaw: orbit.yaw,
          tilt: orbit.tilt,
          fingerDown: orbit.held === true,
          secondsSinceMoved: orbit.movedAt === 0 ? Infinity : (now - orbit.movedAt) / 1000,
        },
        seconds,
      }) ?? null;
    if (shot !== null) {
      if (!this.#held) {
        this.#kept = { yaw: orbit.yaw + this.#kept.yaw, tilt: orbit.tilt + this.#kept.tilt };
      }
      this.#held = true;
      this.#mine.copy(camera.position);
      this.#shownAt.copy(shot.position);
      this.#shownLook.copy(shot.look);
      this.#shownFov = shot.fov;
      this.#show(camera);
      return;
    }
    if (!this.#held) return;
    /*
     * Let go. The rig takes over from the lens as it was left and eases home
     * on its own clocks; a ride that has already blended home leaves nothing
     * to ease. The player's turn was the ride's, and starts again from none.
     */
    this.#held = false;
    const ease = 1 - Math.exp((-seconds * 1000) / CAMERA.smoothingMs);
    this.#wider = (this.#shownFov - camera.fov) * (1 - ease);
    camera.position.lerpVectors(this.#shownAt, camera.position, ease);
    look.lerpVectors(this.#shownLook, look, ease);
    camera.fov += this.#wider;
    camera.updateProjectionMatrix();
    camera.lookAt(look);
    orbit.yaw = 0;
    orbit.tilt = 0;
  }

  #show(camera: PerspectiveCamera): void {
    camera.position.copy(this.#shownAt);
    if (camera.fov !== this.#shownFov) {
      camera.fov = this.#shownFov;
      camera.updateProjectionMatrix();
    }
    camera.lookAt(this.#shownLook);
  }
}
