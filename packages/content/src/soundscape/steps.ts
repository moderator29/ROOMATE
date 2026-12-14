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

export type StepSurface = 'board' | 'tile' | 'rug' | 'paving' | 'tarmac' | 'grass';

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
  tarmac: 'paving',
  grass: 'rug',
};

/**
 * A bare foot is a pad (Lane 29's recordings, three takes each): softer than
 * a shoe, and a run is the same pad landing harder rather than a second take.
 */
const pad = (sound: AudioLevelName, gain: number, rate: number): StepCell => ({
  walk: sound,
  run: sound,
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
export const STEP_DEFAULT: StepCell = pad('padBoard', 1, 1);

export const STEPS: Readonly<Record<Footwear, Partial<Record<StepSurface, StepCell>>>> = {
  none: {
    board: STEP_DEFAULT,
    tile: pad('padTile', 1, 1),
    rug: pad('padRug', 1, 1),
    paving: pad('padStone', 1, 1),
    // The road: the paving pad, a shade duller.
    tarmac: pad('padStone', 0.85, 0.9),
    grass: pad('padGrass', 1, 1),
  },
  // Socks: the same pad, duller and quieter.
  socks: {
    board: pad('padBoard', 0.75, 0.95),
    tile: pad('padTile', 0.75, 0.95),
    rug: pad('padRug', 0.7, 0.95),
    paving: pad('padStone', 0.75, 0.95),
    tarmac: pad('padStone', 0.65, 0.86),
    grass: pad('padGrass', 0.75, 0.95),
  },
  slippers: {
    board: slipper(1, 1),
    tile: slipper(1.05, 1.1),
    rug: slipper(0.55, 0.9),
    paving: slipper(1.05, 1.05),
    tarmac: slipper(0.95, 0.95),
    grass: pad('padGrass', 0.85, 1),
  },
  // Sandals: a soft sole with a light slap, brighter than a slipper.
  sandals: {
    board: slipper(1.1, 1.05),
    tile: slipper(1.15, 1.15),
    rug: slipper(0.6, 0.95),
    paving: slipper(1.15, 1.1),
    tarmac: slipper(1.05, 1),
    grass: pad('padGrass', 0.9, 1.05),
  },
  shoes: {
    board: { walk: 'stepWalk', run: 'stepRun', gain: 1, rate: 1 },
    tile: { walk: 'stepTileWalk', run: 'stepTileRun', gain: 1, rate: 1 },
    rug: { walk: 'stepRugWalk', run: 'stepRugRun', gain: 1, rate: 1 },
    paving: { walk: 'stepTileWalk', run: 'stepTileRun', gain: 1, rate: 0.94 },
    tarmac: { walk: 'stepWalk', run: 'stepRun', gain: 1, rate: 1 },
    grass: { walk: 'stepRugWalk', run: 'stepRugRun', gain: 0.9, rate: 0.9 },
  },
};
