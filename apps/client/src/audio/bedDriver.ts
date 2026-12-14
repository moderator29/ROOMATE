/**
 * One looping bed driven towards a target gain, started only while it is
 * audible and stopped once it has faded out.
 *
 * The pattern `useCityTone` uses, in one place for Lane 29's hooks: a loop
 * that is silent most of the time (the night bed by day, the fountain from
 * across the Row) must not hold a decoded voice open, and a loop that
 * arrives must ease in rather than start at full level.
 */

import { loopSound, setSoundGain, stopSound } from './bus.ts';
import type { SoundId } from './sounds.ts';

/** How much of the way to the target one reading travels. */
const EASE = 0.22;

/** Sixty decibels down: inaudible under anything else, so it can stop. */
const SILENT = 0.001;

export interface BedDriver {
  /** Ease towards a gain, 0 to 1. Call a few times a second. */
  readonly drive: (target: number) => void;
  /** Stop at once, for when the place itself goes away. */
  readonly stop: () => void;
}

export function bedDriver(id: SoundId): BedDriver {
  let gain = 0;
  let running = false;
  const stop = (): void => {
    gain = 0;
    setSoundGain(id, 0);
    if (running) stopSound(id);
    running = false;
  };
  return {
    drive: (target) => {
      gain += (target - gain) * EASE;
      if (target <= SILENT && gain <= SILENT) {
        if (running) stop();
        gain = 0;
        return;
      }
      setSoundGain(id, gain);
      // Asked every reading: audio only unlocks inside the first tap.
      loopSound(id);
      running = true;
    },
    stop,
  };
}
