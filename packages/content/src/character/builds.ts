/**
 * The builds a player steps through in Create Your Raccoon.
 *
 * The board's personality row is a `<` value `>` stepper, and build reads
 * the same way: one named shape at a time rather than two sliders, which is
 * what fits a phone held sideways. The numbers are the same `CharacterBuild`
 * the scene scales the raccoon by, kept inside `BUILD_RANGE` so no preset
 * can make a raccoon that a slider could not.
 */

import { clampBuild, type CharacterBuild } from '../characters.js';
import { CHARACTER_SIZE } from '../size.js';

export interface BuildPreset {
  readonly id: string;
  /** One or two words. It sits between two arrows on a 390px screen. */
  readonly name: string;
  readonly build: CharacterBuild;
}

export const BUILD_PRESETS: readonly BuildPreset[] = [
  { id: 'small', name: 'Small', build: clampBuild({ height: 0.9, girth: 0.95 }) },
  { id: 'lean', name: 'Lean', build: clampBuild({ height: 1.01, girth: 0.9 }) },
  { id: 'average', name: 'Average', build: clampBuild({ height: 1, girth: 1 }) },
  { id: 'sturdy', name: 'Sturdy', build: clampBuild({ height: 1.01, girth: 1.1 }) },
  { id: 'heavy', name: 'Heavy set', build: clampBuild({ height: 0.95, girth: 1.15 }) },
  { id: 'tall', name: 'Tall', build: clampBuild({ height: 1.04, girth: 1.02 }) },
  { id: 'big', name: 'Big', build: clampBuild({ height: 1.05, girth: 1.12 }) },
  {
    id: 'young',
    name: 'Young',
    build: clampBuild({ height: CHARACTER_SIZE.young.height, girth: 0.94, young: true }),
  },
] as const;

export const DEFAULT_BUILD_PRESET_ID = 'average';

/** The preset a build is, or the nearest one when it came from a slider. */
export function buildPresetFor(build: CharacterBuild): BuildPreset {
  let best = BUILD_PRESETS[0];
  if (best === undefined) throw new Error('No build presets are defined.');
  let bestGap = Number.POSITIVE_INFINITY;
  for (const preset of BUILD_PRESETS) {
    if ((preset.build.young === true) !== (build.young === true)) continue;
    const gap =
      Math.abs(preset.build.height - build.height) + Math.abs(preset.build.girth - build.girth);
    if (gap < bestGap) {
      bestGap = gap;
      best = preset;
    }
  }
  return best;
}
