/**
 * The winter street's light against the clock (`WINTER.light`): the hour
 * the sky, fog and grade are drawn at runs ahead of the clock through a
 * winter afternoon, and the lamps and windows come on with that light
 * rather than with the clock. Pure; tested in `light.test.ts`.
 */

import { LAMPS, WINTER } from '@roomate/content';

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

/** The sky the street is drawn under in winter: the light's hour, and the night at least as deep as that hour's. */
export function winterSky(sky: { readonly hour: number; readonly night: number }): {
  readonly hour: number;
  readonly night: number;
} {
  const shift = winterShift(sky.hour);
  const hour = sky.hour + shift;
  const night =
    shift > 0 ? Math.max(sky.night, Math.min(1, Math.max(0, hour - LAMPS.onHour))) : sky.night;
  return { hour, night };
}
