/**
 * ROOMATE letterforms, built from geometry rather than a font.
 *
 * Every glyph is a set of stroke centrelines inside a box that is `box` wide
 * and 100 tall. Drawn with a round cap and a round join at `STROKE` weight,
 * they read as heavy rounded geometric caps: the letterform on the founder's
 * app board (docs/refs/brand/10-roomate-app-board.png).
 *
 * Because the shapes are strokes and arcs, nothing depends on a web font
 * being loaded, and the wordmark renders identically in every browser.
 */

/** Stroke weight of a letter's face. The cap height is 100. */
export const STROKE = 26;

/** Extra weight of the ink outline, split either side of the face. */
export const OUTLINE_EXTRA = 11;

/** How far the bevel sits below the face. */
export const BEVEL_DROP = 10;

/** Space between two glyph boxes. */
export const TRACKING = 6;

/** Ink reaches half a stroke past the centrelines on every side. */
const PAD = STROKE / 2;

interface Glyph {
  /** Width of the glyph box, centrelines included. */
  readonly box: number;
  /** Stroke centrelines, in the glyph box. */
  readonly d: string;
}

/**
 * Centrelines sit PAD in from the box edge, so a stroked glyph exactly fills
 * its box: 0..box across, 0..100 down.
 */
const L = PAD;
const TOP = PAD;
const BOT = 100 - PAD;

const GLYPHS: Readonly<Record<string, Glyph>> = {
  R: {
    box: 72,
    d: `M${L},${BOT}V${TOP}M${L},${TOP}H40A17,17 0 0 1 40,47H${L}M36,47L59,${BOT}`,
  },
  O: {
    box: 76,
    d: `M${L},50A25,37 0 1 0 63,50A25,37 0 1 0 ${L},50`,
  },
  M: {
    box: 84,
    d: `M${L},${BOT}V${TOP}L42,57L71,${TOP}V${BOT}`,
  },
  A: {
    box: 76,
    d: `M${L},${BOT}L38,${TOP}L63,${BOT}M22,63H54`,
  },
  T: {
    box: 70,
    d: `M${L},${TOP}H57M35,${TOP}V${BOT}`,
  },
  E: {
    box: 66,
    d: `M53,${TOP}H${L}V${BOT}H53M${L},50H46`,
  },
  L: {
    box: 62,
    d: `M${L},${TOP}V${BOT}H49`,
  },
  I: {
    box: 26,
    d: `M${L},${TOP}V${BOT}`,
  },
  F: {
    box: 62,
    d: `M${L},${BOT}V${TOP}H49M${L},50H44`,
  },
  N: {
    box: 76,
    d: `M${L},${BOT}V${TOP}L63,${BOT}V${TOP}`,
  },
  H: {
    box: 76,
    d: `M${L},${TOP}V${BOT}M63,${TOP}V${BOT}M${L},50H63`,
  },
  C: {
    box: 74,
    d: 'M55,26A24,37 0 1 0 55,74',
  },
  S: {
    box: 70,
    d: 'M54,28C53,16 40,10 29,15C17,21 16,36 30,44L42,51C56,59 55,75 43,82C31,89 19,84 14,72',
  },
  D: {
    box: 74,
    d: `M${L},${BOT}V${TOP}H30A24,37 0 0 1 30,${BOT}Z`,
  },
  P: {
    box: 68,
    d: `M${L},${BOT}V${TOP}H38A17,17 0 0 1 38,47H${L}`,
  },
  U: {
    box: 76,
    d: `M${L},${TOP}V62A25,25 0 0 0 63,62V${TOP}`,
  },
  V: {
    box: 76,
    d: `M${L},${TOP}L38,${BOT}L63,${TOP}`,
  },
  ' ': { box: 30, d: '' },
  '.': { box: 26, d: `M${L},${BOT}h0.01` },
};

export interface LaidOutText {
  /** One `<path d="...">` per glyph, already positioned. */
  readonly paths: readonly string[];
  /** Ink width of the whole line, outline excluded. */
  readonly width: number;
  /** Left edge of each glyph box, for hanging a crown on a letter. */
  readonly offsets: readonly number[];
}

/** Lay a line of text out left to right. Unknown characters throw. */
export function layout(text: string, tracking = TRACKING): LaidOutText {
  const paths: string[] = [];
  const offsets: number[] = [];
  let x = 0;
  for (const ch of text.toUpperCase()) {
    const glyph = GLYPHS[ch];
    if (glyph === undefined) throw new Error(`No ROOMATE glyph for ${JSON.stringify(ch)}`);
    offsets.push(x);
    if (glyph.d !== '') {
      paths.push(`<path transform="translate(${round(x)} 0)" d="${glyph.d}"/>`);
    }
    x += glyph.box + tracking;
  }
  return { paths, width: Math.max(0, x - tracking), offsets };
}

/** Width of a glyph box, so callers can centre a crown over one letter. */
export function boxWidth(ch: string): number {
  const glyph = GLYPHS[ch.toUpperCase()];
  if (glyph === undefined) throw new Error(`No ROOMATE glyph for ${JSON.stringify(ch)}`);
  return glyph.box;
}

/** Trim pointless decimals so the generated SVG stays readable. */
export function round(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * The crown that sits on the O: our own geometry, three peaks on a banded
 * base, in a 100 x 86 box. Returned as a path to fill, not to stroke.
 */
export const CROWN_BOX = { w: 100, h: 86 } as const;

export const CROWN_BODY =
  'M9,62L3,16C3,11 8,9 12,13L30,34L44,8C47,2 53,2 56,8L70,34L88,13C92,9 97,11 97,16L91,62Z';

export const CROWN_BASE = 'M8,62H92A7,7 0 0 1 92,80H8A7,7 0 0 1 8,62Z';

export const CROWN_JEWELS: readonly { cx: number; cy: number; r: number }[] = [
  { cx: 14, cy: 26, r: 6 },
  { cx: 50, cy: 22, r: 8 },
  { cx: 86, cy: 26, r: 6 },
];
