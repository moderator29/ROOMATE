import { describe, expect, it } from 'vitest';
import { RENDER_QUALITY } from '@roomate/content';
import { FRESH_QUALITY, nextQuality, type QualityState } from './qualitySteps.ts';

const LADDER = RENDER_QUALITY.handheldLadder;
const RUNGS = LADDER.length;

/** Play for so many seconds on a device that runs at `fps(state)`. */
function play(
  seconds: number,
  fps: (state: QualityState) => number,
  from: QualityState = FRESH_QUALITY,
  start = 10_000,
): QualityState {
  let state = from;
  for (let s = 0; s < seconds; s += 1) {
    state = nextQuality(state, fps(state), start + s * 1000, LADDER);
  }
  return state;
}

describe('what is given up when frames are slow', () => {
  it('gives up nothing on a phone that keeps up', () => {
    expect(play(120, () => 60)).toEqual(FRESH_QUALITY);
  });

  it('stops at the rung that is fast enough', () => {
    const state = play(60, (s) => [22, 45, 60][s.step] ?? 60);
    expect(state.step).toBe(1);
    expect(state.strained).toBe(false);
  });

  it('goes straight to the rung that could be enough, in one second', () => {
    expect(play(1, () => 18).step).toBe(RUNGS - 1);
    expect(play(1, () => 30).step).toBe(1);
  });

  it('never draws under one pixel a point', () => {
    expect(Math.min(...LADDER, ...RENDER_QUALITY.ladder)).toBe(1);
    for (const fps of [1, 5, 12, 20, 26, 34])
      for (let s = 1; s < 60; s += 1)
        expect(LADDER[play(s, () => fps).step]).toBeGreaterThanOrEqual(1);
  });

  it('keeps the sharp picture on a phone whose frame rate is capped at 30', () => {
    const state = play(120, () => 30);
    expect(state.step).toBe(0);
    expect(state.pixelsMatter).toBe(false);
    expect(state.strained).toBe(false);
    expect(state.struggling).toBe(false);
  });

  it('thins the scene, then asks for a lower tier, where pixels do not help', () => {
    const soon = play(20, () => 18);
    expect(soon.step).toBe(0);
    expect(soon.strained).toBe(true);
    expect(soon.struggling).toBe(false);
    expect(play(40, () => 18).struggling).toBe(true);
  });

  it('stays at the bottom rung where pixels helped but not enough', () => {
    const state = play(60, (s) => [12, 16, 22][s.step] ?? 22);
    expect(state.step).toBe(RUNGS - 1);
    expect(state.struggling).toBe(true);
  });

  it('does not count a stall as a slow phone', () => {
    const loading = play(4, () => 5);
    const after = play(120, () => 60, loading, 20_000);
    expect(after.step).toBe(0);
    expect(after.strained).toBe(false);
  });
});
