import { describe, expect, it } from 'vitest';
import { CAMERA_FOREGROUND } from '@roomate/content';
import {
  foregroundOpacity,
  keepForeground,
  stepForegroundFade,
  watchForeground,
} from './foregroundFade.ts';

/* The lens 3.7 m south of him and 2.5 m up, looking north at a raccoon at the origin. */
const EYE = [0, 2.5, 3.7] as const;
const FOCUS = [0, 1.15, 0] as const;
const chair = { reach: 0.35, top: 0.85, hung: false };

describe('furniture in the way of the low camera', () => {
  it('ghosts a chair standing right in front of him, which would cover his legs', () => {
    expect(foregroundOpacity({ ...chair, x: 0, z: 0.8 }, EYE, FOCUS)).toBeCloseTo(
      CAMERA_FOREGROUND.ghost,
    );
  });

  it('leaves the same chair whole behind him, beside him, and off to the side', () => {
    expect(foregroundOpacity({ ...chair, x: 0, z: -1 }, EYE, FOCUS)).toBe(1);
    expect(foregroundOpacity({ ...chair, x: 0.5, z: 0.2 }, EYE, FOCUS)).toBe(1);
    expect(foregroundOpacity({ ...chair, x: 1.6, z: 0.8 }, EYE, FOCUS)).toBe(1);
  });

  it('leaves a low thing half way to the lens whole: it covers nothing of him', () => {
    expect(
      foregroundOpacity({ reach: 0.3, top: 0.45, hung: false, x: 0, z: 1.7 }, EYE, FOCUS),
    ).toBe(1);
  });

  it('ghosts a sofa right under the lens, which would fill the bottom of the frame', () => {
    expect(
      foregroundOpacity({ reach: 1.1, top: 0.8, hung: false, x: 0.6, z: 2.9 }, EYE, FOCUS),
    ).toBeCloseTo(CAMERA_FOREGROUND.ghost);
  });

  it('goes gradually as a piece comes into the line, with no step', () => {
    let previous = 1;
    for (let x = 1.6; x >= 0; x -= 0.02) {
      const now = foregroundOpacity({ ...chair, x, z: 0.8 }, EYE, FOCUS);
      expect(now).toBeLessThanOrEqual(previous + 1e-9);
      expect(previous - now).toBeLessThan(0.08);
      previous = now;
    }
  });

  it('takes a picture away with the wall it hangs on, entirely', () => {
    const picture = { reach: 0.4, top: 1.5, hung: true };
    expect(foregroundOpacity({ ...picture, x: 0, z: 1.2 }, EYE, FOCUS)).toBe(0);
    expect(foregroundOpacity({ ...picture, x: 0, z: -1.5 }, EYE, FOCUS)).toBe(1);
  });

  it('fades nothing at the map stops', () => {
    expect(foregroundOpacity({ ...chair, x: 0, z: 0.8 }, EYE, FOCUS, 0)).toBe(1);
  });
});

describe('the pass over the pieces', () => {
  it('eases a piece out and back, and puts it back whole when it is unregistered', () => {
    const seen: number[] = [];
    const stop = watchForeground({ ...chair, x: 0, z: 0.8 }, (opacity) => seen.push(opacity));
    stepForegroundFade(EYE, FOCUS, 1, 0.05);
    const first = seen.at(-1) ?? 1;
    expect(first).toBeLessThan(1);
    expect(first).toBeGreaterThan(CAMERA_FOREGROUND.ghost);
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBeCloseTo(CAMERA_FOREGROUND.ghost, 2);
    const calls = seen.length;
    /* Settled: a still frame writes nothing. */
    stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.length).toBe(calls);
    stop();
    expect(seen.at(-1)).toBe(1);
  });

  it('never ghosts the piece he is using', () => {
    const seen: number[] = [];
    const stop = watchForeground({ ...chair, id: 'sofa', x: 0, z: 0.8 }, (opacity) =>
      seen.push(opacity),
    );
    keepForeground('sofa');
    for (let frame = 0; frame < 20; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen).toEqual([]);
    keepForeground(null);
    stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBeLessThan(1);
    stop();
  });
});
