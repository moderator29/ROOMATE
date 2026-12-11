/**
 * How many times the player has been somewhere, so the fifth trip is shorter.
 *
 * This session only, and deliberately: a count written to the save would be
 * a number the server has to agree with, and the thing it buys — a shorter
 * telling of a walk you already know — is worth exactly nothing across a
 * restart. When the save file grows a visit count of its own this reads that
 * instead, and nothing else here changes.
 */

import { create } from 'zustand';

export interface StorySeenStore {
  /** Arrivals per destination place id, this session. */
  readonly seen: Readonly<Record<string, number>>;
  readonly mark: (place: string) => void;
}

export const useStorySeen = create<StorySeenStore>((set) => ({
  seen: {},
  mark: (place) => {
    set((state) => ({ seen: { ...state.seen, [place]: (state.seen[place] ?? 0) + 1 } }));
  },
}));
