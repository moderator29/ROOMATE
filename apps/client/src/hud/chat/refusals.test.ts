import { describe, expect, it } from 'vitest';
import { SOCIAL_REFUSALS } from '@roomate/shared';
import { ts } from '@roomate/content';
import { refusalLine } from './refusals.ts';

describe('every chat refusal reaches the player as words', () => {
  it('has a line for every code, for a typed line and for a voice note', () => {
    for (const code of SOCIAL_REFUSALS) {
      for (const of of ['chat', 'voice', 'say', 'gift'] as const) {
        const line = refusalLine({ of, code });
        expect(line, `${of}/${code}`).toBeTruthy();
        expect(line?.split(' ').length ?? 0).toBeLessThanOrEqual(12);
      }
    }
  });

  it('says why a gift did not go, in the words written for it', () => {
    expect(refusalLine({ of: 'gift', code: 'short' })).toBe(ts('give.short'));
    expect(refusalLine({ of: 'gift', code: 'not-near' })).toBe(ts('give.not.near'));
    expect(refusalLine({ of: 'gift', code: 'failed' })).toBe(ts('give.failed'));
  });
});
