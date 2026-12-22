/**
 * The pictures a place card may show.
 *
 * Only pictures the game took of itself and nobody painted on: each one is
 * `graded` in the picture record (`site/media/pictureRecord.json`), and
 * `pictures.test.ts` fails if one here ever is not. A place without one is
 * drawn by the map itself, which is honest and says so by looking like it.
 */

const ROW = 'mainland/riverside/market-row';
const WHARF = 'mainland/riverside/glasswharf';

const STILL_OF: Readonly<Record<string, string>> = {
  [ROW]: 'market-row',
  [`${ROW}/block-a/number-14/f3/flat-3b`]: 'flat',
  [`${ROW}/fairlight-square`]: 'square',
  [WHARF]: 'glasswharf',
  [`${WHARF}/plaza-block/glasswharf-plaza`]: 'glasswharf',
};

/** The picture's name in the record, or null where there is none. */
export const stillOf = (place: string): string | null => STILL_OF[place] ?? null;

export const stillSource = (still: string): string => `/media/stills/${still}-960.webp`;

export const PLACE_STILLS: readonly string[] = [...new Set(Object.values(STILL_OF))];
