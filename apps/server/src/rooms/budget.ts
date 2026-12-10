/**
 * What one client is allowed to ask for, and how often.
 *
 * This is the part of the room that decides whether a message is answered or
 * dropped, kept apart from the room itself so it can be tested without
 * standing up a Colyseus server. The room holds the maps and passes the
 * clock in; nothing here reads `Date.now()`, so a test can run a whole
 * afternoon of traffic in a millisecond.
 *
 * There are two allowances, not one. Everything a player does in the room
 * shares `RATE_LIMIT`; the signalling that sets up a live voice call has
 * `SIGNAL_LIMIT` to itself, because a call between four raccoons fires a
 * burst of ICE candidates that is normal use and must not read as a flood.
 */

import { LIVE_VOICE } from '@roomate/content';

/** One allowance: how many messages in how long. */
export interface Limit {
  readonly windowMs: number;
  readonly maxMessages: number;
}

/** Per-player message allowance, so one client cannot flood the room. */
export const RATE_LIMIT: Limit = { windowMs: 1000, maxMessages: 40 } as const;

/**
 * The live voice signalling allowance, counted on its own budget.
 *
 * Its own counter rather than a bigger shared one: a player who floods
 * signalling still earns strikes and still ends up outside the door, and a
 * player on a busy street still has their whole ordinary allowance for
 * walking, talking and everything else.
 */
export const SIGNAL_LIMIT: Limit = {
  windowMs: RATE_LIMIT.windowMs,
  maxMessages: LIVE_VOICE.signalsPerSecond,
};

/**
 * A client that keeps hammering past its allowance is not a bad network, it
 * is a rewritten client. After this many over-budget windows it is shown the
 * door.
 */
export const FLOOD_STRIKES = 5;

/**
 * How long a strike counts against you.
 *
 * Strikes used to be permanent, which meant five bad moments in one sitting
 * — a train tunnel, a laptop waking up — added up over an hour and closed
 * the connection on somebody who had done nothing wrong. A strike now ages
 * out, so the rule catches a client that floods persistently and forgives
 * one that floods occasionally.
 */
export const STRIKE_TTL_MS = 60_000;

/**
 * Broadcast actions cost everyone in the room, so they get their own
 * cooldowns on top of the message allowance.
 */
export const COOLDOWN_MS = { emote: 700, interact: 400 } as const;

export type ActionKind = keyof typeof COOLDOWN_MS;

export interface Budget {
  windowStart: number;
  count: number;
  strikes: number;
  /** When the most recent strike landed, for ageing them out. */
  lastStrikeAt: number;
}

export interface Verdict {
  /** Whether the message is answered. */
  readonly allowed: boolean;
  /** Whether this client has earned its way out of the room. */
  readonly kick: boolean;
  readonly budget: Budget;
}

/**
 * Decide one message, against the allowance it is counted on.
 *
 * Returns the next budget rather than mutating, so the caller owns the map
 * and the rule stays a function of its inputs. Each allowance needs its own
 * budget: hand `SIGNAL_LIMIT` the signalling budget, never the ordinary one.
 */
export function spend(budget: Budget | undefined, now: number, limit: Limit = RATE_LIMIT): Verdict {
  const aged =
    budget && now - budget.lastStrikeAt > STRIKE_TTL_MS
      ? { ...budget, strikes: 0, lastStrikeAt: 0 }
      : budget;

  if (!aged || now - aged.windowStart > limit.windowMs) {
    return {
      allowed: true,
      kick: false,
      budget: {
        windowStart: now,
        count: 1,
        strikes: aged?.strikes ?? 0,
        lastStrikeAt: aged?.lastStrikeAt ?? 0,
      },
    };
  }

  const count = aged.count + 1;
  if (count <= limit.maxMessages) {
    return { allowed: true, kick: false, budget: { ...aged, count } };
  }

  // Only the first message past the line earns a strike: the rest of the
  // flood is the same offence, not forty of them.
  if (count === limit.maxMessages + 1) {
    const strikes = aged.strikes + 1;
    return {
      allowed: false,
      kick: strikes >= FLOOD_STRIKES,
      budget: { ...aged, count, strikes, lastStrikeAt: now },
    };
  }
  return { allowed: false, kick: false, budget: { ...aged, count } };
}

/**
 * True when this action is off cooldown. The caller stamps it if it is.
 *
 * An action that has never been taken is always allowed, and that is said
 * with `undefined` rather than with a zero timestamp. Zero only looks like
 * "long ago" because `Date.now()` is a large number; against a clock that
 * starts near zero — a test, or any monotonic clock — a zero would read as
 * "just now" and refuse the player's first emote.
 */
export function offCooldown(
  last: Readonly<Partial<Record<ActionKind, number>>> | undefined,
  action: ActionKind,
  now: number,
): boolean {
  const at = last?.[action];
  if (at === undefined) return true;
  return now - at >= COOLDOWN_MS[action];
}
