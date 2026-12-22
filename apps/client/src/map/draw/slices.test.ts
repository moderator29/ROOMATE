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
    while (
      !paintUntil(slices, { until: time + 2, now: () => (time += 1), settle: () => undefined })
    )
      frames += 1;
    expect(cut).toEqual(whole);
    expect(frames).toBeGreaterThan(3);
  });

  it('is settled before the clock is read, and when it is done', () => {
    const said: string[] = [];
    const slices = strokes(8, []);
    const spend = {
      until: 1,
      now: () => {
        said.push('clock');
        return 2;
      },
      settle: () => {
        said.push('settled');
      },
    };
    expect(paintUntil(slices, spend)).toBe(false);
    expect(paintUntil(slices, spend)).toBe(true);
    expect(said).toEqual(['settled', 'clock', 'settled']);
  });
});
