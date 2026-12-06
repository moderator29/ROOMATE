import { describe, expect, it } from 'vitest';
import {
  advanceJourney,
  canCancel,
  journeyProgress,
  minutesLeft,
  planJourney,
  startJourney,
  type JourneyPlan,
} from './journey.js';

const HOME = 'mainland/riverside/market-row/block-a/number-14/f3/flat-3b';
const HALL = 'mainland/riverside/market-row/block-b/market-hall';

const CAB: JourneyPlan = { to: HALL, modeId: 'cab', coins: 4400, minutes: 6.2, distanceM: 820 };
const WALK: JourneyPlan = { to: HALL, modeId: 'walk', coins: 0, minutes: 10.7, distanceM: 820 };

function terms(plan: JourneyPlan, balanceMinor: number) {
  return { from: HOME, plan, reachable: true, offered: true, balanceMinor };
}

describe('starting a journey', () => {
  it('refuses a journey to where the player already is', () => {
    const started = startJourney(terms({ ...CAB, to: HOME }, 100_000));
    expect(started).toEqual({ ok: false, reason: 'same-place' });
  });

  it('refuses a place that is not somewhere to go', () => {
    const started = startJourney({ ...terms(CAB, 100_000), reachable: false });
    expect(started).toEqual({ ok: false, reason: 'unreachable' });
  });

  it('refuses a mode that does not serve the journey', () => {
    const started = startJourney({ ...terms(CAB, 100_000), offered: false });
    expect(started).toEqual({ ok: false, reason: 'not-offered' });
  });

  it('refuses a fare the purse cannot take', () => {
    expect(startJourney(terms(CAB, 4399))).toEqual({ ok: false, reason: 'cannot-afford' });
  });

  it('allows a fare the purse can take exactly', () => {
    const started = startJourney(terms(CAB, 4400));
    expect(started.ok).toBe(true);
  });

  it('walking is free, so an empty purse still walks', () => {
    const started = startJourney(terms(WALK, 0));
    expect(started.ok).toBe(true);
  });

  it('starts travelling, having spent no minutes yet', () => {
    const started = startJourney(terms(CAB, 100_000));
    if (!started.ok) throw new Error('expected a journey');
    expect(started.journey.phase).toBe('travelling');
    expect(started.journey.elapsedMinutes).toBe(0);
    expect(started.journey.from).toBe(HOME);
    expect(minutesLeft(started.journey)).toBeCloseTo(6.2, 6);
  });

  it('a journey of no minutes has already arrived', () => {
    const started = startJourney(terms({ ...CAB, minutes: 0 }, 100_000));
    if (!started.ok) throw new Error('expected a journey');
    expect(started.journey.phase).toBe('arrived');
    expect(journeyProgress(started.journey)).toBe(1);
  });
});

describe('travelling', () => {
  const started = startJourney(terms(CAB, 100_000));
  if (!started.ok) throw new Error('expected a journey');
  const journey = started.journey;

  it('counts the minutes down and never past the end', () => {
    const part = advanceJourney(journey, 2);
    expect(minutesLeft(part)).toBeCloseTo(4.2, 6);
    expect(part.phase).toBe('travelling');
    const over = advanceJourney(part, 99);
    expect(over.elapsedMinutes).toBe(6.2);
    expect(minutesLeft(over)).toBe(0);
    expect(over.phase).toBe('arrived');
  });

  it('never runs backwards', () => {
    const part = advanceJourney(journey, 3);
    expect(advanceJourney(part, -5).elapsedMinutes).toBe(3);
  });

  it('is pure: the same step twice gives the same answer', () => {
    expect(advanceJourney(journey, 1.5)).toEqual(advanceJourney(journey, 1.5));
    expect(journey.elapsedMinutes).toBe(0);
  });

  it('stops moving once it has arrived', () => {
    const done = advanceJourney(journey, 99);
    expect(advanceJourney(done, 10)).toBe(done);
  });

  it('reports progress as a fraction of the plan', () => {
    expect(journeyProgress(advanceJourney(journey, 3.1))).toBeCloseTo(0.5, 6);
  });

  it('cannot be cancelled once it has left', () => {
    expect(canCancel(journey)).toBe(false);
    expect(canCancel(advanceJourney(journey, 1))).toBe(false);
  });
});

describe('before departure', () => {
  it('is free to drop, because nothing has been charged', () => {
    const held = planJourney(HOME, CAB);
    expect(held.phase).toBe('leaving');
    expect(held.elapsedMinutes).toBe(0);
    expect(canCancel(held)).toBe(true);
  });
});
