/**
 * The one sim clock, kept across a reload (W-09).
 *
 * The clock lives in the game store, where every screen already reads it.
 * This file is only its memory: it writes the reading down as it moves, puts
 * it back before the first place is built, and applies time away by the one
 * capped rule in `packages/sim/src/clock/saved.ts`.
 *
 * It also keeps the bookings made on that clock (a hotel night, a court
 * slot), in absolute sim minutes, so a booked night is still booked after a
 * reload and lapses at the same minute on every screen.
 */

import { create } from 'zustand';
import { CLOCK } from '@roomate/content';
import { simClockSaveSchema, type SimClockSave } from '@roomate/shared';
import {
  clockPhase,
  createHousehold,
  createNeeds,
  holdNights,
  holdStanding,
  isSaneSavedClock,
  minuteCount,
  keepHold,
  restoreClock,
  saveClock,
  shouldSaveClock,
  type ClockHold,
  type HoldStanding,
  type RestoredClock,
  type SimClock,
} from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { debugEnabled } from '../perf/stats.ts';
import { readFlatSave, writeFlatSave } from './flatSave.ts';

const STORAGE_KEY = 'roomate.simclock.v1';

/**
 * Behind `?debug=1` only: how the end-to-end spec books a night without a
 * hotel desk to book it at. Nothing is attached on a page a player reaches.
 */
declare global {
  interface Window {
    __roomateClock?: {
      readonly bookNights: (id: string, nights: number) => boolean;
      readonly standing: (id: string) => HoldStanding | null;
      readonly reading: () => SimClock;
    };
  }
}

/** The store's own untouched reading: no day has started yet. */
const UNSTARTED: SimClock = { day: CLOCK.startDay, minuteOfDay: 0 };

export function parseSimClockSave(stored: unknown): SimClockSave | null {
  const result = simClockSaveSchema.safeParse(stored);
  if (!result.success) return null;
  return isSaneSavedClock(result.data.clock) ? result.data : null;
}

function read(): SimClockSave | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw === null ? null : parseSimClockSave(JSON.parse(raw) as unknown);
  } catch {
    /* Storage refused or a half-written key: a fresh day, never a crash. */
    return null;
  }
}

function write(clock: SimClock, holds: readonly ClockHold[], nowMs: number): void {
  try {
    const save: SimClockSave = { clock: saveClock(clock, nowMs), holds: [...holds] };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(save));
  } catch {
    /* A full or refused store loses the minute, not the game. */
  }
}

function forget(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* Nothing was kept, so there is nothing to forget. */
  }
}

function hasStarted(clock: SimClock): boolean {
  return clock.day !== UNSTARTED.day || clock.minuteOfDay !== UNSTARTED.minuteOfDay;
}

interface SimClockSaveStore {
  /** Bookings on the clock that have not lapsed. */
  readonly holds: readonly ClockHold[];
  /** What the last load did: null until a save was found and restored. */
  readonly restored: RestoredClock | null;
  /** The reading last written, so the next write waits for a whole minute. */
  readonly lastSaved: SimClock | null;
  /** Books whole nights from now. Null when there is nothing to book. */
  readonly bookNights: (
    id: string,
    kind: string,
    nights: number,
    checkInHour: number,
    checkOutHour: number,
  ) => ClockHold | null;
  /** How a booking stands on the clock now. Null when there is none. */
  readonly standing: (id: string) => HoldStanding | null;
  readonly release: (id: string) => void;
  /** Start again: day one, no bookings. */
  readonly reset: () => void;
}

/** The clock everything reads: the game store's, or the fresh one before a day. */
export function simNow(): SimClock {
  const clock = useGameStore.getState().clock;
  return hasStarted(clock) ? clock : { day: CLOCK.startDay, minuteOfDay: CLOCK.startHour * 60 };
}

export const useSimClockSave = create<SimClockSaveStore>((set, get) => ({
  holds: [],
  restored: null,
  lastSaved: null,

  bookNights: (id, kind, nights, checkInHour, checkOutHour) => {
    const clock = simNow();
    const hold = holdNights(id, kind, clock, nights, checkInHour, checkOutHour);
    if (hold === null) return null;
    const holds = keepHold(get().holds, hold, clock);
    set({ holds, lastSaved: clock });
    write(clock, holds, Date.now());
    return hold;
  },

  standing: (id) => {
    const hold = get().holds.find((h) => h.id === id);
    return hold === undefined ? null : holdStanding(hold, simNow());
  },

  release: (id) => {
    const holds = get().holds.filter((h) => h.id !== id);
    set({ holds });
    if (hasStarted(useGameStore.getState().clock)) write(simNow(), holds, Date.now());
  },

  reset: () => {
    forget();
    set({ holds: [], restored: null, lastSaved: null });
    useGameStore.getState().patch({ clock: UNSTARTED, phase: clockPhase(UNSTARTED) });
  },
}));

/**
 * Puts the saved clock back and starts writing it down. Called once, before
 * the first render, so the first place is built on the restored minute.
 * Returns the way to stop, for tests.
 */
export function startSimClockSave(nowMs: () => number = Date.now): () => void {
  const saved = read();
  const flat = readFlatSave();
  if (saved !== null) {
    /*
     * The flat keeps its own save of the day (`flatSave.ts`), written while
     * the flat is on screen; this one is written wherever the clock moves.
     * Whichever is later is the minute the player left on, and the time away
     * is counted from this file's stamp, the only one that has one.
     */
    const left =
      flat !== null && minuteCount(flat.clock) > minuteCount(saved.clock)
        ? { ...saved.clock, day: flat.clock.day, minuteOfDay: flat.clock.minuteOfDay }
        : saved.clock;
    const restored = restoreClock(left, nowMs());
    const holds = saved.holds.filter((h) => holdStanding(h, restored.clock) !== 'lapsed');
    useSimClockSave.setState({ holds, restored, lastSaved: restored.clock });
    /*
     * The household and the needs go in with the clock. The flat treats a
     * started clock in the store as "the day is already running in this
     * tab" and takes all three from the store, so handing it the clock alone
     * would hand it an empty household.
     */
    useGameStore.getState().patch({
      clock: restored.clock,
      phase: clockPhase(restored.clock),
      household: flat?.household ?? createHousehold(),
      needs: flat?.needs ?? createNeeds(),
    });
    if (flat !== null) writeFlatSave({ ...flat, clock: restored.clock });
    write(restored.clock, holds, nowMs());
  } else if (flat !== null) {
    /* A save from before this file existed: the flat's own, with no stamp. */
    useGameStore.getState().patch({
      clock: flat.clock,
      phase: clockPhase(flat.clock),
      household: flat.household,
      needs: flat.needs,
    });
    useSimClockSave.setState({ lastSaved: flat.clock });
    write(flat.clock, [], nowMs());
  }

  const keep = (): void => {
    const clock = useGameStore.getState().clock;
    if (!hasStarted(clock)) return;
    const { lastSaved, holds } = useSimClockSave.getState();
    if (!shouldSaveClock(lastSaved, clock)) return;
    useSimClockSave.setState({ lastSaved: clock });
    write(clock, holds, nowMs());
  };

  if (typeof window.location !== 'undefined' && debugEnabled()) {
    window.__roomateClock = {
      bookNights: (id, nights) =>
        useSimClockSave.getState().bookNights(id, 'hotel-night', nights, 15, 11) !== null,
      standing: (id) => useSimClockSave.getState().standing(id),
      reading: simNow,
    };
  }

  const stopWatching = useGameStore.subscribe(keep);
  /* The last fraction of a minute, when the tab is put away or closed. */
  const flush = (): void => {
    const clock = useGameStore.getState().clock;
    if (hasStarted(clock)) write(clock, useSimClockSave.getState().holds, nowMs());
  };
  window.addEventListener('pagehide', flush);
  return () => {
    stopWatching();
    window.removeEventListener('pagehide', flush);
  };
}
