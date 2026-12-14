/**
 * Which step plays for these feet on this floor at this pace.
 *
 * The one rule for footsteps: what is on the feet (`feetOf`) and what is
 * underfoot pick a cell of `STEPS` in content. A surface with no cell for
 * these feet falls back to its nearest surface, then to bare feet on
 * boards, so a missing recording changes the sound, never silences it.
 */

import {
  STEPS,
  STEP_DEFAULT,
  STEP_SURFACE_FALLBACK,
  type Footwear,
  type StepCell,
  type StepSurface,
} from '@roomate/content';
import type { SoundId } from './sounds.ts';

export interface Step {
  readonly sound: SoundId;
  readonly gain: number;
  readonly rate: number;
}

function cellFor(feet: Footwear, surface: StepSurface): StepCell {
  const row = STEPS[feet];
  const fallback = STEP_SURFACE_FALLBACK[surface];
  return row[surface] ?? row[fallback] ?? row[STEP_SURFACE_FALLBACK[fallback]] ?? STEP_DEFAULT;
}

export function stepFor(feet: Footwear, surface: StepSurface, running: boolean): Step {
  const cell = cellFor(feet, surface);
  return {
    sound: running ? cell.run : cell.walk,
    gain: cell.gain * (running ? (cell.runGain ?? 1) : 1),
    rate: cell.rate,
  };
}
