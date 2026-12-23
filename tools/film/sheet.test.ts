import { describe, expect, it } from 'vitest';
import { lookedAt } from './sheet.ts';

describe('the frames a take is judged by', () => {
  it('are every sixth, and always the last', () => {
    expect(lookedAt(20)).toEqual([0, 6, 12, 18, 19]);
    expect(lookedAt(19)).toEqual([0, 6, 12, 18]);
  });
});
