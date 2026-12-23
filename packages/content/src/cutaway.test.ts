/**
 * The founder, 14 December: the raccoon stood "inside the wardrobe and
 * shows through it", and "it must never happen"
 * (docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png).
 *
 * Collision held: he was behind the wardrobe, not in it. What put him
 * inside was the cutaway leaving a ghost of the wardrobe — a screen of dots
 * — drawn across him. The shader now cuts a clean hole past
 * `CUTAWAY.clearBy` of the way from the camera to the raccoon. These checks
 * hold that number to the furniture: anything close enough to the raccoon
 * to stand over his silhouette is past it, at every indoor camera stop.
 */
import { describe, expect, it } from 'vitest';
import { CAMERA_LADDER } from './camera.js';
import { CUTAWAY } from './palette.js';

/**
 * How far in front of the raccoon a surface can sit and still be drawn over
 * him: a wardrobe's depth (0.6 m) with him pressed against its back (the
 * collision radius, 0.3 m), and a hand's breadth spare.
 */
const OVERLAP_METRES = 1.2;

const indoorStops = CAMERA_LADDER.filter((stop) => stop.nearWalls === 'cut');

describe('the cutaway in front of the raccoon', () => {
  it('has indoor camera stops to check', () => {
    expect(indoorStops.length).toBeGreaterThan(0);
  });

  for (const stop of indoorStops) {
    for (const distance of [stop.distanceLandscape, stop.distancePortrait]) {
      it(`leaves nothing drawn across him at ${String(distance)} m (${stop.level})`, () => {
        const along = (distance - OVERLAP_METRES) / distance;
        expect(along).toBeGreaterThanOrEqual(CUTAWAY.clearBy);
      });
    }
  }

  it('still leaves a ghost of the furniture further back toward the camera', () => {
    expect(CUTAWAY.clearFrom).toBeLessThan(CUTAWAY.clearBy);
    expect(CUTAWAY.clearFrom).toBeGreaterThanOrEqual(0.5);
    expect(CUTAWAY.keep).toBeGreaterThan(0);
  });
});
