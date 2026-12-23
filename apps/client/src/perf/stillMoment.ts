/**
 * Behind `?debug=1` only: one moment of the game, held, for pictures that are
 * compared with each other.
 *
 * Two stills of the same place taken one after the other differ in the hour,
 * in where the flatmates have walked to and in the breath he is on, so the
 * eye compares those and not the framing. Held, the flat's sim stands still
 * and the scene's clock gives every animation a frame of no length, while
 * the camera and the fades it drives go on. Nothing a player can reach.
 */

import type { RootState } from '@react-three/fiber';
import type { Clock } from 'three';
import { debugEnabled } from './stats.ts';

/** The step the camera takes on a held frame, in seconds: long, so it is at rest in a few frames on a slow machine. */
const HELD_STEP = 0.25;

let held = false;

export function momentHeld(): boolean {
  return held;
}

/** The step the camera should take this frame: its own while the moment is held. */
export function cameraStep(delta: number): number {
  return held ? HELD_STEP : delta;
}

/**
 * Let `window.__roomateHold(true)` hold the moment, on this scene's clock.
 * Returns how to undo it. Does nothing without `?debug=1`.
 */
export function holdable(clock: Clock): () => void {
  if (!debugEnabled()) return () => undefined;
  const step = clock.getDelta.bind(clock);
  clock.getDelta = () => {
    const elapsed = clock.elapsedTime;
    const delta = step();
    if (!held) return delta;
    clock.elapsedTime = elapsed;
    return 0;
  };
  const hold = (on: boolean): void => {
    held = on;
  };
  const host = window as unknown as { __roomateHold?: typeof hold };
  host.__roomateHold = hold;
  return () => {
    clock.getDelta = step;
    held = false;
    if (host.__roomateHold === hold) delete host.__roomateHold;
  };
}

/**
 * Lets `window.__roomateStep(frames, seconds)` run the scene that many frames
 * of that length and draw only the last: a walk filmed on a machine with no
 * graphics card then moves as it would at sixty a second. Returns the undo.
 */
export function steppable(get: () => RootState): () => void {
  if (!debugEnabled()) return () => undefined;
  let now = 0;
  const step = (frames: number, seconds: number): void => {
    const { gl, setFrameloop, clock } = get();
    if (now === 0) {
      now = clock.elapsedTime;
      setFrameloop('never');
    }
    const draw = gl.render.bind(gl);
    for (let i = 1; i <= frames; i += 1) {
      now += seconds;
      if (i < frames) gl.render = () => undefined;
      else gl.render = draw;
      get().advance(now, true);
    }
  };
  const host = window as unknown as { __roomateStep?: typeof step };
  host.__roomateStep = step;
  return () => {
    if (host.__roomateStep === step) delete host.__roomateStep;
  };
}
