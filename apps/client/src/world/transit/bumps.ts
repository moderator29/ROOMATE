/**
 * What a bump sounds like.
 *
 * The sim says what the car met and how fast (`stepDriveAmong`); this says
 * which sound that is. Nothing is ever damaged in this game: a kerb is a
 * thump, a wall is a duller one, and another vehicle answers with its horn,
 * which is the joke.
 *
 * The thump is the car-door sound played low and slow. A recorded bumper
 * thud is on the sound lane's list; until it lands this is the stand-in.
 */

import type { Bump } from '@roomate/sim';
import type { SoundId } from '../../audio/sounds.ts';
import type { PlayOptions } from '../../audio/bus.ts';

export interface BumpCue {
  readonly sound: SoundId;
  readonly options: PlayOptions;
}

/** Louder the faster it arrived, between these two gains, by this pace. */
const QUIET = 0.35;
const LOUD = 0.9;
const LOUD_AT_MPS = 9;

export function bumpSound(bump: Bump): BumpCue {
  const share = Math.min(1, bump.speedMps / LOUD_AT_MPS);
  const gain = QUIET + (LOUD - QUIET) * share;
  if (bump.what === 'vehicle') return { sound: 'hornCar', options: { gain } };
  return { sound: 'carDoor', options: { gain, rate: bump.what === 'kerb' ? 0.8 : 0.62 } };
}
