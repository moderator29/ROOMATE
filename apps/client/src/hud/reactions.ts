/**
 * Who reacts, to what, and with which mark.
 *
 * The rule the whole layer rests on: **a reaction is raised by something that
 * really happened.** The founder's note on the phone applies here word for
 * word — a mark that appears because a timer went off, or because the room
 * looked quiet, is the same lie as a fake notification, and it is worse over
 * a head than it is on a screen, because it is drawn on a character.
 *
 * So there are exactly two sources, and both are events the flat already
 * publishes into `useGameStore`:
 *
 * 1. **The player's own mark.** `emote` is set by the emote button, and by
 *    the flat itself when a chore finishes. It is his reaction and it hangs
 *    over him.
 * 2. **The watchers of a spoken line.** When a bubble appears over a raccoon,
 *    every other raccoon standing within earshot of him reacts to it. The
 *    line is real, the distance is real, and that is the ring of watchers the
 *    experience references draw around whoever is performing: without it the
 *    speaker is talking to a room of statues.
 *
 * Nothing is random. The mark a watcher raises is a hash of the line's own id
 * and the watcher's name, so the same line read twice gives the same room —
 * which keeps this testable and keeps `Math.random` out of a view that is one
 * step from the simulation.
 */

import type { EmoteMark } from '@roomate/shared';
import type { CharacterId } from '@roomate/content';

/** How close a raccoon has to be to a speaker to react to him, in metres. */
export const EARSHOT_M = 4.2;

/** How long a watcher's mark stays up. Shorter than the line it answers. */
export const WATCHER_MS = 2_400;

/** How long before a mark is taken away the fade starts. */
export const REACTION_FADE_MS = 380;

/** Somebody in the flat, feeling something, right now. */
export interface Reaction {
  /** Stable while the reaction lives: the actor plus what caused it. */
  readonly key: string;
  /** The raccoon it hangs over. `local` is the player's own. */
  readonly actorId: string;
  readonly mark: EmoteMark;
  /** Page-clock millisecond it is taken away at. */
  readonly until: number;
}

/** The least a reaction layer needs to know about a raccoon in the room. */
export interface Standing {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
}

/** A line somebody is saying, as the store holds it. */
export interface Said {
  readonly id: number;
  readonly actorId: string;
  readonly bornAt: number;
}

/**
 * The four marks, in the order the protocol lists them.
 *
 * A watcher's choice is drawn from this set and from nowhere else: the mark
 * over a roommate's head is the same vocabulary as the one the player raises
 * himself, and the server already carries it.
 */
const MARKS: readonly EmoteMark[] = ['heart', 'question', 'alert', 'zzz'];

/**
 * Which mark this watcher raises at this line.
 *
 * Deterministic, from the line's id and the watcher's name. Two raccoons
 * watching the same line answer it differently, which is the thing that
 * stops a group reaction looking like a stadium wave; the same raccoon at
 * the same line always answers the same way, which is what makes it
 * testable.
 */
export function markForWatcher(lineId: number, watcherId: string): EmoteMark {
  let hash = lineId * 2_654_435_761;
  for (let i = 0; i < watcherId.length; i += 1) {
    hash = (hash ^ watcherId.charCodeAt(i)) * 16_777_619;
    hash |= 0;
  }
  const index = Math.abs(hash) % MARKS.length;
  return MARKS[index] ?? 'question';
}

/** Flat distance between two places in the room, in metres. */
function apart(a: Standing, b: Standing): number {
  return Math.hypot(a.x - b.x, a.z - b.z);
}

/**
 * Everybody in earshot of the speaker, nearest first.
 *
 * The speaker is never his own watcher: his bubble is his part of the moment.
 * A raccoon who is not in the room — which is to say further off than
 * earshot — is not pretended to have heard it.
 */
export function watchersOf(
  speakerId: string,
  cast: readonly Standing[],
  earshot = EARSHOT_M,
): readonly CharacterId[] {
  const speaker = cast.find((one) => one.id === speakerId);
  if (speaker === undefined) return [];
  return cast
    .filter((one) => one.id !== speakerId && apart(one, speaker) <= earshot)
    .sort((a, b) => apart(a, speaker) - apart(b, speaker))
    .map((one) => one.id);
}

/**
 * The reactions a new line raises, as rows ready to be held.
 *
 * `now` is the page clock rather than the line's own birth, because a line
 * the layer only notices a frame late should still be answered for its full
 * length.
 */
export function reactionsTo(
  line: Said,
  cast: readonly Standing[],
  now: number,
  earshot = EARSHOT_M,
): readonly Reaction[] {
  return watchersOf(line.actorId, cast, earshot).map((watcherId) => ({
    key: `say-${String(line.id)}-${watcherId}`,
    actorId: watcherId,
    mark: markForWatcher(line.id, watcherId),
    until: now + WATCHER_MS,
  }));
}

/**
 * The live rows, newest kept where two land on one head.
 *
 * Two marks over one raccoon is the thing that makes a crowded room
 * unreadable, so one actor carries one reaction and the newest wins: he has
 * just heard something more recent than whatever he was still answering.
 */
export function liveReactions(held: readonly Reaction[], now: number): readonly Reaction[] {
  const byActor = new Map<string, Reaction>();
  for (const one of held) {
    if (one.until <= now) continue;
    const standing = byActor.get(one.actorId);
    if (standing === undefined || one.until > standing.until) byActor.set(one.actorId, one);
  }
  return [...byActor.values()];
}

/** Whether a mark is close enough to its end to be fading. */
export function isLeaving(one: Reaction, now: number): boolean {
  return one.until - now <= REACTION_FADE_MS;
}
