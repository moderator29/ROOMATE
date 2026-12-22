import { describe, expect, it } from 'vitest';
import { CAMERA_FOREGROUND } from '@roomate/content';
import {
  coveredShare,
  foregroundOpacity,
  keepForeground,
  stepForegroundFade,
  watchForeground,
} from './foregroundFade.ts';

/* The lens 3.7 m south of him and 2.5 m up, looking north at a raccoon at the origin. */
const EYE = [0, 2.5, 3.7] as const;
const FOCUS = [0, 1.15, 0] as const;
const chair = { reach: 0.35, top: 0.85, hung: false };

describe('how much of him a piece hides from the lens', () => {
  it('is nothing for a piece behind him or off to the side', () => {
    expect(coveredShare({ ...chair, x: 0, z: -1.2 }, EYE, FOCUS)).toBe(0);
    expect(coveredShare({ ...chair, x: 1.6, z: 0.6 }, EYE, FOCUS)).toBe(0);
  });

  it('is his shins for a coffee table a step in front of him', () => {
    const share = coveredShare({ reach: 0.6, top: 0.45, hung: false, x: 0, z: 0.9 }, EYE, FOCUS);
    expect(share).toBeGreaterThan(0.14);
    expect(share).toBeLessThan(0.4);
  });

  it('is up to his waist for a desk he stands behind', () => {
    const share = coveredShare({ reach: 0.8, top: 0.75, hung: false, x: 0, z: 0.7 }, EYE, FOCUS);
    expect(share).toBeGreaterThan(0.4);
  });

  it('is nothing for the same low table half way to the lens: the line to his feet clears it', () => {
    expect(coveredShare({ reach: 0.3, top: 0.45, hung: false, x: 0, z: 1.9 }, EYE, FOCUS)).toBe(0);
  });

  it('is all of him for a wardrobe', () => {
    expect(coveredShare({ reach: 0.6, top: 2, hung: false, x: 0, z: 1.1 }, EYE, FOCUS)).toBe(1);
  });
});

describe('furniture in the way of the low camera', () => {
  const wardrobe = { reach: 0.6, top: 2, hung: false };
  const table = { reach: 0.6, top: 0.45, hung: false };
  const desk = { reach: 0.8, top: 0.75, hung: false };

  it('takes away a wardrobe, a desk and a coffee table that cover him on the glass', () => {
    expect(foregroundOpacity({ ...wardrobe, x: 0, z: 1.1 }, EYE, FOCUS)).toBe(0);
    expect(foregroundOpacity({ ...desk, x: 0, z: 0.7 }, EYE, FOCUS)).toBe(0);
    expect(foregroundOpacity({ ...table, x: 0, z: 0.9 }, EYE, FOCUS)).toBe(0);
  });

  it('leaves them whole behind him, and off to the side', () => {
    for (const piece of [wardrobe, desk, table]) {
      expect(foregroundOpacity({ ...piece, x: 0, z: -1.6 }, EYE, FOCUS)).toBe(1);
      expect(foregroundOpacity({ ...piece, x: 2.4, z: 0.9 }, EYE, FOCUS)).toBe(1);
    }
  });

  it('leaves a low stool half way to the lens alone: it hides nothing of him', () => {
    expect(
      foregroundOpacity({ reach: 0.3, top: 0.45, hung: false, x: 0, z: 1.9 }, EYE, FOCUS),
    ).toBe(1);
  });

  it('clears a sofa close under the lens entirely: no fog across the bottom of the frame', () => {
    expect(
      foregroundOpacity({ reach: 1.1, top: 0.8, hung: false, x: 0.4, z: 3.0 }, EYE, FOCUS),
    ).toBe(0);
  });

  it('leaves a piece near the lens but out of the frame alone, and sees more on a wide screen', () => {
    const offSide = { ...chair, x: 1.4, z: 2.6 };
    expect(foregroundOpacity(offSide, EYE, FOCUS, 1, 0.35)).toBe(1);
    expect(foregroundOpacity(offSide, EYE, FOCUS, 1, 1.5)).toBeLessThan(1);
  });

  it('comes in over a stretch of his walk behind a piece, not at a line on the floor', () => {
    let previous = 1;
    for (let x = 2.4; x >= 0; x -= 0.01) {
      /* He and the lens walk west together past a desk; it comes between them a little at a time. */
      const now = foregroundOpacity({ ...desk, x: 0, z: 0.7 }, [x, 2.5, 3.7], [x, 1.15, 0]);
      /* A centimetre of walking is never the whole change; the pass eases what is left over time. */
      expect(Math.abs(previous - now)).toBeLessThan(0.3);
      previous = now;
    }
    expect(previous).toBe(0);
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
    expect(first).toBeGreaterThan(0);
    /* Gone in about a fifth of a second, never in one frame and never slower than a quarter second to nine tenths. */
    const afterOne = seen.at(-1) ?? 1;
    expect(afterOne).toBeGreaterThan(0.6);
    let ms = 50;
    while ((seen.at(-1) ?? 1) > 0.1 && ms < 2000) {
      stepForegroundFade(EYE, FOCUS, 1, 0.016);
      ms += 16;
    }
    expect(ms).toBeGreaterThan(150);
    expect(ms).toBeLessThan(600);
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBe(0);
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
    /* Let go of, it is a piece like any other again, and this one covers him. */
    keepForeground(null);
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.at(-1)).toBe(0);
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
