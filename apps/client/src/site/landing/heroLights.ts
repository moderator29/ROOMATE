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

/** Which type each light is written over in: `.head` in `hero.module.css` says the same. */
export const TYPE: Readonly<Record<HourLook, 'ink' | 'snow'>> = {
  morning: 'ink',
  afternoon: 'ink',
  evening: 'snow',
  night: 'snow',
};

/**
 * The sky that has to be plain behind "A raccoon life sim", in per cent of the
 * picture: left, top, width, height. The line stands inside it on every
 * screen; `heroContrast.test.ts` reads the pictures' own pixels there.
 */
export const CLEAR_SKY: { readonly wide: Rect; readonly tall: Rect } = {
  wide: [37, 7, 29, 16],
  tall: [22, 11, 56, 23],
};

/** The same for the headline, which is large and needs less: where it is three lines, and two. */
export const HEADLINE_SKY: { readonly wide: readonly Rect[]; readonly tall: readonly Rect[] } = {
  wide: [
    [37, 10, 29, 30],
    [35, 21, 33, 17],
  ],
  tall: [
    [12, 16, 74, 24],
    [9, 30, 82, 14],
  ],
};
