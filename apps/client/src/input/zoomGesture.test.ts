import { describe, expect, it } from 'vitest';
import { CAMERA_FEEL } from '@roomate/content';
import {
  clampPosition,
  pinchFingers,
  restAt,
  positionFromPinch,
  positionFromWheel,
  settleAt,
  touchSpan,
} from './zoomGesture.ts';

const { minPinchSpan, pinchSpanPerLevel } = CAMERA_FEEL;
/** A world that can only show two stops, for the clamping tests. */
const FLAT_TOP = 1;

describe('clampPosition', () => {
  it('holds the player between the bottom stop and what the world can show', () => {
    expect(clampPosition(-9, FLAT_TOP)).toBe(0);
    expect(clampPosition(9, FLAT_TOP)).toBe(FLAT_TOP);
    expect(clampPosition(0.4, FLAT_TOP)).toBe(0.4);
  });

  it('lets the ladder grow as the world does', () => {
    expect(clampPosition(9, 4)).toBe(4);
  });

  it('falls back to the close-up when handed nonsense', () => {
    expect(clampPosition(Number.NaN, FLAT_TOP)).toBe(0);
  });
});

describe('positionFromWheel', () => {
  it('climbs on a scroll down and comes in on a scroll up', () => {
    expect(positionFromWheel(0.5, 120, false, FLAT_TOP)).toBeGreaterThan(0.5);
    expect(positionFromWheel(0.5, -120, false, FLAT_TOP)).toBeLessThan(0.5);
  });

  it('moves the same amount wherever on the ladder it starts', () => {
    const low = positionFromWheel(0.2, 100, false, 4) - 0.2;
    const high = positionFromWheel(2.2, 100, false, 4) - 2.2;
    expect(low).toBeCloseTo(high, 9);
  });

  it('reads a trackpad pinch as a bigger move than the same wheel delta', () => {
    expect(positionFromWheel(0, 20, true, FLAT_TOP)).toBeGreaterThan(
      positionFromWheel(0, 20, false, FLAT_TOP),
    );
  });

  it('never leaves the ladder, however hard the wheel is spun', () => {
    let position = 0;
    for (let i = 0; i < 200; i += 1) position = positionFromWheel(position, 400, false, FLAT_TOP);
    expect(position).toBe(FLAT_TOP);
    for (let i = 0; i < 400; i += 1) position = positionFromWheel(position, -400, false, FLAT_TOP);
    expect(position).toBe(0);
  });
});

describe('positionFromPinch', () => {
  it('comes down the ladder as the fingers spread and up as they close', () => {
    expect(positionFromPinch(1, 200, 400, 4)).toBeLessThan(1);
    expect(positionFromPinch(1, 400, 200, 4)).toBeGreaterThan(1);
  });

  it('spreads one level for the span the tuning asks for', () => {
    expect(positionFromPinch(1, 200, 200 * pinchSpanPerLevel, 4)).toBeCloseTo(0, 6);
  });

  it('is measured from the span the pinch started at, so it cannot drift', () => {
    expect(positionFromPinch(1, 200, 200, 4)).toBe(1);
    expect(positionFromPinch(1, 200, 250, 4)).toBeCloseTo(positionFromPinch(1, 400, 500, 4), 9);
  });

  it('ignores two fingers too close together to read a direction from', () => {
    expect(positionFromPinch(0.8, minPinchSpan - 1, 400, 4)).toBe(0.8);
    expect(positionFromPinch(0.8, 400, minPinchSpan - 1, 4)).toBe(0.8);
  });

  it('stays on the ladder at any span', () => {
    expect(positionFromPinch(1, 1000, 30, FLAT_TOP)).toBeLessThanOrEqual(FLAT_TOP);
    expect(positionFromPinch(1, 30, 1000, FLAT_TOP)).toBeGreaterThanOrEqual(0);
  });
});

describe('settleAt', () => {
  it('rests on the nearest stop', () => {
    expect(settleAt(0.4, FLAT_TOP)).toBe(0);
    expect(settleAt(0.6, FLAT_TOP)).toBe(1);
    expect(settleAt(2.4, 4)).toBe(2);
  });

  it('never settles below the bottom stop', () => {
    expect(settleAt(-0.4, FLAT_TOP)).toBe(0);
  });

  it('never settles above what the world can show', () => {
    expect(settleAt(4, FLAT_TOP)).toBe(FLAT_TOP);
  });
});

describe('touchSpan', () => {
  it('measures the gap between the first two fingers', () => {
    expect(
      touchSpan([
        { clientX: 0, clientY: 0 },
        { clientX: 3, clientY: 4 },
      ]),
    ).toBe(5);
  });

  it('reads one finger as no pinch at all', () => {
    expect(touchSpan([{ clientX: 0, clientY: 0 }])).toBe(0);
    expect(touchSpan([])).toBe(0);
  });
});

describe('which fingers make a pinch', () => {
  it('is two fingers on the canvas', () => {
    expect(pinchFingers(['a', 'b'])).toEqual(['a', 'b']);
  });

  it('is not one finger on the canvas, however many are on the glass elsewhere', () => {
    /* A thumb on the stick is on the glass but never in the canvas's own list. */
    expect(pinchFingers(['a'])).toBeNull();
    expect(pinchFingers([])).toBeNull();
  });

  it('is not three', () => {
    expect(pinchFingers(['a', 'b', 'c'])).toBeNull();
  });
});

describe('where the camera rests after a zoom', () => {
  const ROOM = 1;

  it('stays exactly where the player left it, anywhere up to the room stop', () => {
    for (const position of [0, 0.13, 0.4, 0.5, 0.77, 1]) {
      expect(restAt(position, 4, ROOM)).toBe(position);
    }
  });

  it('never rests past the ceiling the screen or the world allows', () => {
    expect(restAt(0.9, 0.6, ROOM)).toBe(0.6);
  });

  it('comes to a whole stop above the room, where half way is half of two cameras', () => {
    expect(restAt(1.4, 4, ROOM)).toBe(1);
    expect(restAt(1.6, 4, ROOM)).toBe(2);
    expect(restAt(2.6, 2.7, ROOM)).toBe(2);
  });
});
