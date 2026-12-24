import { describe, expect, it } from 'vitest';
import { RENDER_QUALITY } from '@roomate/content';
import { freshQuality, nextQuality, type QualityState } from './qualitySteps.ts';

const LADDER = RENDER_QUALITY.handheldLadder;
const HOME = RENDER_QUALITY.startStep.handheld;
const BOTTOM = LADDER.length - 1;
const FRESH = freshQuality(HOME);

/** Play for so many seconds on a device that runs at `fps(state)`; every change is noted. */
function watch(
  seconds: number,
  fps: (state: QualityState, second: number) => number,
  from: QualityState = FRESH,
  start = 10_000,
): { readonly state: QualityState; readonly changes: readonly number[] } {
  let state = from;
  const changes: number[] = [];
  for (let s = 0; s < seconds; s += 1) {
    const next = nextQuality(state, fps(state, s), start + s * 1000, LADDER);
    if (next.step !== state.step) changes.push(s);
    state = next;
  }
  return { state, changes };
}
const play = (...args: Parameters<typeof watch>): QualityState => watch(...args).state;

describe('what is given up when frames are slow', () => {
  it('starts a phone at one and a half, and stays there while it keeps up', () => {
    expect(LADDER[FRESH.step]).toBe(1.5);
    expect(watch(600, () => 45).changes).toEqual([]);
    expect(watch(600, () => 30).changes).toEqual([]);
  });

  it('gives up nothing for one slow second', () => {
    expect(watch(120, (_, s) => (s % 10 === 0 ? 8 : 48)).changes).toEqual([]);
  });

  it('goes straight to the rung that could be enough, in two seconds', () => {
    expect(play(2, () => 14).step).toBe(BOTTOM);
    expect(play(2, () => 25).step).toBe(HOME + 1);
  });

  it('never draws under one pixel a point', () => {
    expect(Math.min(...LADDER, ...RENDER_QUALITY.ladder)).toBe(1);
    for (const fps of [1, 5, 12, 20, 26, 34])
      expect(LADDER[play(60, () => fps).step]).toBeGreaterThanOrEqual(1);
  });

  it('brings the picture back where pixels made nothing faster, then thins the scene', () => {
    const state = play(20, () => 18);
    expect(state.step).toBe(HOME);
    expect(state.pixelsMatter).toBe(false);
    expect(state.strained).toBe(true);
    expect(state.struggling).toBe(false);
    expect(play(40, () => 18).struggling).toBe(true);
  });

  it('stays at the bottom rung where pixels helped but not enough', () => {
    const state = play(60, (s) => [9, 12, 16, 22][s.step] ?? 22);
    expect(state.step).toBe(BOTTOM);
    expect(state.struggling).toBe(true);
  });

  it('does not count a stall as a slow phone', () => {
    const after = play(
      120,
      () => 50.5,
      play(4, () => 5),
      20_000,
    );
    expect(after.step).toBe(HOME);
    expect(after.strained).toBe(false);
  });
});

describe('what is given back when there is room', () => {
  it('climbs to two after a long steady spell at full speed, and stays', () => {
    const { state, changes } = watch(600, () => 60);
    expect(LADDER[state.step]).toBe(2);
    expect(changes).toEqual([20]);
  });

  it('tries two once on a phone that cannot hold it, and never again', () => {
    const { state, changes } = watch(1200, (s) => (LADDER[s.step] === 2 ? 26 : 60));
    expect(LADDER[state.step]).toBe(1.5);
    expect(changes).toHaveLength(2);
  });

  it('never see-saws: a few changes in twenty minutes, and never two within four seconds', () => {
    for (const full of [20, 26, 34, 42, 55, 70, 90, 140]) {
      /* Every shape of phone: speed by the number of points, never past the screen's sixty. */
      const speed = (s: QualityState, at: number): number =>
        Math.min(60, (full * 2.25) / (LADDER[s.step] ?? 1) ** 2) - (at % 7 === 0 ? 4 : 0);
      const { changes } = watch(1200, speed);
      expect(changes.length).toBeLessThanOrEqual(4);
      for (let i = 1; i < changes.length; i += 1)
        expect((changes[i] ?? 0) - (changes[i - 1] ?? 0)).toBeGreaterThanOrEqual(4);
    }
  });
});
