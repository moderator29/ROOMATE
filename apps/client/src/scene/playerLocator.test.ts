import { describe, expect, it } from 'vitest';
import { CAMERA_LOCATOR, ladderIndexOf } from '@roomate/content';
import { locatorOpacity } from './PlayerLocator.tsx';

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
