/**
 * Comedy and the player who has only just walked in.
 *
 * Alone, the game does not start a scene on somebody who is still finding
 * the stick: not for their first twenty seconds, and not until they have
 * walked a metre (`COMEDY_TUNING.arrival`, the same numbers). A room has
 * several players arriving at different times, so the same gate is kept for
 * each of them, and three rules say what the flat does about it:
 *
 * 1. While anybody present is still inside their own gate, the director
 *    does not look and does not roll: a household waits for its newest
 *    member.
 * 2. But only for `COMEDY_ROOM.householdWaitSeconds`: one idle joiner does
 *    not freeze comedy for everyone.
 * 3. A player still inside their gate is never cast, waited for or not.
 *
 * Pure: the room passes the time and the positions in.
 */

import { COMEDY_ROOM, COMEDY_TUNING } from '@roomate/content';
import { seedFromString, simMinutesFor } from '@roomate/sim';

export interface Arrival {
  /** When they walked in, on the room's own clock, in milliseconds. */
  readonly atMs: number;
  /** Where they came in. */
  readonly from: { readonly x: number; readonly z: number };
  readonly walked: boolean;
}

export function arriveAt(atMs: number, x: number, z: number): Arrival {
  return { atMs, from: { x, z }, walked: false };
}

/** Note where they are now. Once walked, always walked. */
export function stepArrival(arrival: Arrival, x: number, z: number): Arrival {
  if (arrival.walked) return arrival;
  const far =
    Math.hypot(x - arrival.from.x, z - arrival.from.z) >= COMEDY_TUNING.arrival.walkedMetres;
  return far ? { ...arrival, walked: true } : arrival;
}

/** Still arriving: too new, or not yet walked. */
export function gated(arrival: Arrival, nowMs: number): boolean {
  return !arrival.walked || nowMs - arrival.atMs < COMEDY_TUNING.arrival.quietSeconds * 1000;
}

export interface ComedyGate {
  /** The director neither looks nor rolls this tick. */
  readonly arriving: boolean;
  /** Who may be cast: everybody present who is through their own gate. */
  readonly castable: readonly string[];
}

/** What the gate says of a flat, from everybody present in it. */
export function comedyGate(present: ReadonlyMap<string, Arrival>, nowMs: number): ComedyGate {
  const castable: string[] = [];
  let arriving = false;
  for (const [id, arrival] of present) {
    if (!gated(arrival, nowMs)) {
      castable.push(id);
      continue;
    }
    // Waited for, until the household has waited long enough for this one.
    if (nowMs - arrival.atMs < COMEDY_ROOM.householdWaitSeconds * 1000) arriving = true;
  }
  return { arriving, castable };
}

/**
 * The seed of one room's comedy. The flat's code alone made every room of
 * that code open on the same scene; the room's own id makes each session
 * its own, and it is still a seed: the same room replays the same dice.
 */
export function comedySeedFor(code: string, roomId: string): number {
  return seedFromString(`${code}:${roomId}`);
}

/** A choice sheet the room has been told is up. */
export interface SheetHold {
  readonly runId: string;
  readonly sessionId: string;
  readonly openedMs: number;
  /** When it came down again, if it has. */
  readonly closedMs: number | null;
  /** How far into the hold the bit's clock has already been put back, in milliseconds. */
  readonly spentMs: number;
}

/**
 * How many sim minutes to put a waiting bit's clock back by now, and the
 * hold with that much spent. The hold lasts while the sheet is up, and for
 * the reading time at most however long it stays up.
 */
export function stepSheetHold(
  hold: SheetHold,
  nowMs: number,
): { readonly hold: SheetHold; readonly minutes: number } {
  const until = Math.min(hold.closedMs ?? nowMs, nowMs);
  const held = Math.min(Math.max(0, until - hold.openedMs), COMEDY_TUNING.choiceReadSeconds * 1000);
  const fresh = held - hold.spentMs;
  if (fresh <= 0) return { hold, minutes: 0 };
  return { hold: { ...hold, spentMs: held }, minutes: simMinutesFor(fresh / 1000) };
}
