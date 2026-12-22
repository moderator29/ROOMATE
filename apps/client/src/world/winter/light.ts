/**
 * The winter street's light against the clock (`WINTER.light`): the hour
 * the sky, fog and grade are drawn at runs ahead of the clock through a
 * winter afternoon, and the lamps and windows come on with that light
 * rather than with the clock. Pure; tested in `light.test.ts`.
 */

import { LAMPS } from '@roomate/content';
import { winterAsked } from './season.ts';
import { winterShift } from './winterShift.ts';

/**
 * The hour the light thinks it is, by season: what every place out of doors
 * hands its sky, sun, lamps and windows. Never the clock itself: at six on a
 * winter evening it is night on Market Row, and it must be night at the
 * seaside too. People, trams and shops go by the clock.
 */
export function lightHour(clock: number, winter = winterAsked()): number {
  return winter ? clock + winterShift(clock) : clock;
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
