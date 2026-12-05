import { describe, expect, it } from 'vitest';
import { getRoommate } from '@roomate/content';
import { createClock } from '../clock/clock.js';
import { bandCovers, crossedBand, scheduleBias } from './schedule.js';

describe('schedule bands', () => {
  it('covers an ordinary band and a band that wraps past midnight', () => {
    expect(bandCovers({ fromHour: 8, toHour: 13, bias: {} }, 9)).toBe(true);
    expect(bandCovers({ fromHour: 8, toHour: 13, bias: {} }, 13)).toBe(false);
    expect(bandCovers({ fromHour: 22, toHour: 6, bias: {} }, 23)).toBe(true);
    expect(bandCovers({ fromHour: 22, toHour: 6, bias: {} }, 3)).toBe(true);
    expect(bandCovers({ fromHour: 22, toHour: 6, bias: {} }, 7)).toBe(false);
  });

  it('keeps the three roommates on different hours', () => {
    const night = createClock(1, 23);
    const boss = getRoommate('boss');
    const freeloader = getRoommate('freeloader');

    // At eleven at night the Boss is in bed and the Freeloader is awake.
    expect(scheduleBias(boss, night, 'sleep')).toBeGreaterThan(1.5);
    expect(scheduleBias(freeloader, night, 'fun')).toBeGreaterThan(1.5);
    expect(scheduleBias(freeloader, night, 'sleep')).toBeLessThan(1);

    const nine = createClock(1, 9);
    expect(scheduleBias(boss, nine, 'work')).toBeGreaterThan(1.5);
    expect(scheduleBias(freeloader, nine, 'sleep')).toBeGreaterThan(1.5);
  });

  it('reports a band boundary as a decision point', () => {
    const boss = getRoommate('boss');
    expect(crossedBand(boss, createClock(1, 11), createClock(1, 12))).toBe(true);
    expect(crossedBand(boss, createClock(1, 9), createClock(1, 10))).toBe(false);
  });
});
