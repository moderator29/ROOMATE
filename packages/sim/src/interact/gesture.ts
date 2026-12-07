/**
 * The small motions that make a raccoon look alive while it is doing nothing.
 *
 * A raccoon standing in the kitchen used to be a statue with a breathing
 * clip on it. This picks the little things it does instead — a look round, a
 * scratch, a shift of weight, a flick of the tail, a yawn when it is tired —
 * weighted by its personality and by the needs that are running out, so a
 * hungry raccoon reads as hungry before it says a word.
 *
 * Deterministic, as everything in `packages/sim` must be: the choice is a
 * pure function of the house seed, who is standing there and which slot of
 * the sim clock it is, so two clients and the server all see the same
 * raccoon scratch at the same minute. There is no RNG state to thread and no
 * timer anywhere — the client reads the chosen gesture and draws it over as
 * many frames as it likes.
 */

import { GESTURES, GESTURE_KINDS, type GestureKind, type PersonalityId } from '@roomate/content';
import { createRng, pickWeighted, seedFromString } from '../core/rng.js';
import type { Needs } from '../needs/needs.js';

/** A gesture, and the slot of the clock it belongs to. */
export interface Gesture {
  readonly kind: GestureKind;
  /** Absolute sim minute it starts: the client eases it in from there. */
  readonly startedMinute: number;
  readonly seconds: number;
}

/** Which slot of the idle clock an absolute sim minute falls in. */
export function gestureSlot(minute: number): number {
  return Math.floor(minute / GESTURES.everyMinutes);
}

/** `notice` is chosen by what happens, never by the dice. */
const CHOOSABLE: readonly GestureKind[] = GESTURE_KINDS.filter((kind) => kind !== 'notice');

/** How much a raccoon's own needs pull it towards one gesture over another. */
function needMultiplier(kind: GestureKind, needs: Needs): number {
  let times = 1;
  for (const rule of GESTURES.byNeed) {
    if (rule.gesture !== kind) continue;
    if (needs[rule.need] < rule.whenBelow) times *= rule.times;
  }
  return times;
}

function personalityMultiplier(kind: GestureKind, personality: PersonalityId): number {
  const table: Partial<Record<GestureKind, number>> = GESTURES.byPersonality[personality];
  return table[kind] ?? 1;
}

/** The weight one gesture carries for this raccoon right now. */
export function gestureWeight(kind: GestureKind, personality: PersonalityId, needs: Needs): number {
  return (
    GESTURES.weight[kind] * personalityMultiplier(kind, personality) * needMultiplier(kind, needs)
  );
}

/**
 * What this raccoon is doing with itself in the slot the clock is in, or
 * null when the answer is "standing still", which it often is.
 *
 * `who` is anything stable that tells one raccoon from another: an agent id,
 * or the player's. The same seed, raccoon and minute always give the same
 * answer.
 */
export function gestureFor(
  seed: number,
  who: string,
  minute: number,
  personality: PersonalityId,
  needs: Needs,
): Gesture | null {
  const slot = gestureSlot(minute);
  const rng = createRng(seed ^ seedFromString(`${who}:${slot}`));
  const options: readonly (GestureKind | null)[] = [null, ...CHOOSABLE];
  const picked = pickWeighted(rng, options, (kind) =>
    kind === null ? GESTURES.stillWeight : gestureWeight(kind, personality, needs),
  );
  const kind = picked.value ?? null;
  if (kind === null) return null;
  return {
    kind,
    startedMinute: slot * GESTURES.everyMinutes,
    seconds: GESTURES.seconds[kind],
  };
}

/**
 * Looking round at something that just happened nearby: somebody speaking,
 * an argument, a door. Null when it was too far away to notice.
 */
export function noticeGesture(distanceMetres: number, minute: number): Gesture | null {
  if (distanceMetres > GESTURES.noticeMetres) return null;
  return { kind: 'notice', startedMinute: minute, seconds: GESTURES.seconds.notice };
}

/** Something that just happened in the room, and who did it. */
export interface Happening {
  readonly actorId: string;
  readonly x: number;
  readonly z: number;
}

/**
 * The look one raccoon gives something that just happened near it.
 *
 * `FEEL.md` §12: the raccoons around you are people, and a person whose
 * flatmate speaks across the kitchen looks up. Nobody turns to watch
 * themselves talk, and nobody hears a word from the far end of the flat, so
 * the two rules here are: not the actor, and inside `noticeMetres`.
 *
 * Null means nothing worth turning for, and the caller falls back to
 * whatever `gestureFor` had this raccoon doing.
 */
export function noticeOf(
  who: string,
  x: number,
  z: number,
  happening: Happening | null,
  minute: number,
): Gesture | null {
  if (happening === null || happening.actorId === who) return null;
  return noticeGesture(Math.hypot(x - happening.x, z - happening.z), minute);
}
