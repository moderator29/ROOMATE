/**
 * What is not needed to start playing arrives after the player is in.
 *
 * The first load is what a new player downloads before they can move
 * (CLAUDE.md §9, 8 MB). What nobody can see from where he comes in, the rooms
 * behind a shut door, the cat and the Boss Lady, is not part of it: it is
 * asked for once his raccoon has loaded and the page has had an idle moment.
 *
 * That is for the first world of a visit and no other. Once he has played, a
 * place he goes to has nothing to save: all of it is asked for at once and
 * waited for behind its own door, so nothing comes into a room he is in (the
 * founder, 23 December). A film, a still or a harness has nobody arriving
 * and gets everything at once too.
 */

import { createContext, useContext, useEffect, useState } from 'react';
import { gamePlayerIn, usePlayerIn } from './playerFirst.ts';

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
  const [here, setHere] = useState(() => !late || (inGame && gamePlayerIn()));
  useEffect(() => {
    if (here || !playerIn) return;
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
  }, [here, playerIn, afterSeconds]);
  return here;
}
