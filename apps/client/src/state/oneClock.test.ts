import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CLOCK } from '@roomate/content';
import { createHousehold, createNeeds } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { eatsInFlat } from './feed.ts';
import { readFlatSave, writeFlatSave } from './flatSave.ts';
import { dayBegun, endWatch, minuteNow, wakeDay, watchFrame } from './oneClock.ts';
import { usePause } from './pause.ts';

const disk = new Map<string, string>();
vi.stubGlobal('window', {
  localStorage: {
    getItem: (key: string) => disk.get(key) ?? null,
    setItem: (key: string, value: string) => disk.set(key, value),
    removeItem: (key: string) => disk.delete(key),
  },
});

const NOON = { day: 3, minuteOfDay: 12 * 60 };
const begin = (clock = NOON) => {
  useGameStore.getState().patch({ clock, needs: createNeeds(), household: createHousehold() });
};
/** Watches for so many sim minutes, at a frame rate. */
const watch = (minutes: number, fps = 60) => {
  const seconds = (minutes / 60) * CLOCK.secondsPerSimHour;
  for (let k = 0; k < Math.round(seconds * fps); k += 1) watchFrame(1 / fps);
};

describe('one clock, on the map and in the game', () => {
  beforeEach(() => {
    endWatch();
    disk.clear();
    usePause.setState({ paused: false });
    begin();
  });

  it('makes ten minutes watched ten minutes lived: the hour, the needs and the save', () => {
    const { needs } = useGameStore.getState();
    const from = minuteNow();
    watch(10);
    expect(minuteNow() - from).toBeCloseTo(10, 1);
    endWatch();
    const now = useGameStore.getState();
    expect(now.clock.minuteOfDay).toBeCloseTo(NOON.minuteOfDay + 10, 1);
    expect(now.needs.hunger).toBeLessThan(needs.hunger);
    /* The flat starts from this save, so it opens on the same minute. */
    expect(readFlatSave()?.clock).toEqual(now.clock);
    expect(readFlatSave()?.needs).toEqual(now.needs);
  });

  it('never runs backwards or jumps: the trains read it smoothly between whole minutes', () => {
    let last = minuteNow();
    for (let k = 0; k < 600; k += 1) {
      watchFrame(1 / 60);
      const now = minuteNow();
      expect(now).toBeGreaterThan(last);
      expect(now - last).toBeLessThan(0.05);
      last = now;
    }
  });

  it('adds no surprise hours after a hidden tab or a slow frame', () => {
    const from = minuteNow();
    watchFrame(60 * 60);
    expect(minuteNow() - from).toBeLessThan(1);
    watchFrame(-10);
    watchFrame(Number.NaN);
    expect(minuteNow() - from).toBeLessThan(1);
  });

  it('stands still while the game is paused, and while a flat is running the day itself', () => {
    const from = minuteNow();
    usePause.setState({ paused: true });
    watch(5);
    expect(minuteNow()).toBe(from);
    usePause.setState({ paused: false });
    const leave = eatsInFlat(
      () => undefined,
      () => undefined,
    );
    watch(5);
    expect(minuteNow()).toBe(from);
    leave();
  });

  it('keeps what else the flat saved: who he has said hello to, and the days he ate', () => {
    writeFlatSave({
      clock: NOON,
      needs: createNeeds(),
      household: createHousehold(),
      met: ['billpayer', 'freeloader'],
      daysFed: 2,
    });
    watch(10);
    endWatch();
    expect(readFlatSave()).toMatchObject({ met: ['billpayer', 'freeloader'], daysFed: 2 });
    expect(readFlatSave()?.clock.minuteOfDay).toBeCloseTo(NOON.minuteOfDay + 10, 1);
  });

  it('wakes on the saved day after a reload, and begins no first day by itself', () => {
    writeFlatSave({ clock: NOON, needs: createNeeds(), household: createHousehold() });
    useGameStore.getState().patch({ clock: { day: 1, minuteOfDay: 0 } });
    expect(dayBegun()).toBe(false);
    wakeDay();
    expect(useGameStore.getState().clock).toEqual(NOON);

    disk.clear();
    useGameStore.getState().patch({ clock: { day: 1, minuteOfDay: 0 } });
    wakeDay();
    watch(10);
    endWatch();
    expect(dayBegun()).toBe(false);
    expect(readFlatSave()).toBeNull();
  });
});
