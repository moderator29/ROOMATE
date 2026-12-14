import { describe, expect, it } from 'vitest';
import { DAY_CHORE_TARGET, ECONOMY, PURSE, coins } from '@roomate/content';
import {
  adviceFor,
  dayTurned,
  endsLeaseWeek,
  gradeFor,
  lowestNeed,
  scoreDay,
  summariseDay,
  summariseWeek,
  type DaySummary,
} from './dayRecap.ts';

const PERFECT = {
  choresDone: DAY_CHORE_TARGET,
  cleanliness: ECONOMY.cleanlinessMax,
  lowestNeedValue: 100,
  balanceEnd: ECONOMY.rentAmount,
};

describe('scoreDay', () => {
  it('gives a perfect day a hundred', () => {
    expect(scoreDay(PERFECT)).toBe(100);
  });

  it('gives a wasted day nothing', () => {
    expect(scoreDay({ choresDone: 0, cleanliness: 0, lowestNeedValue: 0, balanceEnd: 0 })).toBe(0);
  });

  it('never goes over a hundred, however much is in the jar', () => {
    expect(scoreDay({ ...PERFECT, balanceEnd: ECONOMY.rentAmount * 4, choresDone: 40 })).toBe(100);
  });

  it('never goes under zero on a negative balance', () => {
    const score = scoreDay({
      choresDone: 0,
      cleanliness: 0,
      lowestNeedValue: 0,
      balanceEnd: -ECONOMY.rentAmount,
    });
    expect(score).toBe(0);
  });

  it('rewards chores more than the rent fund, as the weights say', () => {
    const chores = scoreDay({
      choresDone: DAY_CHORE_TARGET,
      cleanliness: 0,
      lowestNeedValue: 0,
      balanceEnd: 0,
    });
    const fund = scoreDay({
      choresDone: 0,
      cleanliness: 0,
      lowestNeedValue: 0,
      balanceEnd: ECONOMY.rentAmount,
    });
    expect(chores).toBeGreaterThan(fund);
  });
});

describe('gradeFor', () => {
  it('bands the top and the bottom', () => {
    expect(gradeFor(100).grade).toBe('S');
    expect(gradeFor(0).grade).toBe('D');
  });

  it('never leaves a score ungraded', () => {
    for (let score = 0; score <= 100; score += 1) {
      expect(gradeFor(score).line.length).toBeGreaterThan(0);
    }
  });
});

describe('lowestNeed', () => {
  it('finds the worst meter and names it as the player sees it', () => {
    const worst = lowestNeed({ hunger: 80, energy: 40, hygiene: 12, social: 60, sanity: 55 });
    expect(worst.key).toBe('hygiene');
    expect(worst.value).toBe(12);
    expect(worst.label).toBe('Clean');
  });

  it('is stable when every meter is equal', () => {
    const worst = lowestNeed({ hunger: 50, energy: 50, hygiene: 50, social: 50, sanity: 50 });
    expect(worst.value).toBe(50);
  });
});

describe('summariseDay', () => {
  const MATES = [{ id: 'boss', name: 'The Boss', doing: 'Tidying' }];

  it('reports the difference between the two readings, never a total', () => {
    const summary = summariseDay({
      began: { day: 3, choresDone: 5, balance: coins(400), rentPaidThroughDay: 0 },
      now: { day: 4, choresDone: 7, balance: coins(640), rentPaidThroughDay: 0 },
      cleanliness: 68,
      needs: { hunger: 44, energy: 61, hygiene: 52, social: 40, sanity: 70 },
      daysUntilRent: 4,
      mates: MATES,
      ledger: [],
    });
    expect(summary.day).toBe(3);
    expect(summary.choresDone).toBe(2);
    expect(summary.balanceStart).toBe(coins(400));
    expect(summary.balanceEnd).toBe(coins(640));
    expect(summary.lowestNeed).toBe('social');
    expect(summary.rentPaid).toBe(false);
    expect(summary.purseEarned).toBe(2 * PURSE.choreWage + PURSE.dayBonus);
    expect(summary.mates).toEqual(MATES);
  });

  it('pays no day bonus when the flat went grimy', () => {
    const summary = summariseDay({
      began: { day: 1, choresDone: 0, balance: 0, rentPaidThroughDay: 0 },
      now: { day: 2, choresDone: 0, balance: 0, rentPaidThroughDay: 0 },
      cleanliness: ECONOMY.grimyBelow - 1,
      needs: { hunger: 10, energy: 10, hygiene: 10, social: 10, sanity: 10 },
      daysUntilRent: 6,
      mates: [],
      ledger: [],
    });
    expect(summary.purseEarned).toBe(0);
  });

  it('notices the rent being settled during the day', () => {
    const summary = summariseDay({
      began: { day: 7, choresDone: 2, balance: coins(1300), rentPaidThroughDay: 0 },
      now: { day: 8, choresDone: 2, balance: coins(100), rentPaidThroughDay: 7 },
      cleanliness: 80,
      needs: { hunger: 50, energy: 50, hygiene: 50, social: 50, sanity: 50 },
      daysUntilRent: 7,
      mates: [],
      ledger: [],
    });
    expect(summary.rentPaid).toBe(true);
  });

  it('never reports negative chores if the counter is reset mid-day', () => {
    const summary = summariseDay({
      began: { day: 2, choresDone: 9, balance: 0, rentPaidThroughDay: 0 },
      now: { day: 3, choresDone: 0, balance: 0, rentPaidThroughDay: 0 },
      cleanliness: 50,
      needs: { hunger: 50, energy: 50, hygiene: 50, social: 50, sanity: 50 },
      daysUntilRent: 5,
      mates: [],
      ledger: [],
    });
    expect(summary.choresDone).toBe(0);
  });
});

describe('summariseWeek', () => {
  const day = (n: number, score: number, chores: number, rentPaid = false): DaySummary => ({
    day: n,
    score,
    grade: gradeFor(score).grade,
    line: gradeFor(score).line,
    choresDone: chores,
    cleanliness: 70,
    balanceStart: 0,
    balanceEnd: coins(100 * n),
    purseEarned: coins(50),
    rentPaid,
    daysUntilRent: 7 - n,
    lowestNeed: 'social',
    lowestNeedValue: 40,
    mates: [],
    ledger: [],
  });

  it('grades the week on the mean of its days and adds the totals up', () => {
    const week = summariseWeek([day(7, 80, 4, true), day(6, 60, 2), day(5, 40, 1)], 7);
    expect(week.score).toBe(60);
    expect(week.choresDone).toBe(7);
    expect(week.purseEarned).toBe(coins(150));
    expect(week.rentPaid).toBe(true);
    expect(week.best?.day).toBe(7);
    expect(week.days.map((d) => d.day)).toEqual([5, 6, 7]);
  });

  it('ignores days from an earlier lease', () => {
    const week = summariseWeek([day(8, 90, 4), day(1, 10, 0)], 14);
    expect(week.days).toHaveLength(1);
    expect(week.days[0]?.day).toBe(8);
  });

  it('survives a week with nothing finished in it', () => {
    const week = summariseWeek([], 7);
    expect(week.score).toBe(0);
    expect(week.best).toBeNull();
    expect(week.rentPaid).toBe(false);
  });
});

describe('endsLeaseWeek and adviceFor', () => {
  it('only rent day closes a lease', () => {
    expect(endsLeaseWeek(ECONOMY.rentEveryDays)).toBe(true);
    expect(endsLeaseWeek(ECONOMY.rentEveryDays * 2)).toBe(true);
    expect(endsLeaseWeek(1)).toBe(false);
    expect(endsLeaseWeek(0)).toBe(false);
  });

  it('names the weakest thing about a day, chores first', () => {
    const base = {
      day: 1,
      score: 50,
      grade: 'B' as const,
      line: '',
      choresDone: DAY_CHORE_TARGET,
      cleanliness: 90,
      balanceStart: 0,
      balanceEnd: ECONOMY.rentAmount,
      purseEarned: 0,
      rentPaid: false,
      daysUntilRent: 3,
      lowestNeed: 'social' as const,
      lowestNeedValue: 80,
      mates: [],
      ledger: [],
    };
    expect(adviceFor({ ...base, choresDone: 1 })).toBe('chores');
    expect(adviceFor({ ...base, cleanliness: 10 })).toBe('clean');
    expect(adviceFor({ ...base, lowestNeedValue: 5 })).toBe('need');
    expect(adviceFor({ ...base, balanceEnd: 0 })).toBe('rent');
    expect(adviceFor(base)).toBe('none');
  });
});

describe('the line that comes with a grade', () => {
  it('says the same grade a different way on consecutive days', () => {
    const first = gradeFor(70, 1);
    const second = gradeFor(70, 2);
    expect(first.grade).toBe('B');
    expect(second.grade).toBe('B');
    expect(first.line).not.toBe(second.line);
  });

  it('is steady for the same day, so a recap never rewrites itself', () => {
    expect(gradeFor(93, 5).line).toBe(gradeFor(93, 5).line);
  });
});

describe('dayTurned', () => {
  it('counts midnight passing', () => {
    expect(dayTurned({ day: 2, minuteOfDay: 1439 }, { day: 3, minuteOfDay: 0.4 })).toBe(true);
  });

  it('counts a night slept through to the morning', () => {
    expect(dayTurned({ day: 2, minuteOfDay: 23 * 60 }, { day: 3, minuteOfDay: 7 * 60 })).toBe(true);
  });

  it('never counts a save restored over the unset clock', () => {
    expect(dayTurned({ day: 1, minuteOfDay: 0 }, { day: 3, minuteOfDay: 14 * 60 })).toBe(false);
    expect(dayTurned({ day: 1, minuteOfDay: 0 }, { day: 2, minuteOfDay: 14 * 60 })).toBe(false);
  });

  it('never counts the same day', () => {
    expect(dayTurned({ day: 2, minuteOfDay: 600 }, { day: 2, minuteOfDay: 601 })).toBe(false);
  });
});
