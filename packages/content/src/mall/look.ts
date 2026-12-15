/**
 * The mall's own lean on the shared look (`render/look.ts`, district
 * `mall`). Outside, night is graded cool and blue; inside the mall after
 * dark the light is its own warm lamps, so the night grade is pulled warm
 * and the mid-tones kept open: pools of 3000 K light on dark stone, not a
 * blue street. `night` is how far into the night grade an hour is, 0 by day
 * to 1 after dusk.
 */

import type { Grade } from '../render/look.js';

export const MALL_NIGHT_LEAN = {
  temperature: 0.55,
  saturation: 0.04,
  contrast: 0.06,
  gamma: 0.04,
  /** Lifts the shadows' warmth, so the dark reads amber rather than navy. */
  lift: [0.012, 0.004, -0.02] as const,
} as const;

/** 0 by day, 1 at night, easing across dusk and dawn. */
export function mallNightness(hour: number): number {
  const h = ((hour % 24) + 24) % 24;
  if (h >= 20 || h < 5.5) return 1;
  if (h >= 18) return (h - 18) / 2;
  if (h < 7) return 1 - (h - 5.5) / 1.5;
  return 0;
}

/** The mall's grade: the shared one, leant warm as the night comes in. */
export function mallGrade(shared: Grade, hour: number): Grade {
  const n = mallNightness(hour);
  const lean = MALL_NIGHT_LEAN;
  return {
    ...shared,
    temperature: shared.temperature + lean.temperature * n,
    saturation: shared.saturation + lean.saturation * n,
    contrast: shared.contrast + lean.contrast * n,
    gamma: shared.gamma + lean.gamma * n,
    lift: [
      shared.lift[0] + lean.lift[0] * n,
      shared.lift[1] + lean.lift[1] * n,
      Math.max(0, shared.lift[2] + lean.lift[2] * n),
    ],
  };
}
