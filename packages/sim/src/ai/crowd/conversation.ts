/**
 * A conversation on the pavement, as pure rules (`CONVERSATION` in content).
 *
 * The crowd forms the group (`crowd.ts`): two or three near-tier people who
 * stop together. This file says where each of them stands — a small ring
 * round the spot they stopped at, everybody facing in — and, for any moment
 * of the conversation, who has the floor, what everybody else is doing
 * with their face and body, and whether there is a line to show.
 *
 * Pure and seeded by the group's own id: the same conversation plays the
 * same way on every device, and a test can read it second by second.
 */

import { CONVERSATION } from '@roomate/content';
import { createRng, nextRandom, seedFromString, type RngState } from '../../core/rng.js';

/** What one member is doing at a moment of the conversation. */
export type TalkAct = 'speak' | 'listen' | 'nod' | 'laugh';

export interface TalkBeat {
  /** Which member (by place in the sorted group) has the floor. */
  readonly speaker: number;
  /** One per member, in the group's own order. */
  readonly acts: readonly TalkAct[];
  /** The speaker's line, an index into `CONVERSATION.lines`, or null for a murmur. */
  readonly line: number | null;
  /** The murmur, an index into `CONVERSATION.murmurs`, when there is no line. */
  readonly murmur: number;
  /** Which turn of the conversation this is, from 0: a new turn is a new bubble. */
  readonly turn: number;
}

/** A conversation's id: its members, sorted, so every member names it the same. */
export function conversationId(members: readonly string[]): string {
  return [...members].sort().join('+');
}

/** Where a member stands and which way they face, round the spot the group stopped at. */
export function conversationSpot(
  members: readonly string[],
  self: string,
  centre: { readonly x: number; readonly z: number },
): { readonly x: number; readonly z: number; readonly facing: number } {
  const sorted = [...members].sort();
  const n = Math.max(1, sorted.length);
  const place = Math.max(0, sorted.indexOf(self));
  const radius = n >= 3 ? CONVERSATION.ringM.three : CONVERSATION.ringM.pair;
  /* The ring's turn is the group's own, so two pairs side by side are not twins. */
  const base = nextRandom(createRng(seedFromString(`${conversationId(sorted)}:ring`))).value;
  const angle = (base + place / n) * Math.PI * 2;
  const x = centre.x + Math.sin(angle) * radius;
  const z = centre.z + Math.cos(angle) * radius;
  /* Facing in: towards the centre, which is towards the others. */
  return { x, z, facing: Math.atan2(centre.x - x, centre.z - z) };
}

interface Turn {
  readonly start: number;
  readonly length: number;
  readonly speaker: number;
  readonly laugh: boolean;
  readonly line: number | null;
  readonly murmur: number;
}

function roll(rng: RngState): { value: number; rng: RngState } {
  const next = nextRandom(rng);
  return { value: next.value, rng: next.state };
}

/** The turns up to `seconds`, rolled in order from the group's seed. */
function turnAt(id: string, size: number, seconds: number): { turn: Turn; index: number } {
  let rng = createRng(seedFromString(`${id}:talk`));
  let start = 0;
  let speaker = -1;
  let index = 0;
  for (;;) {
    const a = roll(rng);
    const b = roll(a.rng);
    const c = roll(b.rng);
    const d = roll(c.rng);
    const e = roll(d.rng);
    rng = e.rng;
    const [shortest, longest] = CONVERSATION.turnS;
    const length = shortest + (longest - shortest) * a.value;
    /* The floor passes to somebody else: never the same speaker twice running. */
    const others = Math.max(1, size - 1);
    const pick = Math.floor(b.value * others) % others;
    const next = speaker < 0 ? Math.floor(b.value * size) % size : (speaker + 1 + pick) % size;
    const lines = CONVERSATION.lines.length;
    const turn: Turn = {
      start,
      length,
      speaker: size <= 1 ? 0 : next,
      laugh: c.value < CONVERSATION.laughChance,
      line: d.value < CONVERSATION.lineChance ? Math.floor(e.value * lines) % lines : null,
      murmur: Math.floor(e.value * CONVERSATION.murmurs.length) % CONVERSATION.murmurs.length,
    };
    if (seconds < start + length) return { turn, index };
    start += length;
    speaker = turn.speaker;
    index += 1;
  }
}

/** The conversation `id` of `size` people, `seconds` after it began. */
export function conversationBeat(id: string, size: number, seconds: number): TalkBeat {
  const members = Math.max(1, Math.floor(size));
  const { turn, index } = turnAt(id, members, Math.max(0, seconds));
  const into = Math.max(0, seconds) - turn.start;
  const laughing = turn.laugh && into > turn.length - CONVERSATION.laughS;
  const acts: TalkAct[] = [];
  for (let i = 0; i < members; i += 1) {
    if (laughing) acts.push('laugh');
    else if (i === turn.speaker) acts.push('speak');
    else {
      /* Each listener nods on a beat of their own. */
      const beat = (into + i * 0.7) / CONVERSATION.nodEveryS;
      acts.push(beat - Math.floor(beat) < 0.25 ? 'nod' : 'listen');
    }
  }
  return { speaker: turn.speaker, acts, line: turn.line, murmur: turn.murmur, turn: index };
}

/** Seconds each line of a written exchange is held for. */
const SCRIPT_TURN_S = 3.6;

/**
 * A written exchange (`CrowdTalk.lines`): the members take the lines in
 * turn, the first member first, round and round. `line` is the place in
 * those lines.
 */
export function scriptedBeat(lines: readonly string[], size: number, seconds: number): TalkBeat {
  const members = Math.max(1, Math.floor(size));
  const turn = Math.floor(Math.max(0, seconds) / SCRIPT_TURN_S);
  const line = lines.length === 0 ? null : turn % lines.length;
  const speaker = (line ?? turn) % members;
  const acts: TalkAct[] = [];
  const into = Math.max(0, seconds) - turn * SCRIPT_TURN_S;
  for (let i = 0; i < members; i += 1) {
    if (i === speaker) acts.push('speak');
    else acts.push(into > SCRIPT_TURN_S * 0.55 && into < SCRIPT_TURN_S * 0.8 ? 'nod' : 'listen');
  }
  return { speaker, acts, line, murmur: 0, turn };
}
