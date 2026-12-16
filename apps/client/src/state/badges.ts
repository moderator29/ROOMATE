/**
 * The Profile's badges, kept once won.
 *
 * A badge used to be worked out afresh from the last seven days of recaps,
 * so "Top grade" un-earned itself a week after the A that won it (Lane F,
 * wave 90). Won is won: this keeps the ids, and the Profile shows a badge
 * as won if it is kept here or qualifies now.
 */

import { create } from 'zustand';
import { z } from 'zod';

const STORAGE_KEY = 'roomate.badges.v1';
const KEPT = 100;

const wonSchema = z.array(z.string().min(1).max(80)).max(KEPT);

export function parseBadges(stored: unknown): readonly string[] {
  const result = wonSchema.safeParse(stored);
  return result.success ? result.data : [];
}

function read(): readonly string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? [] : parseBadges(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or half written: nothing kept, never a crash. */
    return [];
  }
}

function write(won: readonly string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(won));
  } catch {
    /* Nothing worth saying in front of a player. */
  }
}

interface BadgesStore {
  readonly won: readonly string[];
  /** Keeps the ids that qualify now; returns the ones that are new. */
  readonly earn: (ids: readonly string[]) => readonly string[];
  readonly reset: () => void;
}

export const useBadges = create<BadgesStore>((set, get) => ({
  won: read(),
  earn: (ids) => {
    const fresh = ids.filter((id) => !get().won.includes(id));
    if (fresh.length === 0) return fresh;
    const won = [...get().won, ...fresh].slice(-KEPT);
    set({ won });
    write(won);
    return fresh;
  },
  reset: () => {
    set({ won: [] });
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* Already gone, or never allowed. */
    }
  },
}));
