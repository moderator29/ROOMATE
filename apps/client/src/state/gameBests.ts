/**
 * The player's own best at each game, on this device.
 *
 * A number to beat and nothing else: it pays nothing, unlocks nothing and is
 * never shown to anybody. Anything with a reward goes through the server.
 */

import { create } from 'zustand';
import { z } from 'zod';

const STORAGE_KEY = 'roomate.gameBests.v1';
const savedSchema = z.record(z.string(), z.number().int().min(0));

function read(): Readonly<Record<string, number>> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = savedSchema.safeParse(raw === null ? {} : (JSON.parse(raw) as unknown));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

export interface GameBestsStore {
  readonly bests: Readonly<Record<string, number>>;
  /** Keep a score if it beats the last one. True when it did. */
  readonly keep: (game: string, score: number) => boolean;
  readonly reset: () => void;
}

export const useGameBests = create<GameBestsStore>((set, get) => ({
  bests: read(),
  keep: (game, score) => {
    if (score <= (get().bests[game] ?? 0)) return false;
    const bests = { ...get().bests, [game]: score };
    set({ bests });
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(bests));
    } catch {
      /* Kept for this visit; nothing worth saying in front of a player. */
    }
    return true;
  },
  reset: () => {
    set({ bests: {} });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Nothing was kept, so nothing to clear. */
    }
  },
}));
