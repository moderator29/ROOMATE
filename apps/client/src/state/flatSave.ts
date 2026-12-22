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
 *
 * The flat's comedy memory rides along (`soloComedySave.ts`). It is read on
 * its own: a save from before it existed, or one whose comedy no longer
 * reads, still gives back the day, and the flat's comedy starts fresh.
 */

import { create } from 'zustand';
import { z } from 'zod';
import { CHARACTERS, ECONOMY, NEED_KEYS, type CharacterId, type NeedKey } from '@roomate/content';
import type { HouseholdState, Needs, SimClock } from '@roomate/sim';
import { reportSaveIssue } from './saveHealth.ts';
import { parseComedySave, toComedySave } from './soloComedySave.ts';
import type { SoloComedy } from '../game/soloComedy.ts';
import { useGameStore } from '../game/store.ts';
import { useComedy } from './comedy.ts';
import { useOutings } from './outings.ts';

const STORAGE_KEY = 'roomate.flat.v1';

export interface FlatSave {
  readonly clock: SimClock;
  readonly household: HouseholdState;
  readonly needs: Needs;
  /** Who the player has said hello to. The flat is rebuilt whenever a screen closes; the hellos were real. */
  readonly met?: readonly CharacterId[];
  /** Days ended without going hungry, for the job that counts them. */
  readonly daysFed?: number;
  /** Outings that were called off because somebody was needed (`state/outings.ts`). */
  readonly stayedIn?: readonly string[] | undefined;
  /** The solo flat's comedy memory, once it has any. */
  readonly comedy?: SoloComedy;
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
    /* Saves from before rent by tier paid the shared flat's figure. */
    rentMinor: z.number().int().positive().default(ECONOMY.rentAmount),
    /* Kept, so a reload does not open the day's paid flat work again. */
    flatWork: z.object({ day: z.number().int().min(0), paid: z.number().int().min(0) }).optional(),
    /* Each floor patch's dirt; a save from before the floor had any reads as new. */
    floorDirt: z.record(z.string(), z.number().finite().min(0).max(100)).optional(),
  }),
  needs: z.object(
    Object.fromEntries(NEED_KEYS.map((key) => [key, needValue])) as Record<
      NeedKey,
      typeof needValue
    >,
  ),
  met: z
    .array(z.string())
    .transform((ids) => CHARACTERS.map((one) => one.id).filter((id) => ids.includes(id)))
    .optional(),
  daysFed: z.number().int().min(0).optional(),
  /* A save from before the flatmates went out has none. */
  stayedIn: z.array(z.string().max(80)).max(40).optional().catch(undefined),
  comedy: z.unknown().optional(),
});

/** A save read back, or null for anything that is not one. */
export function parseFlatSave(stored: unknown): FlatSave | null {
  const result = saveSchema.safeParse(stored);
  if (!result.success) return null;
  const { comedy, met, daysFed, ...rest } = result.data;
  const day: FlatSave = {
    ...rest,
    ...(met === undefined ? {} : { met }),
    ...(daysFed === undefined ? {} : { daysFed }),
  };
  const solo = comedy === undefined ? null : parseComedySave(comedy);
  return solo === null ? day : { ...day, comedy: solo };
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
    const { comedy, ...day } = save;
    const stored = comedy === undefined ? day : { ...day, comedy: toComedySave(comedy) };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));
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
    useComedy.getState().forgetSolo();
    useOutings.getState().keep([]);
    useGameStore.getState().patch({
      clock: { day: 1, minuteOfDay: 0 },
      household: {
        balance: 0,
        cleanliness: 0,
        rentPaidThroughDay: 0,
        choresDone: 0,
        lateFeesMinor: 0,
        rentMinor: ECONOMY.rentAmount,
      },
    });
  },
}));
