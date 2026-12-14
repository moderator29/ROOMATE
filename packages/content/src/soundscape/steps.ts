/**
 * Every footstep, by what is on the feet and what is underfoot.
 *
 * One table, one rule (`stepFor` in `audio/feet.ts`): the feet come from
 * `feetOf` (the raccoon's own art, unless something worn covers it), the
 * surface from the floor or the district under him. Raccoons go barefoot by
 * default (CLAUDE.md §0). Lane 29 fills cells with recordings; a cell left
 * empty falls back to the nearest surface (`STEP_SURFACE_FALLBACK`) and then
 * to bare feet on boards, changing only gain and rate, so a missing
 * recording is never silence.
 */

import type { AudioLevelName } from '../audio.js';
import type { Footwear } from '../footwear.js';

export type StepSurface = 'board' | 'tile' | 'rug' | 'paving' | 'grass';

export interface StepCell {
  readonly walk: AudioLevelName;
  readonly run: AudioLevelName;
  /** On top of the sound's own level. */
  readonly gain: number;
  readonly rate: number;
  /** Extra weight at a run, for a soft foot that has no run take of its own. */
  readonly runGain?: number;
}

/** Where to look when a surface has no cell for these feet. */
export const STEP_SURFACE_FALLBACK: Readonly<Record<StepSurface, StepSurface>> = {
  board: 'board',
  tile: 'board',
  rug: 'board',
  paving: 'tile',
  grass: 'rug',
};

const bare = (gain: number, rate: number): StepCell => ({
  walk: 'stepBare',
  run: 'stepBare',
  gain,
  rate,
  runGain: 1.25,
});
const slipper = (gain: number, rate: number): StepCell => ({
  walk: 'stepSlipper',
  run: 'stepSlipper',
  gain,
  rate,
  runGain: 1.25,
});

/** The default foot on the default floor: where every fallback ends. */
export const STEP_DEFAULT: StepCell = bare(1, 1);

export const STEPS: Readonly<Record<Footwear, Partial<Record<StepSurface, StepCell>>>> = {
  none: {
    board: STEP_DEFAULT,
    tile: bare(1.05, 1.12),
    rug: bare(0.55, 0.9),
    paving: bare(1, 1.05),
  },
  socks: { board: bare(0.8, 0.98), tile: bare(0.84, 1.08), rug: bare(0.45, 0.9) },
  slippers: { board: slipper(1, 1), tile: slipper(1.05, 1.1), rug: slipper(0.55, 0.9) },
  sandals: { board: slipper(1.1, 1.05), tile: slipper(1.15, 1.15), rug: slipper(0.6, 0.95) },
  shoes: {
    board: { walk: 'stepWalk', run: 'stepRun', gain: 1, rate: 1 },
    tile: { walk: 'stepTileWalk', run: 'stepTileRun', gain: 1, rate: 1 },
    rug: { walk: 'stepRugWalk', run: 'stepRugRun', gain: 1, rate: 1 },
  },
};
