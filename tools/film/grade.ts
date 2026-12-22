/**
 * One even grade over a whole frame: a curve and a saturation, worked in RGB
 * so nothing passes through the wrong colour matrix. The takes stay as the
 * game drew them; the join grades them, and a still shows the same.
 *
 * A grade belongs to a place and an hour. Give two shots that are cut
 * together in one place the same one, by name.
 */

export interface Grade {
  /** Points from dark to light, `0/0 0.22/0.05 1/1`, as ffmpeg's `curves` reads them. */
  readonly curve?: string;
  /** 1 as drawn, 0 grey. */
  readonly saturation?: number;
}

/** Red, green and blue as the eye weighs them (BT.709). */
const WEIGHT = { r: 0.2126, g: 0.7152, b: 0.0722 } as const;

/** The ffmpeg filters of a grade, for a frame that is RGB already. */
export function gradeFilter({ curve, saturation = 1 }: Grade): string {
  const said: string[] = ['format=gbrp'];
  if (curve !== undefined) {
    if (!/^[\d./ ]+$/.test(curve)) throw new Error(`A curve is points like 0/0 1/1, not ${curve}`);
    said.push(`curves=all='${curve}'`);
  }
  if (saturation !== 1) {
    const from = (to: 'r' | 'g' | 'b'): string =>
      (['r', 'g', 'b'] as const)
        .map(
          (c) =>
            `${to}${c}=${(WEIGHT[c] * (1 - saturation) + (c === to ? saturation : 0)).toFixed(5)}`,
        )
        .join(':');
    said.push(`colorchannelmixer=${from('r')}:${from('g')}:${from('b')}`);
  }
  return said.join(',');
}
