import { describe, expect, it } from 'vitest';
import { paintAll, paintUntil, type Slices } from './slices.ts';

function* strokes(count: number, drawn: number[]): Slices {
  for (let k = 0; k < count; k += 1) {
    drawn.push(k);
    yield;
  }
}

describe('a painting in slices', () => {
  it('draws every stroke once, in order, however it is cut up', () => {
    const whole: number[] = [];
    paintAll(strokes(50, whole));
    const cut: number[] = [];
    const slices = strokes(50, cut);
    let time = 0;
    let frames = 1;
    while (!paintUntil(slices, time + 2, () => (time += 1))) frames += 1;
    expect(cut).toEqual(whole);
    expect(frames).toBeGreaterThan(3);
  });

  it('always gets on with it, however late the frame already is', () => {
    const drawn: number[] = [];
    const slices = strokes(3, drawn);
    expect(paintUntil(slices, 0, () => 99)).toBe(false);
    expect(drawn).toEqual([0]);
  });
});
