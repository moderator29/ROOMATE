/**
 * A played shift, through the real store: how well it was played moves no
 * coin, no experience and no counter.
 */

import { describe, expect, it } from 'vitest';
import { beatsForShift } from '@roomate/sim';
import { shiftById, type BeatGrade } from '@roomate/content';
import { useProfile } from '../../state/profile.ts';
import { useJar } from '../../state/jar.ts';
import { useWork } from './workStore.ts';

interface After {
  readonly coins: number;
  readonly xp: number;
  readonly coinsEarned: number;
  readonly standing: number;
  readonly shifts: number;
}

/** Work one porter's shift from a clean save, every van graded the same. */
function work(grade: BeatGrade): After {
  const shift = shiftById('hall-porter');
  if (shift === undefined) throw new Error('the work tables lost the hall porter');
  useJar.getState().reset();
  useProfile.getState().reset();
  useWork.getState().reset();
  const before = useProfile.getState();
  useWork.setState({
    run: {
      shiftId: shift.id,
      beats: beatsForShift(shift, 1),
      at: 0,
      grades: [],
      reply: null,
      minutesLate: 0,
      rostered: false,
    },
  });
  useWork.getState().playedShift([grade, grade, grade]);
  const profile = useProfile.getState();
  return {
    coins: profile.coinsMinor - before.coinsMinor,
    xp: profile.xp - before.xp,
    coinsEarned: profile.stats.coinsEarnedMinor - before.stats.coinsEarnedMinor,
    standing: useWork.getState().siteShifts[shift.placeId] ?? 0,
    shifts: useWork.getState().shiftsToday,
  };
}

describe('a played shift', () => {
  it('settles a perfect run and a terrible run alike', () => {
    const best = work('good');
    const worst = work('poor');
    expect(best).toEqual(worst);
    const shift = shiftById('hall-porter');
    expect(best.coins).toBe(shift?.payMinor);
    expect(best.xp).toBe(shift?.xp);
    expect(best.coinsEarned).toBe(shift?.payMinor);
    expect(best.standing).toBe(1);
  });

  it('settles once, however often it is asked', () => {
    work('good');
    const coins = useProfile.getState().coinsMinor;
    useWork.getState().playedShift(['good', 'good', 'good']);
    expect(useProfile.getState().coinsMinor).toBe(coins);
    expect(useWork.getState().shiftsToday).toBe(1);
  });
});
