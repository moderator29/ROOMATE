import { describe, expect, it } from 'vitest';
import { handsAt } from './handsAt.ts';

const quarter = Math.PI / 2;

describe('the mill clock', () => {
  it('points both hands at twelve at noon and at midnight', () => {
    expect(handsAt(12 * 60)).toEqual({ hour: 0, minute: 0 });
    expect(handsAt(0)).toEqual({ hour: 0, minute: 0 });
  });

  it('tells a quarter past three, morning and afternoon alike', () => {
    for (const at of [3 * 60 + 15, 15 * 60 + 15]) {
      const { hour, minute } = handsAt(at);
      expect(minute).toBeCloseTo(quarter);
      expect(hour).toBeCloseTo(quarter + quarter / 12);
    }
  });
});
