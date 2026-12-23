/**
 * Where the buttons are, asked at the moment a thumb lands on the stick's
 * zone. A thumb that just misses a button meant the button, and must not
 * send him walking.
 */

import { STICK } from '@roomate/content';
import { nearAny } from './stick.ts';

/** Everything on the glass a finger can press. */
export const KEYS = 'button, a[href], [role="button"], input, select, textarea';
/** Taller than any key: a cover or a whole row of the screen, not something to miss. */
const TALLEST_KEY = 140;

function shows(element: Element): boolean {
  const seen =
    typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  return seen && getComputedStyle(element).pointerEvents !== 'none';
}

/** Whether a press at `x`, `y` is on a button or too close to one to be the stick's. */
export function byAKey(x: number, y: number): boolean {
  return [...document.querySelectorAll(KEYS)].some((key) => {
    const box = key.getBoundingClientRect();
    return box.height <= TALLEST_KEY && nearAny(x, y, [box], STICK.clearOfKeysPx) && shows(key);
  });
}
