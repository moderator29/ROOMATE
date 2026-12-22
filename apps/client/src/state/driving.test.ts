import { describe, expect, it } from 'vitest';
import { COURTESY_CAR } from '@roomate/content';
import { parseLeft, stillThere } from './driving.ts';

const AT = { x: 12, z: -3, facing: 1, day: 4 };

describe('where a car was left', () => {
  it('reads back what was kept, and nothing out of a spoiled record', () => {
    expect(parseLeft({ 'car-1': AT })).toEqual({ 'car-1': AT });
    expect(parseLeft({ 'car-1': { x: 'here' } })).toEqual({});
    expect(parseLeft(null)).toEqual({});
  });

  it('keeps his own car there for good, and takes the lent one home the next day', () => {
    expect(stillThere('car-1', AT, 9)).toBe(true);
    expect(stillThere(COURTESY_CAR.id, AT, 4)).toBe(true);
    expect(stillThere(COURTESY_CAR.id, AT, 5)).toBe(false);
  });
});
