/**
 * What a crossing sounds like: the thing being crossed, never the wipe.
 *
 * A door opens and, a moment later, shuts behind you. Stairs are steps on a
 * hard stair, at a walking pace, for as long as the crossing holds. A lift
 * closes its doors, hums, dings at the floor and opens. Each sound is placed
 * on the audio clock at its exact moment, so nothing here keeps a timer.
 * (It used to be the fridge door for every door, the interface's hour ding
 * for the lift and one running step for three flights of stairs.)
 */

import { AUDIO_MIX, type PortalKind } from '@roomate/content';
import { playCentred } from './engine/engine.ts';
import type { SoundId } from './sounds.ts';

/** Fetched when the engine starts, so the first door is not silent. */
export const CROSSING_SOUNDS: readonly SoundId[] = [
  'doorOpen',
  'doorClose',
  'stepTileWalk',
  'slideOpen',
  'slideClose',
  'liftRide',
  'liftDing',
];

/** A stair is climbed a shade slower than the flat is walked. */
const STAIR_PACE = 0.85;

export function playCrossing(kind: PortalKind, seconds: number): void {
  switch (kind) {
    case 'door':
    case 'street': {
      playCentred('doorOpen');
      playCentred('doorClose', Math.min(0.55, Math.max(0.3, seconds * 0.8)));
      return;
    }
    case 'stair': {
      const cadence = AUDIO_MIX.walkCadence * STAIR_PACE;
      const steps = Math.max(2, Math.floor(seconds * cadence));
      for (let step = 0; step < steps; step += 1) {
        const off = step % 2 === 1;
        playCentred('stepTileWalk', step / cadence, off ? AUDIO_MIX.offFoot.gain : 1);
      }
      return;
    }
    case 'lift': {
      playCentred('slideClose');
      // The car moving in its shaft, under the whole ride.
      playCentred('liftRide', 0.35, Math.min(1, Math.max(0.4, seconds / 4)));
      playCentred('liftDing', Math.max(0.3, seconds - 0.55));
      playCentred('slideOpen', Math.max(0.5, seconds - 0.3));
      return;
    }
  }
}
