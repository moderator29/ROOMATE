/**
 * What is not needed to start playing arrives after the player is in.
 *
 * The door of a place waits for what he can see from where he comes in and
 * for nothing else (the founder, 23 December). What he cannot see, the rooms
 * behind a shut door, the cat, a roommate who is not beside him, is asked for
 * once his raccoon has loaded, the door is open and the page has had an idle
 * moment. It also keeps the first load, what a new player downloads before
 * they can move, small (CLAUDE.md §9). A film, a still or a harness has
 * nobody arriving and gets everything at once.
 */

import { createContext, useContext, useEffect, useState } from 'react';
import { usePlayerIn } from './playerFirst.ts';
import { useWorldLoad } from './worldLoad.ts';

/**
 * Whether this tree is the game, where a player is arriving. Only the game
 * holds the dressing back; a film, a still or a harness draws it at once.
 */
export const DressLate = createContext(false);

/** True once the home's dressing may be asked for: at once outside the game. */
export function useDressingHere(afterSeconds: number): boolean {
  return useArriveLate(useContext(DressLate), afterSeconds);
}

/** True once something that is `late` may be asked for; at once if it is not. */
export function useArriveLate(late: boolean, afterSeconds: number): boolean {
  /* In the game a player is always coming, so the wait lasts until their model is in. */
  const inGame = useContext(DressLate);
  const playerIn = usePlayerIn(late && inGame);
  const open = useWorldLoad(({ stage }) => stage === 'ready') || !inGame;
  const [here, setHere] = useState(!late);
  useEffect(() => {
    if (here || !playerIn || !open) return;
    let timer = 0;
    const wait = (): void => {
      timer = window.setTimeout(() => setHere(true), afterSeconds * 1000);
    };
    /* Safari has no idle callback: a zero timeout still waits for this frame to finish. */
    const idle = typeof window.requestIdleCallback === 'function';
    const ask = idle
      ? window.requestIdleCallback(wait, { timeout: 2000 })
      : window.setTimeout(wait, 0);
    return () => {
      if (idle) window.cancelIdleCallback(ask);
      else window.clearTimeout(ask);
      window.clearTimeout(timer);
    };
  }, [here, playerIn, open, afterSeconds]);
  return here;
}
