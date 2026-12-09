import { describe, expect, it } from 'vitest';
import { CAST } from '@roomate/content';
import { castMark, type StandingInput } from './standing.js';

const KNOWN: StandingInput = {
  met: true,
  energy: 60,
  grievances: 0,
  fondnesses: 0,
  warmth: 10,
};

describe('castMark', () => {
  it('draws a stranger as a question', () => {
    expect(castMark({ ...KNOWN, met: false })).toBe('question');
  });

  it('draws a raccoon who is out cold as asleep, met or not', () => {
    expect(castMark({ ...KNOWN, energy: CAST.asleepEnergyUnder - 1 })).toBe('zzz');
    expect(castMark({ ...KNOWN, met: false, energy: 0 })).toBe('zzz');
  });

  it('wakes on the threshold itself, so the mark does not flicker', () => {
    expect(castMark({ ...KNOWN, energy: CAST.asleepEnergyUnder })).not.toBe('zzz');
  });

  it('puts a live grievance above a fond memory', () => {
    expect(castMark({ ...KNOWN, grievances: 2, fondnesses: 1 })).toBe('alert');
  });

  it('warms up once the fond memories outnumber the grievances', () => {
    expect(castMark({ ...KNOWN, grievances: 1, fondnesses: 2 })).toBe('heart');
  });

  it('counts banked warmth even with nothing remembered', () => {
    expect(castMark({ ...KNOWN, warmth: CAST.warmEnough })).toBe('heart');
    expect(castMark({ ...KNOWN, warmth: CAST.warmEnough - 1 })).toBe('question');
  });
});
