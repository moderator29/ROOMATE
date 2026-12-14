/**
 * The phone's messages: the tuning.
 *
 * The founder, 14 December: "in message make it possible that it's not only
 * different people sending message, I can send msg too people too and clean
 * ... I should see when a friend in online". Every number the Messages app,
 * the replies of the cast and the server's own checks turn on is here, so
 * the screen that explains a limit and the check that enforces it read the
 * same figure. `packages/shared` repeats the wire limit as `PHONE_WIRE`, and
 * `messaging.test.ts` fails if the two drift.
 */

export const PHONE_CHAT = {
  /** The longest message. A phone line, not a letter. */
  maxChars: 160,
  /** How many messages a thread on this device keeps. Older ones fall off. */
  threadKept: 120,
  /** How many threads this device keeps. */
  threadsKept: 24,
  /** A group's name, at most. */
  groupNameMax: 24,
  /** The fewest and most people in a group, the sender included. */
  groupMin: 3,
  groupMax: 8,
  /** How many of the cast answer one message in a group. */
  groupRepliesMax: 2,

  /** A roommate looks at the phone this long after it buzzes, at the least and most. */
  readAfterMs: { min: 900, max: 2_600 },
  /** Then types for this long per character of the answer, within these bounds. */
  typingPerCharMs: 45,
  typingMs: { min: 900, max: 3_200 },
  /** A second person in a group starts this long after the first has answered. */
  groupGapMs: 1_400,
  /** A message counts as delivered to a roommate's phone this long after it was sent. */
  deliveredAfterMs: 350,

  /** A player's own send is called failed if the server has not answered in this long. */
  ackTimeoutMs: 6_000,
  /** How long a typing mark from a real player lasts without a fresh one. */
  typingHoldMs: 4_000,
  /** A player sends a typing mark at most this often while their thumb moves. */
  typingEveryMs: 1_500,
  /** The gap the server asks between two messages from one player. */
  sendCooldownMs: 700,
  /** And no more than this many in this window. */
  sendBurstMax: 8,
  sendBurstWindowMs: 20_000,
} as const;
