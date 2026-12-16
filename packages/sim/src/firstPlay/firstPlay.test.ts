import { describe, expect, it } from 'vitest';
import {
  DAILY_GAGS,
  DAILY_STREAK,
  EXPRESSIONS,
  FIRST_SESSION_BEATS,
  type FirstSessionDeed,
} from '@roomate/content';
import { firstSessionBeat } from './beats.js';
import { dailyGag } from './dailyGag.js';
import { returnHook } from './returnHook.js';

describe('the first 15 minutes', () => {
  it('lands a laugh in 30 s, a win by 2 min, a roommate gag by 5 min, and ends inside 15', () => {
    const by = (id: string): number =>
      FIRST_SESSION_BEATS.find((beat) => beat.id === id)?.bySeconds ?? Infinity;
    expect(by('hook')).toBeLessThanOrEqual(30);
    expect(by('quick-win')).toBeLessThanOrEqual(120);
    expect(by('roommate-gag')).toBeLessThanOrEqual(300);
    expect(by('invite')).toBeLessThanOrEqual(900);
    const times = FIRST_SESSION_BEATS.map((beat) => beat.bySeconds);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('puts the invite after the player has laughed and won', () => {
    const order = FIRST_SESSION_BEATS.map((beat) => beat.id);
    expect(order.indexOf('invite')).toBeGreaterThan(order.indexOf('quick-win'));
    expect(order.indexOf('invite')).toBeGreaterThan(order.indexOf('prank-back'));
  });

  it('is due in order, flags a late beat, and skips what is already done', () => {
    const done = new Set<FirstSessionDeed>();
    expect(firstSessionBeat(5, done)).toEqual({ beat: FIRST_SESSION_BEATS[0], late: false });
    done.add('saw-opening');
    expect(firstSessionBeat(200, done)?.beat.id).toBe('quick-win');
    expect(firstSessionBeat(200, done)?.late).toBe(true);
    /* Pranked back before the gag on him: the gag is still due, the prank is not asked again. */
    done.add('chore-done');
    done.add('pranked');
    expect(firstSessionBeat(250, done)?.beat.id).toBe('roommate-gag');
    for (const beat of FIRST_SESSION_BEATS) done.add(beat.doneBy);
    expect(firstSessionBeat(2000, done)).toBeNull();
  });
});

describe('the daily gag', () => {
  it('is the same for the same flat and day, and never the same two days running', () => {
    for (const seed of [1, 42, 99991, 0x7fffffff]) {
      expect(dailyGag(seed, 400)).toBe(dailyGag(seed, 400));
      for (let day = 1; day < 120; day += 1) {
        expect(dailyGag(seed, day).id).not.toBe(dailyGag(seed, day - 1).id);
      }
    }
  });

  it('uses the whole set over a season', () => {
    const seen = new Set<string>();
    for (let day = 0; day < 90; day += 1) seen.add(dailyGag(7, day).id);
    expect(seen.size).toBe(DAILY_GAGS.length);
  });

  it('keeps each line short and its face a real expression', () => {
    for (const gag of DAILY_GAGS) {
      expect(gag.line.split(/\s+/).length).toBeLessThanOrEqual(12);
      expect(EXPRESSIONS).toContain(gag.face);
    }
    expect(new Set(DAILY_GAGS.map((gag) => gag.id)).size).toBe(DAILY_GAGS.length);
  });
});

describe('the reason to come back', () => {
  const quiet = { prankWaiting: false, rentDueInDays: null, streak: 0, keptToday: false };

  it('puts a friend’s prank first', () => {
    expect(returnHook({ ...quiet, prankWaiting: true, rentDueInDays: 0 }).id).toBe('prank-waiting');
  });

  it('names rent only when it really is close', () => {
    expect(returnHook({ ...quiet, rentDueInDays: 1 })).toEqual({ id: 'rent-soon', value: 1 });
    expect(returnHook({ ...quiet, rentDueInDays: 6 }).id).toBe('daily-gag');
  });

  it('names a real streak milestone or a streak worth saving', () => {
    const milestone = DAILY_STREAK.milestones[0]?.days ?? 3;
    expect(returnHook({ ...quiet, streak: milestone - 1, keptToday: true })).toEqual({
      id: 'streak',
      value: milestone,
    });
    expect(returnHook({ ...quiet, streak: 1, keptToday: true }).id).toBe('daily-gag');
  });

  it('always has tomorrow’s gag to fall back on', () => {
    expect(returnHook(quiet).id).toBe('daily-gag');
  });
});
