import { describe, expect, it } from 'vitest';
import { HOME_UNIT, SEED_DISTRICT } from '@roomate/content';
import { playTarget, targetKey } from './target.ts';

describe('playTarget', () => {
  it('plays the flat alone until there is a code or an invite', () => {
    expect(playTarget({ place: HOME_UNIT, flatCode: null, hosting: false })).toEqual({
      kind: 'none',
    });
    expect(playTarget({ place: HOME_UNIT, flatCode: null, hosting: true })).toEqual({
      kind: 'flat',
      code: null,
    });
    expect(playTarget({ place: HOME_UNIT, flatCode: 'BCDF', hosting: false })).toEqual({
      kind: 'flat',
      code: 'BCDF',
    });
  });

  it('shares the street with everyone on it, code or not', () => {
    const street = playTarget({ place: SEED_DISTRICT, flatCode: 'BCDF', hosting: true });
    expect(street).toEqual({ kind: 'place', area: SEED_DISTRICT });
    expect(targetKey(street)).toBe(`place:${SEED_DISTRICT}`);
  });

  it('opens nothing for a place nobody shares', () => {
    expect(playTarget({ place: 'nowhere/at-all', flatCode: null, hosting: false })).toEqual({
      kind: 'none',
    });
  });
});
