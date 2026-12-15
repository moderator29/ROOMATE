import { describe, expect, it } from 'vitest';
import { winterShift, winterSky } from './light.ts';

describe('the winter light', () => {
  it('leaves the morning on the clock', () => {
    expect(winterShift(8)).toBe(0);
    expect(winterSky({ hour: 9, night: 0 })).toEqual({ hour: 9, night: 0 });
  });

  it('makes half past five a lit blue dusk', () => {
    const sky = winterSky({ hour: 17.6, night: 0 });
    expect(sky.hour).toBeGreaterThan(19.8);
    expect(sky.night).toBeGreaterThan(0.9);
  });

  it('never runs the light backwards through the evening', () => {
    let last = -1;
    for (let h = 0; h < 24; h += 0.05) {
      const at = h + winterShift(h);
      expect(at).toBeGreaterThanOrEqual(last);
      last = at;
    }
  });
});
