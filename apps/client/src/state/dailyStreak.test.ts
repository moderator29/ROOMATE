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
    current: 1,
    best: 1,
    lastDay: 20_000,
    restWeek: -1,
    today: 20_000,
    kept: true,
    rested: false,
    broke: false,
    paid: [],
    balanceMinor: 25_000,
    ...over,
  };
}

beforeEach(() => {
  answers.length = 0;
  useDailyStreak.getState().reset();
});

describe('the streak as the server answered it', () => {
  it('counts days the way the database does', () => {
    const noonUtc = Date.UTC(2026, 11, 14, 12, 0);
    const day = Math.floor(noonUtc / 86_400_000);
    expect(deviceDay(noonUtc, 0)).toBe(day);
    /* getTimezoneOffset() is minutes west: -780 is thirteen hours east, past midnight. */
    expect(deviceDay(noonUtc, -780)).toBe(day + 1);
    expect(deviceMinute(noonUtc, 0)).toBe(12 * 60);
  });

  it('shows only what the server answered, and pops only when today was kept', async () => {
    answers.push(answer({ current: 4, best: 6 }));
    await useDailyStreak.getState().keep();
    const state = useDailyStreak.getState();
    expect(state.streak).toEqual({ current: 4, best: 6, lastDay: 20_000, restWeek: -1 });
    expect(state.sync).toBe('synced');
    expect(state.keptSeq).toBe(1);

    answers.push(answer({ current: 4, best: 6, kept: false }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().keptSeq).toBe(1);
  });

  it('holds a milestone only once the answer carries its ledger id', async () => {
    answers.push(answer({ current: 3, paid: [{ days: 3, rewardMinor: 1500, ledgerId: 77 }] }));
    await useDailyStreak.getState().keep();
    expect(useDailyStreak.getState().milestones).toEqual([
      { days: 3, rewardMinor: 1500, ledgerId: 77 },
    ]);
    useDailyStreak.getState().dismissMilestone();
    expect(useDailyStreak.getState().milestones).toEqual([]);
  });

  it('changes nothing and pays nothing when the server does not answer', async () => {
    answers.push(answer({ current: 2 }));
    await useDailyStreak.getState().keep();
    await useDailyStreak.getState().keep();
    const state = useDailyStreak.getState();
    expect(state.streak.current).toBe(2);
    expect(state.sync).toBe('unsynced');
    expect(state.milestones).toEqual([]);
  });
});
