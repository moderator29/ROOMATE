/**
 * Whether the game can remember anything, and whether it already forgot.
 *
 * Three things can go wrong with a save, and all three used to happen in
 * silence: a browser that refuses storage (private mode on iOS, a locked
 * down phone, a full disk), a stored file that no longer parses, and a week
 * where some days are readable and some are not. The game kept playing,
 * which is right — but the player was never told that tonight would not be
 * there tomorrow, which is not.
 *
 * The stores report here as they read and write; one notice does the
 * telling. Nothing in here throws, and nothing in here is persisted: a save
 * problem is a fact about this session.
 */

import { create } from 'zustand';

export type SaveIssue =
  /** The browser will not let us read or write at all. */
  | 'blocked'
  /** Something was stored, and it could not be understood. */
  | 'unreadable'
  /** Part of the week was readable; the rest was dropped. */
  | 'partial';

export interface SaveHealthStore {
  readonly issues: ReadonlySet<SaveIssue>;
  /** Told once per session: a second report of the same kind changes nothing. */
  readonly report: (issue: SaveIssue) => void;
  /** Which issues have already been shown to the player. */
  readonly told: ReadonlySet<SaveIssue>;
  /**
   * The issues not yet told, marked told in the same step.
   *
   * One call, not read-then-write, because the notice runs in an effect and
   * React runs effects twice in development: with two steps the player got
   * every line twice.
   */
  readonly takeUntold: () => readonly SaveIssue[];
}

export const useSaveHealth = create<SaveHealthStore>((set, get) => ({
  issues: new Set<SaveIssue>(),
  told: new Set<SaveIssue>(),

  report: (issue) => {
    const issues = get().issues;
    if (issues.has(issue)) return;
    set({ issues: new Set([...issues, issue]) });
  },

  takeUntold: () => {
    const { issues, told } = get();
    const fresh = [...issues].filter((issue) => !told.has(issue));
    if (fresh.length === 0) return [];
    set({ told: new Set([...told, ...fresh]) });
    return fresh;
  },
}));

/**
 * Report a save problem from a store's own catch block.
 *
 * A free function, not the hook, because the readers and writers run
 * outside React — at module load, and inside a zustand action.
 */
export function reportSaveIssue(issue: SaveIssue): void {
  useSaveHealth.getState().report(issue);
}
