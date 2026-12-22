/**
 * Who is using which shared thing, decided in one place.
 *
 * Two players must never sit in one chair. A player asks to hold a thing;
 * this says yes or no from what the room already holds and where the asker
 * stands, and it lets go for a player who leaves, drops, walks off or stops
 * asking. The room keeps the map and mirrors it into its state; nothing
 * here touches a socket or reads a clock, so the rules run in a test
 * without a server.
 *
 * Which seat is free is not decided here. That is `reservations.ts` in the
 * simulation, the same rule the flatmates' own minds use, so a player and a
 * roommate can never be told different things about one sofa.
 */

import { HOLDS } from '@roomate/content';
import { isFreeFor, reserve, seatOf, seatSlot, type Reservations } from '@roomate/sim';
import type { ClaimRefusal, HoldEnd, HoldPhase, InteractVerb } from '@roomate/shared';

export interface Point {
  readonly x: number;
  readonly z: number;
}

export interface Hold {
  /** The key it is held under: the object id, or `sofa#1` for one seat. */
  readonly slot: string;
  readonly objectId: string;
  readonly seat: number;
  readonly by: string;
  readonly verb: InteractVerb;
  readonly phase: HoldPhase;
  /** Server milliseconds after which the hold is let go. */
  readonly until: number;
  /**
   * The points that count as being at the thing. Empty until the holder has
   * arrived, for a thing the server has no data for.
   */
  readonly near: readonly Point[];
  /** True while the holder's connection is down. */
  readonly dropped: boolean;
}

export type Holds = ReadonlyMap<string, Hold>;

export const NO_HOLDS: Holds = new Map();

/** Uses that take the thing along with the holder, so there is no spot to walk away from. */
const MOVES_WITH_HOLDER: ReadonlySet<InteractVerb> = new Set<InteractVerb>(['drive']);

/**
 * What the room knows about the thing being asked for.
 *
 * `known`: the room has the furniture's data, so the server counts the seats
 * and checks the distance. `unlisted`: a shared place, whose furniture the
 * server does not hold; the asker names the seat and the place they stood
 * when they arrived becomes the point the leash is measured from.
 */
export type Holdable =
  | {
      readonly kind: 'known';
      /** How many it takes at once, used this way. */
      readonly capacity: number;
      /** Where a body stands to use it, and where the thing itself is. */
      readonly near: readonly Point[];
      /**
       * Elbow room, from the bodies contract. False when using this thing
       * would put the asker inside somebody who holds another thing: the
       * armchair pushed up against an occupied sofa. Absent: not checked.
       */
      readonly roomAmong?: (others: Reservations) => boolean;
      /**
       * The last look on arriving. False while somebody else is standing
       * where this body would be, in `seat`, coming from `at`. Absent: not
       * checked.
       */
      readonly clearAt?: (seat: number, at: Point) => boolean;
    }
  | { readonly kind: 'unlisted' };

export interface Ask {
  readonly by: string;
  readonly objectId: string;
  readonly verb: InteractVerb;
  /** Read only for an unlisted thing. */
  readonly seat?: number | undefined;
  /** Where the asker is, as the server holds it. */
  readonly at: Point;
  readonly now: number;
}

export type Claimed =
  | {
      readonly ok: true;
      readonly holds: Holds;
      readonly hold: Hold;
      /** Other things this player was holding, let go to take this one. */
      readonly released: readonly Hold[];
    }
  | { readonly ok: false; readonly code: ClaimRefusal; readonly by?: string | undefined };

function distanceToNearest(at: Point, points: readonly Point[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (const point of points) {
    least = Math.min(least, Math.hypot(at.x - point.x, at.z - point.z));
  }
  return least;
}

/** The simulation's view of the same holds: slot to holder. */
function asReservations(holds: Holds): Reservations {
  const out: Record<string, string> = {};
  for (const hold of holds.values()) out[hold.slot] = hold.by;
  return out;
}

function holdOf(holds: Holds, by: string, objectId: string): Hold | undefined {
  for (const hold of holds.values()) {
    if (hold.by === by && hold.objectId === objectId) return hold;
  }
  return undefined;
}

function settledUntil(now: number): number {
  return now + HOLDS.leaseSeconds * 1000;
}

/** Asking again for a thing already held: arrive, or keep it alive. */
function renew(holds: Holds, held: Hold, ask: Ask, holdable: Holdable): Claimed {
  let next: Hold = held;
  if (held.phase === 'settled') {
    next = { ...held, until: settledUntil(ask.now), dropped: false };
  } else if (holdable.kind === 'unlisted') {
    // The server cannot see the thing, so arriving is the holder saying so:
    // where they stand now is what the leash is measured from.
    next = {
      ...held,
      phase: 'settled',
      near: [ask.at],
      until: settledUntil(ask.now),
      dropped: false,
    };
  } else if (
    distanceToNearest(ask.at, held.near) <= HOLDS.arriveMetres &&
    holdable.clearAt?.(held.seat, ask.at) !== false
  ) {
    next = { ...held, phase: 'settled', until: settledUntil(ask.now), dropped: false };
  }
  // Still walking, or somebody is standing in the way: the deadline it was
  // given stands. Asking does not buy time.
  if (next === held) return { ok: true, holds, hold: held, released: [] };
  const map = new Map(holds);
  map.set(next.slot, next);
  return { ok: true, holds: map, hold: next, released: [] };
}

/**
 * Decide one claim.
 *
 * A player holds one thing at a time: taking a second lets go of the first,
 * and only once the second is really theirs.
 */
export function claimHold(holds: Holds, ask: Ask, holdable: Holdable): Claimed {
  const held = holdOf(holds, ask.by, ask.objectId);
  if (held !== undefined && held.verb === ask.verb) return renew(holds, held, ask, holdable);

  // Judged as if this player held nothing: what they hold now goes if this
  // is granted, including the same thing used another way (sit, then nap).
  const others = new Map<string, Hold>();
  const mine: Hold[] = [];
  for (const hold of holds.values()) {
    if (hold.by === ask.by) mine.push(hold);
    else others.set(hold.slot, hold);
  }

  let slot: string;
  let seat: number;
  let near: readonly Point[];
  let arrived: boolean;

  if (holdable.kind === 'known') {
    const away = distanceToNearest(ask.at, holdable.near);
    if (away > HOLDS.claimMetres) return { ok: false, code: 'too-far' };
    const reservations = asReservations(others);
    if (!isFreeFor(reservations, ask.objectId, ask.by, holdable.capacity)) {
      const holder = [...others.values()].find((hold) => hold.objectId === ask.objectId);
      return { ok: false, code: 'taken', by: holder?.by };
    }
    // Free, but no room to use it beside whoever is on the next thing.
    if (holdable.roomAmong?.(reservations) === false) return { ok: false, code: 'taken' };
    const reserved = reserve(reservations, ask.objectId, ask.by, holdable.capacity);
    const got = seatOf(reserved, ask.objectId, ask.by);
    if (got === undefined) return { ok: false, code: 'taken' };
    seat = got;
    slot = seatSlot(ask.objectId, seat, holdable.capacity);
    near = holdable.near;
    arrived = away <= HOLDS.arriveMetres && holdable.clearAt?.(seat, ask.at) !== false;
  } else {
    seat = ask.seat ?? 0;
    slot = `${ask.objectId}#${String(seat)}`;
    const holder = others.get(slot);
    if (holder !== undefined) return { ok: false, code: 'taken', by: holder.by };
    near = [];
    arrived = false;
  }

  const hold: Hold = {
    slot,
    objectId: ask.objectId,
    seat,
    by: ask.by,
    verb: ask.verb,
    phase: arrived ? 'settled' : 'approach',
    until: arrived ? settledUntil(ask.now) : ask.now + HOLDS.approachSeconds * 1000,
    near,
    dropped: false,
  };
  others.set(slot, hold);
  return { ok: true, holds: others, hold, released: mine };
}

export interface Released {
  readonly holds: Holds;
  readonly released: readonly Hold[];
}

/** Let go of one thing this player holds, or of everything they hold. */
export function releaseHolds(holds: Holds, by: string, objectId?: string): Released {
  const next = new Map<string, Hold>();
  const released: Hold[] = [];
  for (const hold of holds.values()) {
    if (hold.by === by && (objectId === undefined || hold.objectId === objectId)) {
      released.push(hold);
    } else {
      next.set(hold.slot, hold);
    }
  }
  return released.length === 0 ? { holds, released } : { holds: next, released };
}

/**
 * The holder's connection dropped. Their holds wait a short while for them
 * and no longer: a bed must not stay taken for a minute by nobody.
 */
export function holderDropped(holds: Holds, by: string, now: number): Holds {
  const limit = now + HOLDS.dropGraceSeconds * 1000;
  let changed = false;
  const next = new Map<string, Hold>();
  for (const hold of holds.values()) {
    if (hold.by === by && !hold.dropped) {
      next.set(hold.slot, { ...hold, dropped: true, until: Math.min(hold.until, limit) });
      changed = true;
    } else {
      next.set(hold.slot, hold);
    }
  }
  return changed ? next : holds;
}

/** The holder is back in time: what they still hold is theirs, as it was. */
export function holderReturned(holds: Holds, by: string, now: number): Holds {
  let changed = false;
  const next = new Map<string, Hold>();
  for (const hold of holds.values()) {
    if (hold.by === by && hold.dropped) {
      const until =
        hold.phase === 'settled'
          ? settledUntil(now)
          : Math.max(hold.until, now + HOLDS.dropGraceSeconds * 1000);
      next.set(hold.slot, { ...hold, dropped: false, until });
      changed = true;
    } else {
      next.set(hold.slot, hold);
    }
  }
  return changed ? next : holds;
}

export interface Swept {
  readonly holds: Holds;
  readonly ended: readonly { readonly hold: Hold; readonly why: HoldEnd }[];
}

/**
 * Once a tick: let go of what has run out and what its holder walked away
 * from. `whereIs` is the server's own position for a player, or undefined
 * for one who is no longer in the room.
 */
export function sweepHolds(
  holds: Holds,
  now: number,
  whereIs: (sessionId: string) => Point | undefined,
): Swept {
  if (holds.size === 0) return { holds, ended: [] };
  const ended: { hold: Hold; why: HoldEnd }[] = [];
  const next = new Map<string, Hold>();
  for (const hold of holds.values()) {
    const at = whereIs(hold.by);
    if (at === undefined) {
      ended.push({ hold, why: 'dropped' });
    } else if (now >= hold.until) {
      const why: HoldEnd = hold.dropped
        ? 'dropped'
        : hold.phase === 'approach'
          ? 'never-arrived'
          : 'not-renewed';
      ended.push({ hold, why });
    } else if (
      hold.phase === 'settled' &&
      !hold.dropped &&
      !MOVES_WITH_HOLDER.has(hold.verb) &&
      hold.near.length > 0 &&
      distanceToNearest(at, hold.near) > HOLDS.leashMetres
    ) {
      ended.push({ hold, why: 'walked-away' });
    } else {
      next.set(hold.slot, hold);
    }
  }
  return ended.length === 0 ? { holds, ended } : { holds: next, ended };
}
