/**
 * How hard this device is finding the game, for whatever can draw less.
 *
 * Written by `AdaptiveQuality` from `qualitySteps.ts`, for this visit only.
 */

import { create } from 'zustand';
import type { QualityState } from './qualitySteps.ts';

interface Relief {
  /** Thin what can be thinned while the scene runs: the near crowd. */
  readonly strained: boolean;
  /** Scenes opened from now on draw a graphics tier down. */
  readonly tierDown: boolean;
  /** Fewer pixels were tried and made nothing faster: keep the sharp picture. */
  readonly keepSharp: boolean;
  /** Where the last scene left the pixel ladder; null until a scene has moved it. */
  readonly rung: Pick<QualityState, 'step' | 'best' | 'fpsAtHome'> | null;
}

export const useRelief = create<Relief>(() => ({
  strained: false,
  tierDown: false,
  keepSharp: false,
  rung: null,
}));

/**
 * Whether this browser may be relieved at all. One driven by a script is
 * taking a picture or a measurement, on a machine that can be a hundred
 * times slower than a phone, and has to get the whole scene.
 */
export function reliefAllowed(): boolean {
  return typeof navigator !== 'undefined' && !navigator.webdriver;
}
