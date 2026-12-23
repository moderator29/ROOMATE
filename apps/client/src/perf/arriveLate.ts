/**
 * What is not needed to start playing arrives after the player is in.
 *
 * The first load is what a new player downloads before they can move
 * (CLAUDE.md §9, 8 MB). The Boss Lady's model and the flat's dressing
 * (plants, lamps, the fan, art, the kit's small things) are not: they are
 * asked for only once the player's raccoon has loaded, the page has had an
 * idle moment and a few more seconds have passed, and they fade up when
 * they land. Only the game holds the dressing back (`DressLate`): a film,
 * a still or a harness has nobody arriving and gets everything at once.
 */

import { createContext, useContext, useEffect, useState } from 'react';
import { useShowcase } from '../comedy/showcase/useShowcase.ts';
import { usePlayerIn } from './playerFirst.ts';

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
  /* Nor does anything come in behind a scene while they talk. */
  const staging = useShowcase((s) => s.run !== null) && inGame;
  const [here, setHere] = useState(!late);
  useEffect(() => {
    if (here || !playerIn || staging) return;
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
  }, [here, playerIn, staging, afterSeconds]);
  return here;
}
