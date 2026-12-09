import { describe, expect, it } from 'vitest';
import {
  ASPIRATIONS,
  DEFAULT_ASPIRATION_ID,
  JOURNEY_ACHIEVEMENT_IDS,
  LEASE,
  aspiration,
  coins,
} from '@roomate/content';
import { achievementTally, aspirationProgress, journeySummary, leaseProgress } from './journey.js';

const SUCCESS = aspiration(DEFAULT_ASPIRATION_ID);
if (!SUCCESS) throw new Error('The default aspiration is content, and it has to be there.');

const NOTHING: Readonly<Record<string, number>> = {};

describe('the lease bar', () => {
  it('reads day one of thirty on move-in day', () => {
    const lease = leaseProgress(1);
    expect(lease.day).toBe(1);
    expect(lease.total).toBe(LEASE.days);
    expect(lease.left).toBe(LEASE.days - 1);
  });

  it('matches the board at day seven', () => {
    const lease = leaseProgress(7, 30);
    expect(lease.fraction).toBeCloseTo(7 / 30);
  });

  it('never runs past the end of the lease, or before the start', () => {
    expect(leaseProgress(400).day).toBe(LEASE.days);
    expect(leaseProgress(0).day).toBe(1);
    expect(leaseProgress(-5).fraction).toBeGreaterThan(0);
  });
});

describe('aspiration progress', () => {
  it('starts at nothing and points at the first rung', () => {
    const progress = aspirationProgress(SUCCESS, NOTHING);
    expect(progress.done).toBe(0);
    expect(progress.complete).toBe(false);
    expect(progress.next?.step.id).toBe(SUCCESS.steps[0].id);
  });

  it('keeps the rungs in the order they were written', () => {
    const progress = aspirationProgress(SUCCESS, { rentPaid: 4 });
    expect(progress.steps.map((entry) => entry.step.id)).toEqual(
      SUCCESS.steps.map((step) => step.id),
    );
  });

  it('counts a rung passed when the counter reaches it', () => {
    const progress = aspirationProgress(SUCCESS, { rentPaid: 1 });
    expect(progress.done).toBe(1);
    expect(progress.next?.step.id).toBe('earned');
  });

  it('fills the bar under a rung that is part way there', () => {
    const progress = aspirationProgress(SUCCESS, { coinsEarned: coins(1_000) });
    const earned = progress.steps.find((entry) => entry.step.id === 'earned');
    expect(earned?.fraction).toBeCloseTo(0.5);
    expect(earned?.done).toBe(false);
  });

  it('finishes when every rung is passed', () => {
    const progress = aspirationProgress(SUCCESS, {
      rentPaid: 4,
      coinsEarned: coins(2_000),
      stashMinor: coins(1_000),
      daysSurvived: 30,
    });
    expect(progress.complete).toBe(true);
    expect(progress.fraction).toBe(1);
    expect(progress.next).toBeUndefined();
  });

  it('works for every aspiration in content', () => {
    for (const def of ASPIRATIONS) {
      expect(aspirationProgress(def, NOTHING).total).toBe(def.steps.length);
    }
  });
});

describe('the achievement tally', () => {
  it('counts none of ten on a fresh raccoon', () => {
    const tally = achievementTally(NOTHING);
    expect(tally).toMatchObject({ done: 0, total: 10 });
    expect(tally.latest).toBeUndefined();
  });

  it('counts the two the first day buys', () => {
    const tally = achievementTally({ daysSurvived: 1, choresDone: 1 });
    expect(tally.done).toBe(2);
    expect(tally.fraction).toBeCloseTo(0.2);
  });

  it('names the hardest one passed', () => {
    const tally = achievementTally({ choresDone: 10, daysSurvived: 1 });
    expect(tally.latest?.id).toBe('ten-chores');
  });

  it('counts only the ten the card names', () => {
    const everything: Record<string, number> = {
      daysSurvived: 1_000,
      choresDone: 1_000,
      rentPaid: 1_000,
      coinsEarned: coins(100_000),
      stashMinor: coins(100_000),
      itemsOwned: 1_000,
      coinsSent: coins(100_000),
      level: 100,
    };
    expect(achievementTally(everything).done).toBe(JOURNEY_ACHIEVEMENT_IDS.length);
  });
});

describe('the whole card', () => {
  it('answers every part of it from one call', () => {
    const summary = journeySummary({
      day: 7,
      meters: { health: 70, hunger: 45, sanity: 80 },
      aspiration: SUCCESS,
      counters: { daysSurvived: 7, choresDone: 1, rentPaid: 1 },
    });
    expect(summary.lease.day).toBe(7);
    expect(summary.lease.total).toBe(30);
    expect(summary.meters.hunger).toBe(45);
    expect(summary.aspiration.done).toBe(1);
    expect(summary.achievements.done).toBe(4);
  });
});
