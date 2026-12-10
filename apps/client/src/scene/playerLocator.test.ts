import { describe, expect, it } from 'vitest';
import { CAMERA, CAMERA_LOCATOR, ladderIndexOf } from '@roomate/content';
import { locatorOpacity } from './PlayerLocator.tsx';
import { characterFraction } from './cameraFraming.ts';
import { framingAt } from './cameraLadder.ts';

/** Phone landscape, the main target from `CLAUDE.md` §3. */
const PHONE_ASPECT = 844 / 390;

/**
 * The share of the screen's height the pin takes.
 *
 * The pin is scaled by the camera's own distance, so the distance divides
 * out and the mark is the same size on screen at every stop — which is the
 * point of tuning it as a fraction rather than in metres.
 */
function pinFraction(): number {
  return CAMERA_LOCATOR.pinHeight / (2 * Math.tan(((CAMERA.fov / 2) * Math.PI) / 180));
}

/**
 * The mark that keeps the eye on the raccoon.
 *
 * `docs/FEEL.md` §7: a wide view is for choosing where to go, and it still
 * shows him, marked. The other half of that rule is the one a screenshot
 * caught — at the camera the street is actually played at he fills a third
 * of the frame, and a gold pin over his head there is an interface element
 * standing in front of the game.
 */
describe('locatorOpacity', () => {
  it('is off at every camera the game is played at', () => {
    for (const level of ['character', 'room', 'building'] as const) {
      expect(locatorOpacity(ladderIndexOf(level)), level).toBe(0);
    }
  });

  it('is full by the time the raccoon is small', () => {
    expect(locatorOpacity(ladderIndexOf('neighbourhood'))).toBe(1);
  });

  it('eases in rather than switching on', () => {
    const half = (CAMERA_LOCATOR.from + CAMERA_LOCATOR.to) / 2;
    expect(locatorOpacity(half)).toBeCloseTo(0.5, 6);
    let previous = 0;
    for (let at = CAMERA_LOCATOR.from; at <= CAMERA_LOCATOR.to; at += 0.05) {
      const now = locatorOpacity(at);
      expect(now).toBeGreaterThanOrEqual(previous - 1e-9);
      previous = now;
    }
  });
});

describe('the size of the mark', () => {
  /*
   * The founder, 10 December, looking at his own phone: the diamond over
   * the raccoon's head should be smaller. It was forty pixels against his
   * twenty-six — a mark half again as tall as the thing it marks.
   *
   * These test the mark against the raccoon rather than against the number
   * it is set from, so they cannot be satisfied by rewriting the constant.
   */

  it('is smaller than the raccoon it points at', () => {
    const framing = framingAt(ladderIndexOf('neighbourhood'), PHONE_ASPECT);
    const raccoon = characterFraction(framing.distance, framing.pitch);
    expect(pinFraction()).toBeLessThan(raccoon);
  });

  it('is comfortably smaller, not a hair under', () => {
    /* A pointer, not a balloon: no more than three quarters of his height
       at the stop where it is fully on. */
    const framing = framingAt(ladderIndexOf('neighbourhood'), PHONE_ASPECT);
    const raccoon = characterFraction(framing.distance, framing.pitch);
    expect(pinFraction() / raccoon).toBeLessThan(0.75);
  });

  it('is still big enough to find him in a wide shot', () => {
    /* The other half of the rule. A mark nobody can see is not a mark, and
       `docs/FEEL.md` §7 says a wide view still shows him, marked. */
    expect(pinFraction()).toBeGreaterThan(0.01);
  });

  it('keeps the ring inside the pin, so it reads as one mark', () => {
    /* A ring left wide around a smaller pin reads as a target painted on
       the floor rather than as something above his head. */
    expect(CAMERA_LOCATOR.ringRadius).toBeLessThan(CAMERA_LOCATOR.pinHeight * 1.5);
  });
});
