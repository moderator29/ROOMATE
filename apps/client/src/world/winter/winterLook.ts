/**
 * The hour's own grade, turned cold for winter (`WINTER.grade`). Pure, so
 * the street's look and its test read the same answer.
 */

import { type Color } from 'three';
import { WINTER, type Grade } from '@roomate/content';

export function winterGrade(grade: Grade): Grade {
  const lift = WINTER.grade.lift;
  return {
    ...grade,
    lift: [grade.lift[0] + lift[0], grade.lift[1] + lift[1], grade.lift[2] + lift[2]],
    gamma: grade.gamma * WINTER.grade.gamma,
    saturation: grade.saturation + WINTER.grade.saturation,
    temperature: grade.temperature + WINTER.grade.temperature,
  };
}

/** Relative luminance of a linear colour. */
function luma(colour: Color): number {
  return colour.r * 0.2126 + colour.g * 0.7152 + colour.b * 0.0722;
}

/**
 * The hour's fog turned cold: it takes the cold colour's hue, at the hour's
 * own brightness, `mix` of the way. A fixed cold colour lifted the night air
 * to a pale daytime blue, so after dark every tower behind the first block
 * stood as a grey slab instead of a dark mass with lit windows in it
 * (16 December, "looks dry"). Written into `out`, which is returned.
 */
export function coldFog(own: Color, cold: Color, mix: number, out: Color): Color {
  const coldLuma = luma(cold);
  const scale = coldLuma > 0 ? Math.min(1, luma(own) / coldLuma) : 1;
  const r = cold.r * scale;
  const g = cold.g * scale;
  const b = cold.b * scale;
  out.setRGB(own.r + (r - own.r) * mix, own.g + (g - own.g) * mix, own.b + (b - own.b) * mix);
  return out;
}
