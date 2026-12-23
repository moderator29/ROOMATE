/**
 * Whether something fills the whole screen over the world: a small game with
 * a scene of its own, a jump. The world behind it is not seen, so it is not
 * drawn (`RestWhenCovered`); a phone was drawing both. The game's clock, the
 * city and the sound are not the canvas's and go on as they were.
 */

import { useEffect } from 'react';
import { create } from 'zustand';

export const useWorldCovered = create<{ readonly by: number }>()(() => ({ by: 0 }));

let covers = 0;

/** How often it has been covered so far: a new number is a rest that has to be left out of any count of frames. */
export function timesCovered(): number {
  return covers;
}

/** The world is covered from now until the returned call, which may be made twice. */
export function coverWorld(): () => void {
  covers += 1;
  useWorldCovered.setState(({ by }) => ({ by: by + 1 }));
  let lifted = false;
  return () => {
    if (lifted) return;
    lifted = true;
    useWorldCovered.setState(({ by }) => ({ by: by - 1 }));
  };
}

/**
 * For the outermost component of anything full-screen and opaque: the world
 * rests while it is mounted. `covering` is for one that is not always so.
 */
export function useCoversWorld(covering = true): void {
  useEffect(() => (covering ? coverWorld() : undefined), [covering]);
}
