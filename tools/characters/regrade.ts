/**
 * The one shift that takes a character's baked colours to the colours of
 * their approved sheet, fitted from the same patches measured on both.
 * Lightness and colour strength are scaled and the hue turned, by the same
 * amount everywhere: the painting, its shading and its neutral greys (nose,
 * frames, lenses) keep their own shape.
 */

import { rgbFromHex, rgbOf, shadeOf, type Rgb } from './oklab.ts';

export interface SheetSpot {
  readonly sheet: string;
  readonly baked: string;
}

export interface Grade {
  readonly light: number;
  readonly chroma: number;
  /** Radians. */
  readonly turn: number;
}

/** The middle of a list: one odd patch (a mask edge, a highlight) does not pull the fit. */
function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  const at = (i: number): number => sorted[i] ?? Number.NaN;
  return sorted.length % 2 === 1 ? at(Math.floor(middle)) : (at(middle - 1) + at(middle)) / 2;
}

export function fitGrade(spots: readonly SheetSpot[]): Grade {
  if (spots.length === 0) throw new Error('A grade needs at least one measured spot.');
  const pairs = spots.map(({ sheet, baked }) => ({
    to: shadeOf(rgbFromHex(sheet)),
    from: shadeOf(rgbFromHex(baked)),
  }));
  return {
    light: median(pairs.map(({ to, from }) => to.light / from.light)),
    chroma: median(pairs.map(({ to, from }) => to.chroma / from.chroma)),
    turn: median(
      pairs.map(({ to, from }) =>
        Math.atan2(Math.sin(to.hue - from.hue), Math.cos(to.hue - from.hue)),
      ),
    ),
  };
}

export function regrade(rgb: Rgb, grade: Grade): Rgb {
  const { light, chroma, hue } = shadeOf(rgb);
  return rgbOf({
    light: light * grade.light,
    chroma: chroma * grade.chroma,
    hue: hue + grade.turn,
  });
}
