import { describe, expect, it } from 'vitest';
import { tierFor } from './graphicsTier.ts';

const PHONE = { coarse: true, shortSide: 390 };
const DESK = { coarse: false, shortSide: 900 };

describe('the graphics tier', () => {
  it('follows the player when they have chosen', () => {
    expect(tierFor('low', DESK)).toBe('low');
    expect(tierFor('medium', DESK)).toBe('mid');
    expect(tierFor('high', PHONE)).toBe('high');
  });

  it('draws a phone at mid and anything bigger at high on auto', () => {
    expect(tierFor('auto', PHONE)).toBe('mid');
    expect(tierFor('auto', DESK)).toBe('high');
    expect(tierFor('auto', { coarse: true, shortSide: 820 })).toBe('high');
  });

  it('draws one tier down on a device that could not keep up, unless the player chose', () => {
    expect(tierFor('auto', PHONE, true)).toBe('low');
    expect(tierFor('auto', DESK, true)).toBe('mid');
    expect(tierFor('high', PHONE, true)).toBe('high');
  });
});
