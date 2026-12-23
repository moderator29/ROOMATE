/** How far the winter light runs ahead of the clock (`WINTER.light`). Pure, and free of the season. */

import { WINTER } from '@roomate/content';

const ease = (t: number): number => {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
};

/** How far ahead of the clock the light runs at this hour, hours. */
export function winterShift(hour: number): number {
  const l = WINTER.light;
  const h = ((hour % 24) + 24) % 24;
  if (h < l.rampFrom) return 0;
  if (h < l.fullFrom) return l.shiftH * ease((h - l.rampFrom) / (l.fullFrom - l.rampFrom));
  if (h < l.holdTo) return l.shiftH;
  return l.shiftH * (1 - ease((h - l.holdTo) / (l.endAt - l.holdTo)));
}
