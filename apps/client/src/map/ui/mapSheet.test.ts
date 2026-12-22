import { describe, expect, it } from 'vitest';
import { restFor, sheetSizes } from './MapSheet.tsx';
import { speedOf } from './useMapGestures.ts';

const SIZES = sheetSizes(844, 150, 64);

describe('the sheet', () => {
  it('has three rests, each taller than the last, and leaves the map in view at a peek', () => {
    expect(SIZES.peek).toBe(150);
    expect(SIZES.half).toBeGreaterThan(SIZES.peek);
    expect(SIZES.full).toBeGreaterThan(SIZES.half);
    expect(SIZES.peek / 844).toBeLessThan(0.25);
  });

  it('goes the way it is flicked and settles where it is left', () => {
    expect(restFor(200, 0.9, 'peek', SIZES)).toBe('half');
    expect(restFor(700, -0.9, 'full', SIZES)).toBe('half');
    expect(restFor(160, -0.9, 'peek', SIZES)).toBe('peek');
    expect(restFor(SIZES.half + 20, 0, 'peek', SIZES)).toBe('half');
    expect(restFor(SIZES.full - 20, 0.1, 'half', SIZES)).toBe('full');
  });
});

describe('a throw', () => {
  it('is as fast as the last moments of the drag, and a pause is a stop', () => {
    const drag = [0, 20, 40, 60].map((at) => ({ at, x: at * 0.5, y: 0 }));
    expect(speedOf(drag, 62).vx).toBeCloseTo(0.5);
    expect(speedOf(drag, 400)).toEqual({ vx: 0, vy: 0 });
  });

  it('is not lost on a phone whose moves come 65 ms apart', () => {
    const slow = [0, 65, 130].map((at) => ({ at, x: at * 0.5, y: 0 }));
    expect(speedOf(slow, 165).vx).toBeCloseTo(0.5);
  });

  it('stops half way at its last line when it has little to say', () => {
    const short = sheetSizes(844, 110, 64, 210);
    expect(short.half).toBe(320);
    expect(sheetSizes(844, 110, 64, 2000).half).toBe(sheetSizes(844, 110, 64).half);
  });
});
