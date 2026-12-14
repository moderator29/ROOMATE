/**
 * What a crossing sounds like: the thing being crossed, never the wipe.
 *
 * A door opens and, a moment later, shuts behind you; the grocer's glass
 * door rings its bell, and the key turns before home's door opens. Stairs
 * are bare feet on the stairwell's tile for as long as the climb holds. A
 * lift closes its doors, dings at the floor and opens. Each sound is placed
 * on the audio clock at its exact moment (`playCentred`), so nothing here
 * keeps a timer. (It used to be the fridge door for every door, the
 * interface's hour ding for the lift and one running step for three
 * flights of stairs.)
 *
 * The cues are data: `CROSSING_CUES` by kind, `CROSSING_CUES_BY_PORTAL` for
 * the doors that are not their kind's default (Lane 29's catalogue). The
 * plan is pure (`planCrossing`), so it is tested without a speaker.
 */

import {
  CROSSING_CUES,
  CROSSING_CUES_BY_PORTAL,
  type CrossingCue,
  type PortalKind,
} from '@roomate/content';
import { playCentred } from './engine/engine.ts';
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

/** Every sound any crossing can make, fetched when the engine starts. */
export const CROSSING_SOUNDS: readonly SoundId[] = [
  ...new Set(
    [...Object.values(CROSSING_CUES), ...Object.values(CROSSING_CUES_BY_PORTAL)].flatMap((cues) =>
      cues.map((cue) => cue.sound),
    ),
  ),
];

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

/** Play one crossing on the audio clock. */
export function playCrossing(portalId: string, kind: PortalKind, hold: number): void {
  for (const cue of planCrossing(portalId, kind, hold)) playCentred(cue.sound, cue.at, cue.gain);
}
