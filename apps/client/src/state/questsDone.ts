/**
 * The flat's jobs the player has finished, kept between visits.
 *
 * The sim decides when a job is done (`packages/sim/src/quests`); this only
 * remembers the answer. Two things read it: the Events screen, which could
 * never tick "3 days well fed" or "Meet the roommates" from the shell's own
 * counters (Lane F, wave 90), and the solo flat, which starts from it so a
 * reload never pays a finished job twice.
 */

import { create } from 'zustand';
import { z } from 'zod';

const STORAGE_KEY = 'roomate.quests.v1';

/** Far more than the content holds; a bound, not a budget. */
const KEPT = 200;

const doneSchema = z.array(z.string().min(1).max(120)).max(KEPT);

export function parseQuestsDone(stored: unknown): readonly string[] {
  const result = doneSchema.safeParse(stored);
  return result.success ? result.data : [];
}

function read(): readonly string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? [] : parseQuestsDone(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or half written: an unreadable list is an empty one. */
    return [];
  }
}

function write(done: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(done));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

interface QuestsDoneStore {
  readonly done: readonly string[];
  /** Adds the ids the sim has just finished; a repeat changes nothing. */
  readonly note: (ids: readonly string[]) => void;
  readonly reset: () => void;
}

export const useQuestsDone = create<QuestsDoneStore>((set, get) => ({
  done: read(),
  note: (ids) => {
    const fresh = ids.filter((id) => !get().done.includes(id));
    if (fresh.length === 0) return;
    const done = [...get().done, ...fresh].slice(-KEPT);
    set({ done });
    write(done);
  },
  reset: () => {
    set({ done: [] });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Already gone, or never allowed. */
    }
  },
}));
