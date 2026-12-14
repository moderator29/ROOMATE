/**
 * What a crossing sounds like: a door, a flight of stairs, the lift.
 *
 * Until 14 December every door in the game played the fridge, the lift
 * played the hour's chime and a stair was one running step
 * (`docs/design/SOUND.md` §16, leftover 8). The crossing is a thing that
 * happens in the world, so it gets the world's sounds: a handle and a
 * hinge, a glass door with a bell over it, a key in the lock at home, the
 * lift's doors either side of its bell, bare feet on the stairwell's tile
 * for as long as the climb takes.
 *
 * The plan is pure (`planCrossing`), so it is tested without a speaker. The
 * data is `CROSSING_CUES` in content.
 */

import {
  CROSSING_CUES,
  CROSSING_CUES_BY_PORTAL,
  type CrossingCue,
  type PortalKind,
} from '@roomate/content';
import { playSound } from './bus.ts';
import type { SoundId } from './sounds.ts';

export interface PlannedCue {
  readonly sound: SoundId;
  /** Seconds after the crossing begins. */
  readonly at: number;
  readonly gain: number;
}

/** The cues a portal uses: its own, or its kind's. */
export function cuesFor(portalId: string, kind: PortalKind): readonly CrossingCue[] {
  return CROSSING_CUES_BY_PORTAL[portalId] ?? CROSSING_CUES[kind];
}

/**
 * Every sound of one crossing, in time order.
 *
 * `hold` is the seconds until the new place is revealed: the end cues land
 * then. A repeating cue (the stair's steps) runs from its start up to the
 * reveal and never past it, so a short flight is a few steps and a long
 * one more.
 */
export function planCrossing(portalId: string, kind: PortalKind, hold: number): PlannedCue[] {
  const planned: PlannedCue[] = [];
  for (const cue of cuesFor(portalId, kind)) {
    const base = (cue.at === 'start' ? 0 : hold) + (cue.delay ?? 0);
    const gain = cue.gain ?? 1;
    if (cue.every === undefined) {
      planned.push({ sound: cue.sound, at: base, gain });
      continue;
    }
    for (let at = base; at < hold; at += cue.every) planned.push({ sound: cue.sound, at, gain });
  }
  return planned.sort((a, b) => a.at - b.at);
}

/** Play a plan: each cue at its moment, through the bus. */
export function playCrossing(plan: readonly PlannedCue[]): void {
  for (const cue of plan) {
    window.setTimeout(() => {
      playSound(cue.sound, { gain: cue.gain });
    }, cue.at * 1000);
  }
}
