/**
 * Whether the player has paused, and what that holds.
 *
 * The day recap holds the flat the same way: the night is being read, so
 * the next morning does not start under it (wave 91). It opens once his thumb
 * is off the stick, and holds nothing until then.
 *
 * Alone, pause is a real pause: the solo sim stops stepping, so needs do not
 * drain and rent day comes no closer while the sheet is up. With other
 * people in the room the flat is theirs too, so it keeps going and only this
 * player's view sits behind the sheet.
 */

import { create } from 'zustand';
import { useWalking } from '../input/walking.ts';
import type { ConnectionStatus } from '../net/connection.ts';
import { useNetStore } from '../net/store.ts';
import { useDayRecap } from './dayRecap.ts';
import { useKitchen } from './kitchen.ts';
import { usePhone } from './phone.ts';
import { momentHeld } from '../perf/stillMoment.ts';

interface PauseStore {
  readonly paused: boolean;
  readonly setPaused: (paused: boolean) => void;
}

export const usePause = create<PauseStore>((set) => ({
  paused: false,
  setPaused: (paused) => {
    set({ paused });
  },
}));

/** True when the local sim must stand still: paused, and nobody else is here. */
export function holdsSim(paused: boolean, status: ConnectionStatus): boolean {
  return paused && status !== 'connected';
}

/**
 * What the solo loop asks each frame: the pause sheet, the day recap, the
 * phone or the cupboards are up, alone. A recipe takes the minutes it says it does; the
 * clock does not also run on while the player reads the list.
 */
export function simHeldNow(): boolean {
  if (momentHeld()) return true;
  const stopped =
    usePause.getState().paused ||
    (useDayRecap.getState().pending !== null && !useWalking.getState().walking) ||
    useKitchen.getState().open ||
    usePhone.getState().open;
  return holdsSim(stopped, useNetStore.getState().status);
}
