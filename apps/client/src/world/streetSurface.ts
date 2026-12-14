/**
 * What a raccoon is walking on, out of doors.
 *
 * The flat has had footsteps since it had an ear, and the street has had
 * none: `Footsteps` was mounted inside `HouseScene` only, so the front door
 * was the point where the game stopped making the one sound a player makes
 * themselves. The city's bed and its rain have been playing out here for a
 * while (the sound engine, `apps/client/src/audio/engine/`), which is why the street
 * was not silent — but a bed is weather, not a body. Nothing answered the
 * stick.
 *
 * No new samples: paving is the hard step the bathroom tile already is, and
 * tarmac is the duller board. Two surfaces the game has already downloaded,
 * so the street's ear costs no bytes at all — and the difference between
 * them is audible the moment a player steps off a kerb, which is the point.
 *
 * The geometry is `districtSurfaceAt` in `packages/world`, tested there
 * against the real Market Row. This file is only the mapping from a ground
 * to a sample, which is the one half of it the renderer owns.
 */

import { districtSurfaceAt, type DistrictLayout } from '@roomate/world';
import type { Surface } from '../audio/surface.ts';

/** Which of the flat's three footstep beds each outdoor ground borrows. */
const SOUND_OF = {
  /** Paving stone: the hardest, brightest step in the set. */
  pavement: 'tile',
  /** Tarmac: duller and softer than stone, which is what `board` is. */
  road: 'board',
  /** Anything past the streets themselves. Soft, so it is the rug. */
  ground: 'rug',
} as const satisfies Record<string, Surface>;

/** A reader for `Footsteps`, bound to one district. */
export function streetSurfaceOf(layout: DistrictLayout): (x: number, z: number) => Surface {
  return (x, z) => SOUND_OF[districtSurfaceAt(layout, x, z)];
}
