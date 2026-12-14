/**
 * The flat's day, saved: the clock, the household and the raccoon's needs.
 *
 * Lane 9 review R-21: the clock lived only in memory, so a reload started
 * the day again — a player could reload his way past rent, and the shops'
 * hours came out wrong. The household and the needs were worse: they were
 * rebuilt fresh every time the flat was, which is every time a screen
 * closed. All three are now one save the local game starts from and keeps
 * up to date.
 *
 * The rules stay in `packages/sim`; this only holds what they return.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { NEED_KEYS, type NeedKey } from '@roomate/content';
import type { HouseholdState, Needs, SimClock } from '@roomate/sim';
import { reportSaveIssue } from './saveHealth.ts';
import { useGameStore } from '../game/store.ts';

const STORAGE_KEY = 'roomate.flat.v1';

export interface FlatSave {
  readonly clock: SimClock;
  readonly household: HouseholdState;
  readonly needs: Needs;
}

const needValue = z.number().finite().min(0).max(100);

const saveSchema = z.object({
  clock: z.object({
    day: z.number().int().min(1),
    minuteOfDay: z
      .number()
      .finite()
      .min(0)
      .lt(24 * 60),
  }),
  household: z.object({
    balance: z.number().int(),
    cleanliness: z.number().finite().min(0).max(100),
    rentPaidThroughDay: z.number().int().min(0),
    choresDone: z.number().int().min(0),
    lateFeesMinor: z.number().int().min(0),
  }),
  needs: z.object(
    Object.fromEntries(NEED_KEYS.map((key) => [key, needValue])) as Record<
      NeedKey,
      typeof needValue
    >,
  ),
});

/** A save read back, or null for anything that is not one. */
export function parseFlatSave(stored: unknown): FlatSave | null {
  const result = saveSchema.safeParse(stored);
  return result.success ? result.data : null;
}

export function readFlatSave(): FlatSave | null {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(STORAGE_KEY);
  } catch {
    reportSaveIssue('blocked');
    return null;
  }
  if (raw === null) return null;
  try {
    const save = parseFlatSave(JSON.parse(raw) as unknown);
    if (save === null) reportSaveIssue('unreadable');
    return save;
  } catch {
    reportSaveIssue('unreadable');
    return null;
  }
}

export function writeFlatSave(save: FlatSave): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    reportSaveIssue('blocked');
  }
}

/**
 * The save as a store, so starting again (`wipeSave`) can clear it like
 * every other save. Clearing also puts the running day in the game store
 * back to its unset value, or the next flat would resume the old day from
 * memory rather than from the save it no longer has.
 */
export interface FlatSaveStore {
  readonly reset: () => void;
}

export const useFlatSave = create<FlatSaveStore>(() => ({
  reset: () => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      reportSaveIssue('blocked');
    }
    useGameStore.getState().patch({
      clock: { day: 1, minuteOfDay: 0 },
      household: {
        balance: 0,
        cleanliness: 0,
        rentPaidThroughDay: 0,
        choresDone: 0,
        lateFeesMinor: 0,
      },
    });
  },
}));
