/**
 * The day the flat was left on, for screens opened outside it.
 *
 * The flat's clock and the raccoon's needs live in the game store while a
 * day is running, and in the flat's own save (`state/flatSave.ts`) when it
 * is not. A shell screen opened from the menu used to read the store's
 * empty start instead: Work said 00:00 on day 1 while the Jar said day 200,
 * and the Larder showed a fed raccoon over an empty kitchen. This puts the
 * saved day into the store once, before the screen reads it, unless a live
 * day is already running, which is always the truer of the two.
 */

import { useLayoutEffect } from 'react';
import { clockPhase } from '@roomate/sim';
import { useGameStore } from '../../game/store.ts';
import { readFlatSave } from '../../state/flatSave.ts';

export function useSavedDay(): void {
  useLayoutEffect(() => {
    const store = useGameStore.getState();
    if (store.roommates.length > 0) return;
    const save = readFlatSave();
    if (save === null) return;
    store.patch({ clock: save.clock, phase: clockPhase(save.clock), needs: save.needs });
  }, []);
}
