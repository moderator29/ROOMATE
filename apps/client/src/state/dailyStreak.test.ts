import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { KeptDay } from '../lib/streak.ts';
import type * as streakLib from '../lib/streak.ts';

const answers: (KeptDay | null)[] = [];

vi.mock('../lib/streak.ts', async (actual) => ({
  ...(await actual<typeof streakLib>()),
  keepStreakDay: () => Promise.resolve(answers.shift() ?? null),
  readStreak: () => Promise.resolve(null),
}));

const { deviceDay, deviceMinute, useDailyStreak } = await import('./dailyStreak.ts');

function answer(over: Partial<KeptDay>): KeptDay {
  return {
    daysPlayed: 1,
    lastDay: 20_000,
    kept: true,
    paid: [],
    ...over,
  };
}

beforeEach(() => {
  answers.length = 0;
  useDailyStreak.getState().reset();
});

describe('days played, as the server answered them', () => {
  it('counts days the way the database does', () => {
    const noonUtc = Date.UTC(2026, 11, 14, 12, 0);
    const day = Math.floor(noonUtc / 86_400_000);
    expect(deviceDay(noonUtc, 0)).toBe(day);
    /* getTimezoneOffset() is minutes west: -780 is thirteen hours east, past midnight. */
    expect(deviceDay(noonUtc, -780)).toBe(day + 1);
    expect(deviceMinute(noonUtc, 0)).toBe(12 * 60);
  });

  it('shows only what the server answered, and pops only when today was kept', async () => {
    answers.push(answer({ daysPlayed: 4 }));
    await useDailyStreak.getState().keep();
    const state = useDailyStreak.getState();
    expect(state.streak).toEqual({ days: 4, lastDay: 20_000 });
    expect(state.sync).toBe('synced');
    expect(state.keptSeq).toBe(1);

    answers.push(answer({ daysPlayed: 4, kept: false }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().keptSeq).toBe(1);
  });

  it('names a reward only once the answer carries its ledger id', async () => {
    answers.push(answer({ daysPlayed: 3, paid: [{ days: 3, rewardMinor: 1500, ledgerId: 77 }] }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().milestones).toEqual([
      { days: 3, paid: { rewardMinor: 1500, ledgerId: 77 } },
    ]);
    useDailyStreak.getState().dismissMilestone();
    expect(useDailyStreak.getState().milestones).toEqual([]);
  });

  it('says a milepost is reached, and nothing of coins, when none were paid', async () => {
    answers.push(answer({ daysPlayed: 7 }), answer({ daysPlayed: 8 }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().milestones).toEqual([{ days: 7, paid: null }]);
    useDailyStreak.getState().dismissMilestone();
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().milestones).toEqual([]);
    /* The same day answered twice does not show its card twice. */
    answers.push(answer({ daysPlayed: 14, kept: false }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().milestones).toEqual([]);
  });

  it('changes nothing and pays nothing when the server does not answer', async () => {
    answers.push(answer({ daysPlayed: 2 }));
    await useDailyStreak.getState().keep();
    await useDailyStreak.getState().keep();
    const state = useDailyStreak.getState();
    expect(state.streak.days).toBe(2);
    expect(state.sync).toBe('unsynced');
    expect(state.milestones).toEqual([]);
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
