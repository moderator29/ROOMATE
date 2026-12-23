/**
 * How a name is set on the sign in the hall: as large as it will go.
 *
 * A short name fills the paper. A long one is set smaller, down to a size
 * that can still be read from an upright phone; past that it is written over
 * two lines, at a space if it has one and with a hyphen if it has not.
 */

/** The paper, in heights of itself. */
const FULL = 0.52;
const PAIR = 0.33;
/** Smaller than this on one line and two are easier to read. */
const LEAST = 0.27;
const ACROSS = 0.9;

export interface SignText {
  readonly lines: readonly string[];
  /** The letters' size, as a share of the paper's height. */
  readonly size: number;
}

/** `measure` is how wide a line is in letters of size 1; `aspect` the paper's width for its height. */
export function signText(
  name: string,
  aspect: number,
  measure: (line: string) => number,
): SignText {
  const fits = (lines: readonly string[], most: number): number =>
    Math.min(most, (aspect * ACROSS) / Math.max(...lines.map(measure), 0.001));
  const whole = fits([name], FULL);
  if (whole >= LEAST) return { lines: [name], size: whole };
  const middle = name.length / 2;
  const gaps = [...name].flatMap((letter, at) => (letter === ' ' && at > 0 ? [at] : []));
  const gap = gaps.sort((a, b) => Math.abs(a - middle) - Math.abs(b - middle))[0];
  const cut = Math.ceil(middle);
  const lines =
    gap === undefined
      ? [`${name.slice(0, cut)}-`, name.slice(cut)]
      : [name.slice(0, gap), name.slice(gap + 1)];
  const pair = fits(lines, PAIR);
  return pair > whole ? { lines, size: pair } : { lines: [name], size: whole };
}
