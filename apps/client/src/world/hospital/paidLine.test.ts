import { describe, expect, it } from 'vitest';
import { MEND_COPY, coins } from '@roomate/content';
import { paidLine } from './paidLine.ts';

describe('what the desk says once it is paid', () => {
  it('names both shares when the flat covered some, and never calls it his alone', () => {
    const line = paidLine(coins(20), coins(120));
    expect(line).toContain('20');
    expect(line).toContain('120');
    expect(line).not.toBe(MEND_COPY.paidUp);
    expect(paidLine(coins(140), 0)).toBe(MEND_COPY.paidUp);
  });
});
