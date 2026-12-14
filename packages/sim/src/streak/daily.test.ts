import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DAILY_STREAK } from '@roomate/content';
import { keepDay, newDailyStreak, shownCount, streakAtRisk, type DailyStreak } from './daily.js';

const at = (current: number, lastDay: number, restWeek = -1): DailyStreak => ({
  current,
  best: current,
  lastDay,
  restWeek,
});

describe('the real-day streak', () => {
  it('starts at one, and the same day twice counts once', () => {
    const first = keepDay(newDailyStreak(), 100);
    expect(first.streak.current).toBe(1);
    expect(first.kept).toBe(true);
    const again = keepDay(first.streak, 100);
    expect(again.kept).toBe(false);
    expect(again.streak).toBe(first.streak);
  });

  it('ignores a day in the past', () => {
    expect(keepDay(at(4, 100), 99).kept).toBe(false);
  });

  it('adds one for the next day', () => {
    expect(keepDay(at(4, 100), 101).streak.current).toBe(5);
  });

  it('forgives one missed day a week, and only one', () => {
    const rested = keepDay(at(4, 100), 102);
    expect(rested.rested).toBe(true);
    expect(rested.streak.current).toBe(5);
    const missedWeek = Math.floor(101 / DAILY_STREAK.restWeekDays);
    expect(rested.streak.restWeek).toBe(missedWeek);
    const again = keepDay({ ...rested.streak, lastDay: 100 }, 102);
    expect(again.rested).toBe(false);
    expect(again.broke).toBe(true);
    expect(again.streak.current).toBe(1);
  });

  it('starts again after two missed days, and keeps the best', () => {
    const change = keepDay({ ...at(9, 100), best: 12 }, 103);
    expect(change.broke).toBe(true);
    expect(change.streak.current).toBe(1);
    expect(change.streak.best).toBe(12);
  });

  it('reaches each milestone on its day', () => {
    for (const milestone of DAILY_STREAK.milestones) {
      const change = keepDay(at(milestone.days - 1, 50), 51);
      expect(change.reached).toEqual([milestone]);
    }
    expect(keepDay(at(4, 50), 51).reached).toEqual([]);
  });

  it('shows zero once the streak cannot be carried, and warns in the evening', () => {
    expect(shownCount(at(5, 100), 101)).toBe(5);
    expect(shownCount(at(5, 100), 102)).toBe(5);
    expect(shownCount(at(5, 100, Math.floor(101 / 7)), 102)).toBe(0);
    expect(shownCount(at(5, 100), 103)).toBe(0);
    expect(streakAtRisk(at(5, 100), 101, DAILY_STREAK.atRiskFromMinute)).toBe(true);
    expect(streakAtRisk(at(5, 100), 101, DAILY_STREAK.atRiskFromMinute - 1)).toBe(false);
    expect(streakAtRisk(at(5, 101), 101, 23 * 60)).toBe(false);
    expect(streakAtRisk(newDailyStreak(), 101, 23 * 60)).toBe(false);
  });

  it('pays the same milestones, the same amounts, as the database function', () => {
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
    const listed = DAILY_STREAK.milestones.map((m) => m.days).join(', ');
    expect(sql).toContain(`milestone in (${listed})`);
    expect(sql).toContain(`::numeric / ${String(DAILY_STREAK.restWeekDays)})`);
    expect(sql).toContain(`>= ${String(DAILY_STREAK.zoneChangeDays)})`);
  });
});
