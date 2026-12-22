/**
 * Which photograph the hero shows at which part of the day. One frame per
 * light, all from one locked camera, so one can fade into the next. An hour
 * with no photograph of its own gets the morning's, and is greeted as
 * morning: the words never name a light the picture does not have.
 */

import { HERO_FULL, type Rect, type TwoWays } from '../media/landingPictures.ts';
import type { HourLook } from './hello.ts';

export const LIGHTS: Partial<Record<HourLook, TwoWays>> & { readonly morning: TwoWays } = {
  morning: HERO_FULL,
};

/** The hour the picture can show for the hour it is. */
export function shownAt(look: HourLook): HourLook {
  return LIGHTS[look] === undefined ? 'morning' : look;
}

export function lightOf(look: HourLook): TwoWays {
  return LIGHTS[look] ?? LIGHTS.morning;
}

/**
 * The road that has to be plain and dark behind "A raccoon life sim", in per
 * cent of the picture: left, top, width, height. The line stands inside it on
 * every screen; `heroContrast.test.ts` reads the pictures' own pixels there.
 */
export const CALM_ROAD: { readonly wide: Rect; readonly tall: Rect } = {
  wide: [3, 60, 25, 25],
  tall: [3, 72, 51, 13],
};
