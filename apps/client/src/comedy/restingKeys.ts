/**
 * The HUD's keys while an answer is owed: they stand where they were, dimmed,
 * and do nothing. A press on one is answered all the same: the sheet nudges,
 * because that is where the press has to go.
 *
 * Caught on the window, before any key hears it, so no key has to know that
 * a scene is on. Pause carries no mark and settings is marked live: the way
 * out always works.
 */

import { useEffect } from 'react';
import { useCardOwed } from './cardOwed.ts';
import { useComedyView } from './useComedyView.ts';

/** What rests: every HUD piece marked with it (`Hud.tsx`, the stick, Go). */
const RESTING = '[data-hud-rest]';

/** The one key in a resting corner that stays live. */
const LIVE = '[data-hud-live]';

export function useRestingKeys(): void {
  const owed = useCardOwed();
  useEffect(() => {
    if (!owed) return;
    const stop = (event: Event): void => {
      if (!(event.target instanceof Element)) return;
      if (event.target.closest(RESTING) === null || event.target.closest(LIVE) !== null) return;
      event.preventDefault();
      event.stopPropagation();
      /* One nudge a press: a finger's comes down first, a keyboard's is only a click. */
      const pressed = event.type === 'pointerdown' || (event as MouseEvent).detail === 0;
      if (pressed) {
        const view = useComedyView.getState();
        view.set({ nudges: view.nudges + 1 });
      }
    };
    window.addEventListener('pointerdown', stop, true);
    window.addEventListener('click', stop, true);
    return () => {
      window.removeEventListener('pointerdown', stop, true);
      window.removeEventListener('click', stop, true);
    };
  }, [owed]);
}
