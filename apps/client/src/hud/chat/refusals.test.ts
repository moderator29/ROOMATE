import { describe, expect, it } from 'vitest';
import { SOCIAL_REFUSALS } from '@roomate/shared';
import { refusalLine } from './refusals.ts';

describe('every chat refusal reaches the player as words', () => {
  it('has a line for every code, for a typed line and for a voice note', () => {
    for (const code of SOCIAL_REFUSALS) {
      for (const of of ['chat', 'voice', 'say'] as const) {
        const line = refusalLine({ of, code });
        expect(line, `${of}/${code}`).toBeTruthy();
        expect(line?.split(' ').length ?? 0).toBeLessThanOrEqual(12);
      }
    }
  });

  it('leaves the coins to the sheet that sends them', () => {
    expect(refusalLine({ of: 'gift', code: 'short' })).toBeNull();
  });
});
