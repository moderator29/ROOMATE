/**
 * Which photograph the hero shows at which part of the day. One frame per
 * light, all from one locked camera, so one can fade into the next. An hour
 * with no photograph of its own gets the morning's, and is greeted as
 * morning: the words never name a light the picture does not have.
 */

import { HERO_LIGHTS, type Rect, type TwoWays } from '../media/landingPictures.ts';
import type { HourLook } from './hello.ts';

export const LIGHTS: Partial<Record<HourLook, TwoWays>> & { readonly morning: TwoWays } =
  HERO_LIGHTS;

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
 * The sky that has to be plain behind "Your flat. Your roommates. Your
 * problem.", in per cent of the picture: left, top, width, height. The words
 * stand inside these on every screen, on one line or on two; `heroContrast.test.ts` reads the
 * pictures' own pixels there.
 */
export const CLEAR_SKY: { readonly wide: readonly Rect[]; readonly tall: readonly Rect[] } = {
  wide: [[35.5, 29.9, 31.2, 6.1]],
  tall: [
    [21, 35, 58, 6],
    [32, 35, 36, 8.5],
  ],
};

/** The same for the headline, which is large and needs less: line by line, and as each shape of screen crops it. */
export const HEADLINE_SKY: { readonly wide: readonly Rect[]; readonly tall: readonly Rect[] } = {
  wide: [
    [36, 7, 29, 6],
    [35, 13, 32.6, 8],
    [33.5, 21, 34.4, 7.5],
    /* After it comes a full stop, on a window ledge: every letter is inside these. */
    [35.5, 14, 32, 18],
  ],
  tall: [
    [13, 10, 74, 24.5],
    [14.5, 27, 71, 12],
  ],
};
