import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAILY_STREAK, SHELL_COPY } from '@roomate/content';
import {
  daysFromRuns,
  daysReached,
  keepDay,
  newDailyStreak,
  shownCount,
  streakAtRisk,
  type DailyStreak,
} from './daily.js';

const migration = (name: string): string =>
  readFileSync(new URL(`../../../../supabase/migrations/${name}`, import.meta.url), 'utf8');

describe('days played', () => {
  it('starts at one, and the same day twice counts once', () => {
    const first = keepDay(newDailyStreak(), 100);
    expect(first).toEqual({ streak: { days: 1, lastDay: 100 }, kept: true });
    expect(keepDay(first.streak, 100)).toEqual({ streak: first.streak, kept: false });
    expect(keepDay(first.streak, 99).kept).toBe(false);
  });

  it('never falls, however long he was away', () => {
    let played: DailyStreak = newDailyStreak();
    let before = 0;
    let today = 1000;
    for (const away of [1, 1, 2, 3, 9, 1, 40, 365, 1, 2]) {
      today += away;
      played = keepDay(played, today).streak;
      expect(played.days).toBe(before + 1);
      before = played.days;
      for (const later of [0, 1, 2, 30, 4000]) {
        expect(shownCount(played, today + later)).toBe(played.days);
        expect(streakAtRisk(played, today + later, 1439)).toBe(false);
      }
    }
    expect(played.days).toBe(10);
  });

  it('starts an old save from the larger of its two counts, never less than it showed', () => {
    expect(daysFromRuns(9, 9)).toBe(9);
    expect(daysFromRuns(3, 9)).toBe(9);
    expect(daysFromRuns(0, 0)).toBe(0);
  });

  it('passes each milepost once, by days in all', () => {
    expect(daysReached(2)).toEqual([]);
    for (const milestone of DAILY_STREAK.milestones) {
      expect(daysReached(milestone.days - 1)).not.toContain(milestone);
      expect(daysReached(milestone.days).at(-1)).toBe(milestone);
      expect(daysReached(milestone.days + 500)).toContain(milestone);
    }
  });

  it('has the six amounts it always had, and the database pays the same', () => {
    expect(DAILY_STREAK.milestones).toEqual([
      { days: 3, rewardMinor: 1_500 },
      { days: 7, rewardMinor: 4_000 },
      { days: 14, rewardMinor: 9_000 },
      { days: 30, rewardMinor: 20_000 },
      { days: 60, rewardMinor: 45_000 },
      { days: 100, rewardMinor: 80_000 },
    ]);
    const before = migration('20261214230000_roomate_daily_streaks.sql');
    const now = migration('20261222160000_roomate_days_played.sql');
    const table = DAILY_STREAK.milestones
      .map(({ days, rewardMinor }) => `(${String(days)}, ${String(rewardMinor)}::bigint)`)
      .join(', ');
    expect(now).toContain(`(values ${table})`);
    for (const { days, rewardMinor } of DAILY_STREAK.milestones) {
      expect(before).toContain(`when ${String(days)} then ${String(rewardMinor)}`);
    }
    expect(now).toContain(`>= ${String(DAILY_STREAK.zoneChangeDays)})`);
    /* Off until somebody with the right to turns it on. */
    expect(now).toContain('pays boolean not null default false');
    expect(now).not.toMatch(/set pays = true/i);
  });
});

describe('the words for it', () => {
  it('never tell him he lost something by being away', () => {
    const words = Object.entries(SHELL_COPY)
      .filter(([id]) => id.startsWith('streak.') || id.startsWith('den.nights'))
      .map(([, line]) => line)
      .join(' ');
    expect(words).not.toMatch(
      /reset|lost|lose|missed|broke|ended|at risk|used|keep your|tonight|in a row|streak/i,
    );
  });
});
