/**
 * A colour grade baked into a 3D lookup table (`Grade` in content).
 *
 * The grade runs on the CPU once per change, into a small table the post
 * stack samples per pixel (`LUT3DEffect`), so a phone pays one texture read
 * for the whole grade. Values are display-referred (after tone mapping),
 * red fastest, then green, then blue, the layout `LookupTexture` reads.
 */

import type { Grade } from '@roomate/content';

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/** One channel's lift, gain, curve and contrast: its own, whatever the other two are. */
function curved(grade: Grade, channel: number, value: number): number {
  const lift = grade.lift[channel] ?? 0;
  const gain = grade.gain[channel] ?? 1;
  const lifted = value * gain + lift * (1 - value);
  return (Math.pow(clamp01(lifted), 1 / grade.gamma) - 0.5) * (1 + grade.contrast) + 0.5;
}

/** One colour through the grade, each channel 0 to 1. */
export function gradeColour(
  grade: Grade,
  rgb: readonly [number, number, number],
): readonly [number, number, number] {
  return mixed(grade, curved(grade, 0, rgb[0]), curved(grade, 1, rgb[1]), curved(grade, 2, rgb[2]));
}

/** The three together: saturation, then warmth. */
function mixed(grade: Grade, r: number, g: number, b: number): readonly [number, number, number] {
  const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
  const s = 1 + grade.saturation;
  const warm = grade.temperature * 0.08;
  return [
    clamp01((luma + (r - luma) * s) * (1 + warm)),
    clamp01(luma + (g - luma) * s),
    clamp01((luma + (b - luma) * s) * (1 - warm)),
  ];
}

/**
 * The whole table, as RGBA bytes for a `size`³ lookup texture. It is baked
 * again every five minutes of the game's day, in the middle of a frame, so
 * each channel's curve is worked out once a row and not once a colour.
 */
export function bakeGradeLut(grade: Grade, size: number): Uint8Array {
  const data = new Uint8Array(size * size * size * 4);
  const [red, green, blue] = [0, 1, 2].map((channel) =>
    Float64Array.from({ length: size }, (_, i) => curved(grade, channel, i * (1 / (size - 1)))),
  );
  let at = 0;
  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        const [or, og, ob] = mixed(grade, red?.[r] ?? 0, green?.[g] ?? 0, blue?.[b] ?? 0);
        data[at] = Math.round(or * 255);
        data[at + 1] = Math.round(og * 255);
        data[at + 2] = Math.round(ob * 255);
        data[at + 3] = 255;
        at += 4;
      }
    }
  }
  return data;
}

/** The grade that changes nothing. */
export const NEUTRAL_GRADE: Grade = {
  lift: [0, 0, 0],
  gain: [1, 1, 1],
  gamma: 1,
  contrast: 0,
  saturation: 0,
  temperature: 0,
};
