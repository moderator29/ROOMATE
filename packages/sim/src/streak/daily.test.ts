import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAILY_STREAK, MILEPOST_LINES, SHELL_COPY } from '@roomate/content';
import {
  daysFromRuns,
  daysReached,
  keepDay,
  newDailyStreak,
  shownCount,
  streakAtRisk,
  type DailyStreak,
} from './daily.js';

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

  it('has a line for each, and the six amounts there always were', () => {
    expect(DAILY_STREAK.milestones.map((one) => [one.days, one.rewardMinor])).toEqual([
      [3, 1_500],
      [7, 4_000],
      [14, 9_000],
      [30, 20_000],
      [60, 45_000],
      [100, 80_000],
    ]);
    for (const { days } of DAILY_STREAK.milestones) {
      expect(MILEPOST_LINES[days], String(days)).toBeDefined();
      expect(MILEPOST_LINES[days]).not.toMatch(/coin|reward|prize|paid|bank|wallet/i);
    }
  });

  it('has the amounts the old streak had', () => {
    const sql = readFileSync(
      new URL(
        '../../../../supabase/migrations/20261214230000_roomate_daily_streaks.sql',
        import.meta.url,
      ),
      'utf8',
    );
    for (const { days, rewardMinor } of DAILY_STREAK.milestones) {
      expect(sql).toContain(`when ${String(days)} then ${String(rewardMinor)}`);
    }
    expect(sql).toContain(`>= ${String(DAILY_STREAK.zoneChangeDays)})`);
  });
});

describe('the words for it', () => {
  it('never tell him he lost something by being away', () => {
    const words = Object.entries(SHELL_COPY)
      .filter(([id]) => id.startsWith('streak.') || id.startsWith('den.nights'))
      .map(([, line]) => line)
      .join(' ');
    expect(words).not.toMatch(
      /midnight|o'clock|hour|\d:\d|reset|lost|lose|missed|broke|ended|at risk|used|keep your|tonight|in a row|streak/i,
    );
  });
});
