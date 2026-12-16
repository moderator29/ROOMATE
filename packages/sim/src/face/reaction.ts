/**
 * Plays the faces a game event puts on a raccoon (`FACE_REACTIONS` in
 * `packages/content`). Pure: the caller keeps when the event happened and
 * passes the clock; nothing here reads the time.
 */

import { FACE_REACTIONS, type Expression, type FaceEvent, type FaceRole } from '@roomate/content';

export interface FaceReactionCue {
  readonly event: FaceEvent;
  readonly role: FaceRole;
  /** Sim seconds when it happened. */
  readonly at: number;
}

/** Seconds the whole run of beats lasts for this event and role. */
export function reactionSeconds(event: FaceEvent, role: FaceRole): number {
  return FACE_REACTIONS[event][role].reduce((sum, beat) => sum + beat.seconds, 0);
}

/**
 * The beat playing `now` seconds on the sim clock, or null before it starts
 * and once the run is over, so his own face comes back.
 */
export function reactionFace(cue: FaceReactionCue, now: number): Expression | null {
  let into = now - cue.at;
  if (into < 0) return null;
  for (const beat of FACE_REACTIONS[cue.event][cue.role]) {
    if (into < beat.seconds) return beat.expression;
    into -= beat.seconds;
  }
  return null;
}

/**
 * Who reacts to an event at `spot` and how: the raccoon it happened to as the
 * doer, everyone else within `metres` as a witness.
 */
export function reactionCues(
  event: FaceEvent,
  doerId: string | null,
  spot: { readonly x: number; readonly z: number },
  raccoons: readonly { readonly id: string; readonly x: number; readonly z: number }[],
  metres: number,
  at: number,
): ReadonlyMap<string, FaceReactionCue> {
  const out = new Map<string, FaceReactionCue>();
  for (const raccoon of raccoons) {
    if (raccoon.id === doerId) out.set(raccoon.id, { event, role: 'doer', at });
    else if (Math.hypot(raccoon.x - spot.x, raccoon.z - spot.z) <= metres)
      out.set(raccoon.id, { event, role: 'witness', at });
  }
  return out;
}
