/**
 * The clock survives a reload, and a booked night with it (W-09).
 *
 * A "reload" here is what a reload is: the stores go back to their defaults
 * and the only thing left is what was written to storage.
 */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOCK, CLOCK_SAVE } from '@roomate/content';
import { advanceMinutes, clockPhase, createClock, formatClock, type SimClock } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { parseSimClockSave, simNow, startSimClockSave, useSimClockSave } from './simClock.ts';

const T0 = 1_800_000_000_000;
const REAL_MS_PER_SIM_MINUTE = (CLOCK.secondsPerSimHour / 60) * 1000;

let disk = new Map<string, string>();
let now = T0;
let stop: (() => void) | null = null;

function setClock(clock: SimClock): void {
  useGameStore.getState().patch({ clock, phase: clockPhase(clock) });
}

/** Everything in memory is lost; storage is not. */
function reload(): void {
  stop?.();
  useSimClockSave.setState({ holds: [], restored: null, lastSaved: null });
  setClock({ day: 1, minuteOfDay: 0 });
  stop = startSimClockSave(() => now);
}

beforeEach(() => {
  disk = new Map();
  now = T0;
  vi.stubGlobal('window', {
    localStorage: {
      getItem: (key: string) => disk.get(key) ?? null,
      setItem: (key: string, value: string) => void disk.set(key, value),
      removeItem: (key: string) => void disk.delete(key),
    },
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  reload();
});

afterEach(() => {
  stop?.();
  stop = null;
  vi.unstubAllGlobals();
});

describe('the sim clock across a reload', () => {
  it('starts a first-ever session on the fresh day, and writes nothing yet', () => {
    expect(useSimClockSave.getState().restored).toBeNull();
    expect(simNow()).toEqual(createClock());
    expect(disk.size).toBe(0);
  });

  it('KEEPS THE MINUTE', () => {
    setClock(advanceMinutes(createClock(4, 21), 17));
    reload();
    const clock = useGameStore.getState().clock;
    expect(clock.day).toBe(4);
    expect(formatClock(clock)).toBe('21:17');
    expect(useGameStore.getState().phase).toBe('evening');
  });

  it('applies time away once, capped', () => {
    setClock(createClock(2, 20));
    now += 3 * REAL_MS_PER_SIM_MINUTE;
    reload();
    expect(formatClock(useGameStore.getState().clock)).toBe('20:03');
    now += 7 * 24 * 60 * 60 * 1000;
    reload();
    const back = useSimClockSave.getState().restored;
    expect(back?.appliedMinutes).toBe(CLOCK_SAVE.offlineCapMinutes);
    expect(useGameStore.getState().clock.day).toBe(3);
    /* A second reload in the same second does not apply the week again. */
    reload();
    expect(useSimClockSave.getState().restored?.appliedMinutes).toBe(0);
    expect(useGameStore.getState().clock.day).toBe(3);
  });

  it('waits for a whole minute before writing again', () => {
    setClock(createClock(2, 9));
    const first = disk.get('roomate.simclock.v1');
    setClock(advanceMinutes(createClock(2, 9), 0.5));
    expect(disk.get('roomate.simclock.v1')).toBe(first);
    setClock(advanceMinutes(createClock(2, 9), 1));
    expect(disk.get('roomate.simclock.v1')).not.toBe(first);
  });

  it('A BOOKED NIGHT IS STILL BOOKED AFTER A RELOAD', () => {
    setClock(createClock(3, 19));
    const hold = useSimClockSave.getState().bookNights('room-12', 'hotel-night', 1, 15, 11);
    expect(hold).not.toBeNull();
    now += 60_000;
    reload();
    expect(useSimClockSave.getState().standing('room-12')).toBe('active');
    /* The morning after, past check-out, it has lapsed and is dropped. */
    setClock(createClock(4, 11));
    expect(useSimClockSave.getState().standing('room-12')).toBe('lapsed');
    reload();
    expect(useSimClockSave.getState().standing('room-12')).toBeNull();
  });

  it('starting again goes back to day one with no bookings', () => {
    setClock(createClock(9, 8));
    useSimClockSave.getState().bookNights('room-1', 'hotel-night', 2, 15, 11);
    useSimClockSave.getState().reset();
    expect(disk.size).toBe(0);
    reload();
    expect(useSimClockSave.getState().holds).toEqual([]);
    expect(simNow()).toEqual(createClock());
  });

  it('treats a damaged file as no file', () => {
    expect(
      parseSimClockSave({ clock: { day: 0, minuteOfDay: 5, savedAtMs: 1 }, holds: [] }),
    ).toBeNull();
    expect(parseSimClockSave('nonsense')).toBeNull();
    disk.set('roomate.simclock.v1', '{"clock":');
    reload();
    expect(useSimClockSave.getState().restored).toBeNull();
  });
});
