/**
 * How a roommate answers a text.
 *
 * Seeded and clockless like the rest of the simulation: the plan is a list
 * of delays from the moment the roommate picks the phone up, and the client
 * plays it out. The same message to the same roommate from the same seed is
 * the same answer, which is what lets a test hold it.
 *
 * Whether a roommate may answer at all is not decided here: a roommate who
 * is asleep does not look until they wake, and that is read off the running
 * game by the client, never guessed.
 */

import { PHONE_CHAT, REPLY_TOPIC_WORDS, replyBook, type ReplyTopic } from '@roomate/content';
import { nextInt, pick, type RngState } from '../core/rng.js';

/** What a message is about, from its plain words. */
export function replyTopic(text: string): ReplyTopic {
  const lower = text.toLowerCase();
  const words = new Set(lower.split(/[^a-z']+/u).filter((word) => word.length > 0));
  for (const [topic, marks] of REPLY_TOPIC_WORDS) {
    const hit = marks.some((mark) => (mark.includes(' ') ? lower.includes(mark) : words.has(mark)));
    if (hit) return topic;
  }
  return lower.trimEnd().endsWith('?') ? 'question' : 'other';
}

export interface ReplyPlan {
  /** From the moment the plan starts until the roommate reads the message. */
  readonly readAfterMs: number;
  /** From reading until the answer lands; the typing mark shows meanwhile. */
  readonly typingMs: number;
  /** The answer, or null for a roommate who reads and says nothing. */
  readonly text: string | null;
}

function between(rng: RngState, min: number, max: number): { rng: RngState; value: number } {
  const roll = nextInt(rng, Math.max(1, max - min + 1));
  return { rng: roll.state, value: min + roll.value };
}

/**
 * One roommate's answer to the player's latest message.
 *
 * `order` is where they come in a group: the second to answer waits for the
 * first, and anyone past `groupRepliesMax` reads without answering, so a
 * group of five does not reply five times to "hi".
 */
export function planReply(
  rng: RngState,
  characterId: string,
  text: string,
  order: number,
): { readonly rng: RngState; readonly plan: ReplyPlan } {
  const read = between(rng, PHONE_CHAT.readAfterMs.min, PHONE_CHAT.readAfterMs.max);
  const readAfterMs = read.value + order * PHONE_CHAT.groupGapMs;
  if (order >= PHONE_CHAT.groupRepliesMax) {
    return { rng: read.rng, plan: { readAfterMs, typingMs: 0, text: null } };
  }
  const lines = replyBook(characterId)[replyTopic(text)];
  const chosen = pick(read.rng, lines);
  const answer = chosen.value ?? null;
  const typingMs =
    answer === null
      ? 0
      : Math.min(
          PHONE_CHAT.typingMs.max,
          Math.max(PHONE_CHAT.typingMs.min, answer.length * PHONE_CHAT.typingPerCharMs),
        );
  return { rng: chosen.state, plan: { readAfterMs, typingMs, text: answer } };
}
