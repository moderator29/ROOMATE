import { afterEach, describe, expect, it } from 'vitest';
import { CAMERA_FOREGROUND } from '@roomate/content';
import {
  coveredShare,
  keepForeground,
  keepSeatOf,
  standsInTheWay,
  stepForegroundFade,
  watchForeground,
  type Standing,
} from './foregroundFade.ts';

/* The lens 3.7 m south of him and 2.5 m up, looking north at a raccoon at the origin. */
const EYE = [0, 2.5, 3.7] as const;
const FOCUS = [0, 0, 0] as const;

/** A piece this wide and deep, standing on the floor, square to the room. */
function piece(
  [width, depth, top]: readonly [number, number, number],
  x: number,
  z: number,
  more: Partial<Standing> = {},
): Standing {
  return {
    x,
    z,
    halfWidth: width / 2,
    halfDepth: depth / 2,
    turn: 0,
    base: 0,
    top,
    hung: false,
    ...more,
  };
}

const CHAIR = [0.5, 0.5, 0.85] as const;
const WARDROBE = [1, 0.6, 2] as const;
const TABLE = [1, 0.6, 0.45] as const;
const DESK = [1.4, 0.7, 0.75] as const;

afterEach(() => {
  keepForeground(null);
});

describe('how much of him a piece hides from the lens', () => {
  it('is nothing for a piece behind him or off to the side', () => {
    expect(coveredShare(piece(CHAIR, 0, -1.2), EYE, FOCUS)).toBe(0);
    expect(coveredShare(piece(CHAIR, 1.6, 0.6), EYE, FOCUS)).toBe(0);
  });

  it('is his shins for a coffee table a step in front of him', () => {
    const share = coveredShare(piece(TABLE, 0, 0.6), EYE, FOCUS);
    expect(share).toBeGreaterThan(0.1);
    expect(share).toBeLessThan(0.4);
  });

  it('is up to his waist for a desk he stands behind', () => {
    expect(coveredShare(piece(DESK, 0, 0.6), EYE, FOCUS)).toBeGreaterThan(0.3);
  });

  it('is nothing for the same low table half way to the lens: the line to his feet clears it', () => {
    expect(coveredShare(piece([0.4, 0.4, 0.45], 0, 1.9), EYE, FOCUS)).toBe(0);
  });

  it('is all of him for a wardrobe', () => {
    expect(coveredShare(piece(WARDROBE, 0, 1.1), EYE, FOCUS)).toBe(1);
  });

  it('is nothing for a lamp hung over the line, and nothing for a run that stops short of it', () => {
    expect(coveredShare(piece([0.5, 0.5, 2.9], 0, 1.1, { base: 2.4, top: 2.9 }), EYE, FOCUS)).toBe(
      0,
    );
    /* Three metres of worktop beside him: a circle round it would have reached him. */
    expect(coveredShare(piece([3, 0.6, 0.9], 2.1, 0.8), EYE, FOCUS)).toBe(0);
  });

  it('follows a piece that is turned, the way the scene turns it', () => {
    /* A long run at 45 degrees, its near end across the line only when turned this way. */
    const run = piece([3, 0.4, 2], 1.1, 0.4, { turn: Math.PI / 4 });
    expect(coveredShare(run, EYE, FOCUS)).toBeGreaterThan(0.5);
    expect(coveredShare({ ...run, turn: -Math.PI / 4 }, EYE, FOCUS)).toBe(0);
  });
});

describe('furniture in the way of the low camera', () => {
  it('takes away a wardrobe, a desk and a coffee table that cover him on the glass', () => {
    expect(standsInTheWay(piece(WARDROBE, 0, 1.1), EYE, FOCUS)).toBe(true);
    expect(standsInTheWay(piece(DESK, 0, 0.7), EYE, FOCUS)).toBe(true);
    expect(standsInTheWay(piece(TABLE, 0, 0.6), EYE, FOCUS)).toBe(true);
  });

  it('leaves them whole behind him, and off to the side', () => {
    for (const size of [WARDROBE, DESK, TABLE]) {
      expect(standsInTheWay(piece(size, 0, -1.6), EYE, FOCUS)).toBe(false);
      expect(standsInTheWay(piece(size, 2.4, 0.9), EYE, FOCUS)).toBe(false);
    }
  });

  it('clears a sofa close under the lens entirely: no fog across the bottom of the frame', () => {
    expect(standsInTheWay(piece([2, 0.9, 0.8], 0.4, 3.0), EYE, FOCUS)).toBe(true);
  });

  it('leaves a piece near the lens but out of the frame alone, and sees more on a wide screen', () => {
    const offSide = piece(CHAIR, 1.4, 2.6);
    expect(standsInTheWay(offSide, EYE, FOCUS, false, 0.35)).toBe(false);
    expect(standsInTheWay(offSide, EYE, FOCUS, false, 1.5)).toBe(true);
  });

  it('never clears a rug, however wide and however near', () => {
    expect(standsInTheWay(piece([4, 3, 0.03], 0, 2.5), EYE, FOCUS)).toBe(false);
  });

  it('goes once and comes back once as he walks past a piece, with no flicker at the edge', () => {
    let gone = false;
    const changes: number[] = [];
    for (let step = 0; step <= 480; step += 1) {
      /* A centimetre a step, with a hand's tremble on it: the worst way to cross an edge. */
      const x = 2.4 - step * 0.01 + (step % 2 === 0 ? 0.012 : 0);
      const now = standsInTheWay(piece(DESK, 0, 0.7), [x, 2.5, 3.7], [x, 0, 0], gone);
      if (now !== gone) changes.push(x);
      gone = now;
    }
    expect(changes).toHaveLength(2);
    expect(gone).toBe(false);
  });
});

describe('the pass over the pieces', () => {
  const settle = (strength = 1): void => {
    for (let frame = 0; frame < 120; frame += 1) stepForegroundFade(EYE, FOCUS, strength, 0.05);
  };

  it('eases a piece out and back, and puts it back whole when it is unregistered', () => {
    const seen: number[] = [];
    const stop = watchForeground(piece(WARDROBE, 0, 1.1), (opacity) => seen.push(opacity));
    stepForegroundFade(EYE, FOCUS, 1, 0.05);
    /* Gone in about a fifth of a second, never in one frame. */
    expect(seen.at(-1)).toBeGreaterThan(0.6);
    expect(seen.at(-1)).toBeLessThan(1);
    let ms = 50;
    while ((seen.at(-1) ?? 1) > 0.1 && ms < 2000) {
      stepForegroundFade(EYE, FOCUS, 1, 0.016);
      ms += 16;
    }
    expect(ms).toBeGreaterThan(150);
    expect(ms).toBeLessThan(600);
    settle();
    expect(seen.at(-1)).toBe(0);
    const calls = seen.length;
    /* Settled: a still frame writes nothing. */
    stepForegroundFade(EYE, FOCUS, 1, 0.05);
    expect(seen.length).toBe(calls);
    stop();
    expect(seen.at(-1)).toBe(1);
  });

  it('is here or gone at rest, never a ghost over him: a basket at his feet, a panel across half of him', () => {
    for (const thing of [piece([0.45, 0.4, 0.4], 0.1, 0.55), piece([0.5, 0.1, 1.9], 0.35, 0.6)]) {
      const seen: number[] = [1];
      const stop = watchForeground(thing, (opacity) => seen.push(opacity));
      settle();
      expect([0, 1]).toContain(seen.at(-1));
      stop();
    }
  });

  it('takes what stands on a piece away with it, and leaves the rest', () => {
    const kettle: number[] = [];
    const vase: number[] = [];
    const stops = [
      watchForeground(piece([3, 0.6, 0.9], 0, 0.8, { id: 'worktop' }), () => undefined),
      watchForeground(
        piece([0.2, 0.2, 1.1], 1.4, 0.8, { id: 'kettle', base: 0.9, on: 'worktop' }),
        (opacity) => kettle.push(opacity),
      ),
      watchForeground(piece([0.2, 0.2, 1.1], 1.4, 0.8, { id: 'vase', base: 0.9 }), (opacity) =>
        vase.push(opacity),
      ),
    ];
    settle();
    expect(kettle.at(-1)).toBe(0);
    expect(vase).toEqual([]);
    for (const stop of stops) stop();
  });

  it('eases a piece and what stands on it as one, step for step', () => {
    const counter: number[] = [];
    const kettle: number[] = [];
    /* The kettle is at the far end, and hides nothing of him itself. */
    const stops = [
      watchForeground(piece([3, 0.6, 0.9], 0, 0.8, { id: 'counter' }), (o) => counter.push(o)),
      watchForeground(
        piece([0.2, 0.2, 1.1], 1.4, 0.8, { id: 'kettle', base: 0.9, on: 'counter' }),
        (o) => kettle.push(o),
      ),
    ];
    for (let frame = 0; frame < 30; frame += 1) stepForegroundFade(EYE, FOCUS, 1, 0.033);
    expect(counter.length).toBeGreaterThan(5);
    expect(kettle).toEqual(counter);
    for (const stop of stops) stop();
  });

  it('takes the table too when it is the lamp on it that hides him', () => {
    const table: number[] = [];
    const lamp: number[] = [];
    const stops = [
      watchForeground(piece([0.4, 0.4, 0.4], 0, 1.7, { id: 'table' }), (o) => table.push(o)),
      watchForeground(piece([0.4, 0.4, 1.6], 0, 1.7, { id: 'lamp', base: 0.4, on: 'table' }), (o) =>
        lamp.push(o),
      ),
    ];
    settle();
    expect(lamp.at(-1)).toBe(0);
    expect(table.at(-1)).toBe(0);
    for (const stop of stops) stop();
  });

  it('takes a picture away with the wall it hangs on, entirely', () => {
    const near: number[] = [];
    const far: number[] = [];
    const stops = [
      watchForeground(piece([0.6, 0.05, 1.5], 0, 1.2, { base: 1, hung: true }), (opacity) =>
        near.push(opacity),
      ),
      watchForeground(piece([0.6, 0.05, 1.5], 0, -1.5, { base: 1, hung: true }), (opacity) =>
        far.push(opacity),
      ),
    ];
    settle();
    expect(near.at(-1)).toBe(0);
    expect(far).toEqual([]);
    for (const stop of stops) stop();
  });

  it('takes nothing away at the map stops', () => {
    const seen: number[] = [];
    const stop = watchForeground(piece(WARDROBE, 0, 1.1), (opacity) => seen.push(opacity));
    settle(0);
    expect(seen).toEqual([]);
    stop();
  });

  it('never takes away the piece he is using: on the lens side of him, he shows through it', () => {
    const seen: number[] = [];
    /* A sofa he lies on, its back to the lens. */
    const sofa = piece([2, 0.9, 0.8], 0.1, 0.3, { id: 'sofa' });
    const stop = watchForeground(sofa, (opacity) => seen.push(opacity));
    /* He lies low on the cushion, behind a back that stands over him. */
    keepForeground('sofa', 0.57);
    settle();
    expect(seen.at(-1)).toBeCloseTo(CAMERA_FOREGROUND.inUse, 2);
    /* Let go of, it is a piece like any other again, and this one covers him. */
    keepForeground(null);
    settle();
    expect(seen.at(-1)).toBe(0);
    stop();
  });

  it('never takes a sofa from under a friend who sits on it', () => {
    const friend = {};
    const model: number[] = [];
    const merged: number[] = [];
    /* This one hides his shins and no more, so nothing has to be seen through. */
    const low: number[] = [];
    const stops = [
      watchForeground(piece([2, 0.9, 1], 0.1, 0.6), (o) => model.push(o)),
      watchForeground(piece([2, 0.9, 1], 0.1, 0.6), (o) => merged.push(o), false),
      watchForeground(piece([2, 0.9, 0.55], 0.1, 0.6), (o) => low.push(o)),
    ];
    settle();
    expect([model.at(-1), merged.at(-1), low.at(-1)]).toEqual([0, 0, 0]);
    keepSeatOf(friend, { x: 0.6, z: 0.3 });
    settle();
    expect(model.at(-1)).toBeCloseTo(CAMERA_FOREGROUND.inUse, 2);
    expect([merged.at(-1), low.at(-1)]).toEqual([1, 1]);
    /* Up and beside it, it is a piece like any other again. */
    keepSeatOf(friend, null);
    settle();
    expect([model.at(-1), merged.at(-1)]).toEqual([0, 0]);
    for (const stop of stops) stop();
  });

  it('leaves a merged piece he is using whole unless it hides him: it cannot be seen through', () => {
    const counter: number[] = [];
    const basin: number[] = [];
    const stopCounter = watchForeground(
      piece([1.6, 0.6, 0.9], 0, 0.6, { id: 'counter' }),
      (opacity) => counter.push(opacity),
      false,
    );
    keepForeground('counter', 0);
    settle();
    expect(counter.at(-1)).toBe(0);
    stopCounter();
    const stopBasin = watchForeground(
      piece([0.5, 0.4, 0.8], 0.9, 0.2, { id: 'basin' }),
      (opacity) => basin.push(opacity),
      false,
    );
    keepForeground('basin', 0);
    settle();
    expect(basin).toEqual([]);
    stopBasin();
  });

  it('leaves a bed he lies on top of whole: nothing of it stands over him', () => {
    const seen: number[] = [];
    const stop = watchForeground(piece([1.4, 2, 0.6], 0.1, 0.3, { id: 'bed' }), (opacity) =>
      seen.push(opacity),
    );
    keepForeground('bed', 0.7);
    settle();
    expect(seen).toEqual([]);
    stop();
  });

  it('leaves the piece in use whole when all of it is beyond him', () => {
    const seen: number[] = [];
    const stop = watchForeground(piece([0.6, 0.5, 0.9], 0, -1.2, { id: 'basin' }), (opacity) =>
      seen.push(opacity),
    );
    keepForeground('basin');
    settle();
    expect(seen).toEqual([]);
    stop();
  });
});
