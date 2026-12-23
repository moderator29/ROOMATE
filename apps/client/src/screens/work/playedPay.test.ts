import { beforeEach, describe, expect, it } from 'vitest';
import { GAME_KIT_COPY, shiftById } from '@roomate/content';
import { payLine, playedPayNow } from './playedPay.ts';
import { useWork } from './workStore.ts';

const PORTER = shiftById('hall-porter');
if (PORTER === undefined) throw new Error('no porter');
const left = { paid: 2, practice: 1 };

describe('what a played shift is for', () => {
  beforeEach(() => {
    useWork.getState().reset();
  });

  it('names the wage of the rank he has, and what is left of the day', () => {
    const known = payLine({ playedFor: 'paid', left }, PORTER, 5);
    expect(known).toBe('Pays 225. Paid shifts left today: 2');
    expect(payLine({ playedFor: 'paid', left }, PORTER, 0)).toContain('Pays 210');
  });

  it('promises practice half the experience and no figure for it', () => {
    const line = payLine({ playedFor: 'practice', left }, PORTER, 0);
    expect(line).toBe('Practice: half the experience. Left today: 1');
  });

  it('is cheerful about a run for the score, and says nothing of money', () => {
    const line = payLine({ playedFor: 'score-only', left }, PORTER, 0);
    expect(line).toBe(GAME_KIT_COPY.playedFor['score-only']);
    expect(line).not.toMatch(/pay|coin|wage|left|no /i);
  });

  it('counts today, and starts again tomorrow', () => {
    useWork.setState({ day: 3, shiftsToday: 1 });
    expect(playedPayNow(3).left.paid).toBe(1);
    expect(playedPayNow(4).left.paid).toBe(2);
  });
});
