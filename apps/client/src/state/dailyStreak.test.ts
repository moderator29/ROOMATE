import { beforeEach, describe, expect, it, vi } from 'vitest';

/** The server's streak row, or what went wrong asking for it. */
let row: { data: unknown; error: unknown } | Error = { data: null, error: null };
const called: string[] = [];

vi.mock('../lib/supabase.ts', () => ({
  supabase: () => ({
    rpc: (name: string) => {
      called.push(name);
      return Promise.resolve({ data: null, error: { code: 'PGRST202' } });
    },
    from: () => ({
      select: () => ({
        maybeSingle: () => (row instanceof Error ? Promise.reject(row) : Promise.resolve(row)),
      }),
    }),
  }),
}));

const { deviceDay, deviceMinute, useDailyStreak } = await import('./dailyStreak.ts');

const DAY_MS = 86_400_000;
const NOON = Date.UTC(2026, 11, 14, 12, 0);

/** Finishes a day in the flat on each of this many days, one after another. */
function play(days: number): void {
  for (let i = 0; i < days; i += 1) {
    useDailyStreak.getState().keep();
    vi.setSystemTime(Date.now() + DAY_MS);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ now: NOON });
  row = { data: null, error: null };
  called.length = 0;
  useDailyStreak.getState().reset();
});

describe('days played, as the device counts them', () => {
  it('counts days the way the database does', () => {
    const day = Math.floor(NOON / DAY_MS);
    expect(deviceDay(NOON, 0)).toBe(day);
    /* getTimezoneOffset() is minutes west: -780 is thirteen hours east, past midnight. */
    expect(deviceDay(NOON, -780)).toBe(day + 1);
    expect(deviceMinute(NOON, 0)).toBe(12 * 60);
  });

  it('counts a day once, and pops only when it did', () => {
    expect(useDailyStreak.getState().keep()).toBe(true);
    expect(useDailyStreak.getState().keep()).toBe(false);
    expect(useDailyStreak.getState().streak.days).toBe(1);
    expect(useDailyStreak.getState().keptSeq).toBe(1);
    vi.setSystemTime(NOON + 400 * DAY_MS);
    expect(useDailyStreak.getState().keep()).toBe(true);
    expect(useDailyStreak.getState().streak.days).toBe(2);
  });

  it('shows each milepost once', () => {
    play(2);
    expect(useDailyStreak.getState().milestones).toEqual([]);
    play(3);
    expect(useDailyStreak.getState().milestones).toEqual([{ days: 3 }]);
    useDailyStreak.getState().dismissMilestone();
    expect(useDailyStreak.getState().milestones).toEqual([]);
  });

  it('works with nothing installed on the server: no error, no noise, its own count', async () => {
    const noise = [vi.spyOn(console, 'error'), vi.spyOn(console, 'warn')];
    play(2);
    for (const answer of [{ data: null, error: { code: 'PGRST205' } }, new Error('offline')]) {
      row = answer;
      await expect(useDailyStreak.getState().refresh()).resolves.toBeUndefined();
      expect(useDailyStreak.getState().streak.days).toBe(2);
      expect(useDailyStreak.getState().sync).toBe('unsynced');
    }
    for (const said of noise) expect(said).not.toHaveBeenCalled();
    /* The old function pays a wallet nobody can spend: it is never asked. */
    expect(called).toEqual([]);
  });

  it('takes the larger of the two counts, whichever has it', async () => {
    play(2);
    row = { data: { current: 4, best: 11, last_day: 20_000 }, error: null };
    await useDailyStreak.getState().refresh();
    expect(useDailyStreak.getState().streak.days).toBe(11);
    expect(useDailyStreak.getState().sync).toBe('synced');
    row = { data: { current: 1, best: 3, last_day: 20_000 }, error: null };
    await useDailyStreak.getState().refresh();
    expect(useDailyStreak.getState().streak.days).toBe(11);
    expect(useDailyStreak.getState().sync).toBe('unsynced');
  });
});

describe('a save from when it was a run', () => {
  it('opens on what it can honestly show, and never on less than it showed', async () => {
    const saved = JSON.stringify({ current: 2, best: 9, lastDay: 19_000, restWeek: -1 });
    vi.stubGlobal('window', {
      localStorage: { getItem: () => saved, setItem: () => undefined, removeItem: () => undefined },
    });
    vi.resetModules();
    const fresh = await import('./dailyStreak.ts');
    expect(fresh.useDailyStreak.getState().streak).toEqual({ days: 9, lastDay: 19_000 });
    vi.unstubAllGlobals();
  });
});
