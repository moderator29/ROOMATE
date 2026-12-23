/**
 * Runs a game's rules at their own sixty ticks a second inside its canvas.
 * A slow phone gets a slower game, never a skipped one.
 */

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { advanceRun } from '@roomate/sim';
import type { GameHandle } from './handle.ts';
import type { GameSpec } from './spec.ts';

/** The most a slow frame may owe, seconds. */
const MOST_BEHIND = 0.1;

/**
 * How fast the rules run against the wall clock: one in play. The browser
 * specs (`?gamepace=4`) run them faster, because software rendering draws a
 * few frames a second. Never in a build.
 */
const PACE = ((): number => {
  if (!import.meta.env.DEV || typeof window === 'undefined') return 1;
  const pace = Number(new URLSearchParams(window.location.search).get('gamepace'));
  return pace > 0 && pace <= 10 ? pace : 1;
})();

const at = new Vector3();

export interface GameLoopProps<State, Event> {
  readonly game: GameSpec<State, Event>;
  readonly handle: GameHandle<State, Event>;
  /** Something happened, and where on the glass, in pixels. */
  readonly onEvent: (event: Event, x: number, y: number) => void;
  /** Once a frame while it runs. */
  readonly onFrame: (state: State) => void;
  readonly onEnd: (state: State) => void;
}

/** Put this first in the canvas, so the scene draws the tick it is on. */
export function GameLoop<State, Event>({
  game,
  handle,
  onEvent,
  onFrame,
  onEnd,
}: GameLoopProps<State, Event>): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);
  useEffect(() => {
    handle.onGlass = (spot) => {
      at.set(spot.x, spot.y, spot.z ?? 0).project(camera);
      return { x: ((at.x + 1) / 2) * size.width, y: ((1 - at.y) / 2) * size.height };
    };
    return () => {
      handle.onGlass = null;
    };
  }, [handle, camera, size]);
  useFrame((_, delta) => {
    const { run, hand, keys } = handle;
    if (!handle.playing || run.rules.done(run.state)) return;
    advanceRun(run, hand, Math.min(delta, MOST_BEHIND) * PACE, {
      before: (state) => {
        if (game.keys === undefined || (keys.x === 0 && keys.y === 0)) return;
        const to = game.keys(state, keys);
        hand.x = Math.max(-1, Math.min(1, to.x));
        hand.y = Math.max(-1, Math.min(1, to.y));
      },
      after: (event) => {
        const spot = handle.hear?.(event, run.state) ?? { x: 0, y: 0 };
        const { x, y } = handle.onGlass?.(spot) ?? { x: 0, y: 0 };
        onEvent(event, x, y);
      },
    });
    onFrame(run.state);
    if (run.rules.done(run.state)) {
      handle.playing = false;
      onEnd(run.state);
    }
  });
  return null;
}
