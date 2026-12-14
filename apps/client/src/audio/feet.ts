/**
 * Which step plays for these feet on this floor at this pace.
 *
 * Raccoons go barefoot by default (CLAUDE.md §0), so the default step is a
 * bare paw: a soft pad, a little brighter on tile, muffled on a rug. Socks
 * are a quieter paw; slippers and sandals scuff; only shoes use the recorded
 * hard-soled steps. Pure, so the table is tested without a speaker.
 */

import type { Footwear } from '@roomate/content';
import type { SoundId } from './sounds.ts';
import type { Surface } from './surface.ts';

export interface Step {
  readonly sound: SoundId;
  readonly gain: number;
  readonly rate: number;
}

const SHOES: Readonly<Record<Surface, { readonly walk: SoundId; readonly run: SoundId }>> = {
  board: { walk: 'stepWalk', run: 'stepRun' },
  rug: { walk: 'stepRugWalk', run: 'stepRugRun' },
  tile: { walk: 'stepTileWalk', run: 'stepTileRun' },
  // Out of doors (Lane 29's surfaces), the nearest recorded sole until the
  // STEPS table gives each its own.
  stone: { walk: 'stepTileWalk', run: 'stepTileRun' },
  tarmac: { walk: 'stepWalk', run: 'stepRun' },
  grass: { walk: 'stepRugWalk', run: 'stepRugRun' },
};

/** How a soft foot changes with the floor: brighter on tile, damped on a rug. */
const SOFT: Readonly<Record<Surface, { readonly gain: number; readonly rate: number }>> = {
  board: { gain: 1, rate: 1 },
  tile: { gain: 1.05, rate: 1.12 },
  rug: { gain: 0.55, rate: 0.9 },
  stone: { gain: 1.05, rate: 1.06 },
  tarmac: { gain: 0.95, rate: 1 },
  grass: { gain: 0.5, rate: 0.85 },
};

export function stepFor(feet: Footwear, surface: Surface, running: boolean): Step {
  if (feet === 'shoes') {
    const sample = SHOES[surface];
    return { sound: running ? sample.run : sample.walk, gain: 1, rate: 1 };
  }
  const soft = SOFT[surface];
  const pace = running ? 1.25 : 1;
  if (feet === 'slippers' || feet === 'sandals') {
    return { sound: 'stepSlipper', gain: soft.gain * pace, rate: soft.rate };
  }
  const socks = feet === 'socks' ? 0.8 : 1;
  return { sound: 'stepBare', gain: soft.gain * pace * socks, rate: soft.rate };
}
