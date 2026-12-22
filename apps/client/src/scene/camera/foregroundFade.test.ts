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
  const wardrobe = { reach: 0.6, top: 2, hung: false };

  it('ghosts a wardrobe standing in front of him, which would cover him above the waist', () => {
    expect(foregroundOpacity({ ...wardrobe, x: 0, z: 1.1 }, EYE, FOCUS)).toBeCloseTo(
      CAMERA_FOREGROUND.ghost,
    );
  });

  it('leaves a desk or a chair in front of his legs alone', () => {
    expect(foregroundOpacity({ ...chair, x: 0, z: 0.7 }, EYE, FOCUS)).toBe(1);
    expect(
      foregroundOpacity({ reach: 0.8, top: 0.75, hung: false, x: 0, z: 0.8 }, EYE, FOCUS),
    ).toBe(1);
  });

  it('leaves the wardrobe whole behind him, beside him, and off to the side', () => {
    expect(foregroundOpacity({ ...wardrobe, x: 0, z: -1 }, EYE, FOCUS)).toBe(1);
    expect(foregroundOpacity({ ...wardrobe, x: 0.9, z: 0.2 }, EYE, FOCUS)).toBe(1);
    expect(foregroundOpacity({ ...wardrobe, x: 2.2, z: 1.1 }, EYE, FOCUS)).toBe(1);
  });

  it('clears a sofa close under the lens entirely: no fog across the bottom of the frame', () => {
    expect(
      foregroundOpacity({ reach: 1.1, top: 0.8, hung: false, x: 0.4, z: 3.0 }, EYE, FOCUS),
    ).toBe(0);
  });

  it('clears a chair close under the lens, and leaves one half way to him', () => {
    expect(foregroundOpacity({ ...chair, x: 0, z: 3.2 }, EYE, FOCUS)).toBe(0);
    expect(foregroundOpacity({ ...chair, x: 0, z: 1.6 }, EYE, FOCUS)).toBe(1);
  });

  it('leaves a piece near the lens but out of the frame alone, and sees more on a wide screen', () => {
    const offSide = { ...chair, x: 1.4, z: 2.6 };
    expect(foregroundOpacity(offSide, EYE, FOCUS, 1, 0.35)).toBe(1);
    expect(foregroundOpacity(offSide, EYE, FOCUS, 1, 1.5)).toBeLessThan(1);
  });

  it('goes gradually as he walks toward a piece, with no step', () => {
    let previous = 1;
    for (let z = 0; z <= 2; z += 0.02) {
      /* The lens and the raccoon move north together; the chair stays. */
      const now = foregroundOpacity({ ...chair, x: 0, z: 1.6 }, [0, 2.5, 3.7 - z], [0, 1.15, -z]);
      expect(Math.abs(previous - now)).toBeLessThan(0.12);
      previous = now;
    }
  });

  it('takes a picture away with the wall it hangs on, entirely', () => {
    const picture = { reach: 0.4, top: 1.5, hung: true };
    expect(foregroundOpacity({ ...picture, x: 0, z: 1.2 }, EYE, FOCUS)).toBe(0);
    expect(foregroundOpacity({ ...picture, x: 0, z: -1.5 }, EYE, FOCUS)).toBe(1);
  });

  it('fades nothing at the map stops', () => {
    expect(foregroundOpacity({ ...wardrobe, x: 0, z: 1.1 }, EYE, FOCUS, 0)).toBe(1);
  });
});

describe('the pass over the pieces', () => {
  it('eases a piece out and back, and puts it back whole when it is unregistered', () => {
    const seen: number[] = [];
    const stop = watchForeground({ reach: 0.6, top: 2, hung: false, x: 0, z: 1.1 }, (opacity) =>
      seen.push(opacity),
    );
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

  it('never takes away the piece he is using: on the lens side of him, he shows through it', () => {
    const seen: number[] = [];
    /* A sofa he lies on, its back to the lens. */
    const sofa = { reach: 1.1, top: 0.8, hung: false, id: 'sofa', x: 0.1, z: 0.3 };
    const stop = watchForeground(sofa, (opacity) => seen.push(opacity));
    /* He lies low on the cushion, behind a back that stands over him. */
    keepForeground('sofa', 0.57);
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBeCloseTo(CAMERA_FOREGROUND.inUse, 2);
    keepForeground(null);
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBe(1);
    stop();
  });

  it('leaves a bed he lies on top of whole: nothing of it stands over him', () => {
    const seen: number[] = [];
    const stop = watchForeground(
      { reach: 1.2, top: 0.6, hung: false, id: 'bed', x: 0.1, z: 0.3 },
      (opacity) => seen.push(opacity),
    );
    keepForeground('bed', 0.7);
    for (let frame = 0; frame < 20; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen).toEqual([]);
    keepForeground(null);
    stop();
  });

  it('leaves the piece in use whole when all of it is beyond him', () => {
    const seen: number[] = [];
    const stop = watchForeground(
      { reach: 0.4, top: 0.9, hung: false, id: 'basin', x: 0, z: -1.2 },
      (opacity) => seen.push(opacity),
    );
    keepForeground('basin');
    for (let frame = 0; frame < 20; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen).toEqual([]);
    keepForeground(null);
    stop();
  });
});
