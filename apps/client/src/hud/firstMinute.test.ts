import { describe, expect, it } from 'vitest';
import { HUD_FIRST_MINUTE } from '@roomate/content';
import { FLAT_STEPS } from '../state/welcomeSteps.ts';
import { HUD_PARTS, partsToCome } from './firstMinute.ts';

describe('the first minute of the HUD', () => {
  it('starts a new player with the stick and the way out alone', () => {
    expect(partsToCome('move', 0)).toEqual(HUD_PARTS);
  });

  it('gives a player with no tour all of it at once', () => {
    expect(partsToCome(null, 0)).toEqual([]);
  });

  it('brings in one part or more at every step, and never takes one back', () => {
    const left = FLAT_STEPS.map(({ id }) => partsToCome(id, 0).length);
    for (let i = 1; i < left.length; i += 1) {
      expect(left[i]).toBeLessThanOrEqual(left[i - 1] ?? 0);
    }
    expect(left.at(-1)).toBe(0);
  });

  it('keeps nothing back from a player who never does a step', () => {
    const times = HUD_PARTS.map((part) => HUD_FIRST_MINUTE[part]);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(partsToCome('move', HUD_FIRST_MINUTE.act)).not.toContain('act');
    expect(partsToCome('move', HUD_FIRST_MINUTE.all)).toEqual([]);
  });
});
