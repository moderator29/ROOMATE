/**
 * Whether the player has paused, and what that holds.
 *
 * Alone, pause is a real pause: the solo sim stops stepping, so needs do not
 * drain and rent day comes no closer while the sheet is up. With other
 * people in the room the flat is theirs too, so it keeps going and only this
 * player's view sits behind the sheet.
 */

import { create } from 'zustand';
import type { ConnectionStatus } from '../net/connection.ts';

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
