/**
 * How a raccoon answers being approached.
 *
 * The gap this closes, in one sentence from the survey of the tree: a
 * personality was four numbers of per-hour need drift, so two raccoons given
 * the same hello gave the same hello back. `GREETING` in `roommates.ts` is
 * one hardcoded line per character; `SPEECH` picks by trigger and need and
 * never once by who is speaking. Nothing in the flat made a Hustler and a
 * Night owl different *to talk to*.
 *
 * So: one function, four inputs that matter, and a single answer.
 *
 * - The **personality** sets where the answer starts: `RESPONSES` holds the
 *   words and what the approach is worth to this kind of raccoon.
 * - **Memory** moves it along the tone ladder. Live grievances pull it down
 *   by `prickliness` a piece; live fond memories pull it up by `warmUp`.
 *   This is the loop the flat did not have — a good moment is remembered,
 *   and being remembered changes the next answer.
 * - **Warmth already banked** pulls it up a step per `warmthPerStep`, so a
 *   bond that has been earned is audible and not only drawn on a screen.
 * - **Tiredness** pulls it down. Nobody is charming on an empty energy bar.
 *
 * The tone then decides the body: the mark over the head and the gesture,
 * out of `TONE_BODY`, and a multiplier on the warmth, trust and mood the
 * approach is worth. A gift still counts when it is taken sharply; it counts
 * for a quarter.
 *
 * Pure and deterministic like the rest of the package: the line is picked
 * off the house seed, who is involved and the sim minute, the way
 * `gestureFor` does, so there is no RNG state to thread and the server, both
 * clients and a test all hear the same answer.
 *
 * What this is **not**: a scene. `docs/SCENE-PRIMITIVE.md` is the design for
 * the minute you watch — a place, a cast, beats in order — and it is still
 * unbuilt. This is one beat's worth of reaction, which is what a scene's
 * `react` beat would call. There must not be a second framework for arcs or
 * for staging; `staging.ts` beside this file holds the geometry a beat needs
 * and nothing more.
 */

import {
  RESPOND,
  RESPONSES,
  TEMPERAMENT,
  TONE_BODY,
  TONE_LADDER,
  type ApproachKind,
  type GestureKind,
  type PersonalityId,
  type ResponseTone,
} from '@roomate/content';
import type { EmoteMark } from '@roomate/shared';
import { createRng, pick, seedFromString } from '../core/rng.js';
import { fondnessCount, grievanceCount } from './memory.js';
import type { Fondness, Grievance, Mood, Relationship } from './types.js';
import type { Needs } from '../needs/needs.js';

export interface RespondInput {
  /** The house seed, so two machines hear the same line. */
  readonly seed: number;
  /** Who is answering. An agent id, or the player's. */
  readonly responderId: string;
  readonly personality: PersonalityId;
  /** Who walked up. */
  readonly approacherId: string;
  readonly approach: ApproachKind;
  readonly needs: Needs;
  readonly relationship: Relationship;
  readonly grievances: readonly Grievance[];
  readonly fondness: readonly Fondness[];
  /** Sim day, for the decay windows. */
  readonly day: number;
  /** Absolute sim minute, so a second approach in the same minute repeats. */
  readonly minute: number;
}

export interface Response {
  readonly tone: ResponseTone;
  readonly mark: EmoteMark;
  readonly gesture: GestureKind;
  readonly line: string;
  /** Warmth to add to the responder's relationship with the approacher. */
  readonly warmth: number;
  readonly trust: number;
  /** What it does to the responder's own mood. */
  readonly mood: number;
  /**
   * How many steps memory, warmth and tiredness moved the tone off the
   * personality's own. Negative is colder. Reported because a rule that
   * cannot be explained in a proof pack is a rule nobody can tune.
   */
  readonly shift: number;
}

/** How far off its own tone this raccoon is, in whole steps of the ladder. */
export function toneShift(input: RespondInput): number {
  const temperament = TEMPERAMENT[input.personality];
  const grudges = grievanceCount(input.grievances, input.approacherId, input.day);
  const good = fondnessCount(input.fondness, input.approacherId, input.day);
  const fromMemory = good * temperament.warmUp - grudges * temperament.prickliness;
  const fromWarmth = input.relationship.warmth / RESPOND.warmthPerStep;
  const tired = input.needs.energy < RESPOND.tiredBelow ? RESPOND.tiredSteps : 0;
  // `+ 0` normalises the negative zero `Math.round` hands back for a small
  // negative, which is only ever noise in a report.
  return Math.round(fromMemory + fromWarmth) - tired + 0;
}

function shiftTone(base: ResponseTone, steps: number): ResponseTone {
  const at = TONE_LADDER.indexOf(base);
  const moved = Math.min(TONE_LADDER.length - 1, Math.max(0, at + steps));
  const found = TONE_LADDER[moved];
  // The clamp above cannot leave the array, and TONE_LADDER is never empty.
  if (found === undefined) throw new Error('The tone ladder is empty.');
  return found;
}

/** The tone this approach comes back in, personality and memory together. */
export function responseTone(input: RespondInput): ResponseTone {
  const def = RESPONSES[input.personality][input.approach];
  return shiftTone(def.baseTone, toneShift(input));
}

/**
 * The whole answer: what is said, what is drawn over the head, what the body
 * does, and what the bond gains or loses by it.
 */
export function respondTo(input: RespondInput): Response {
  const def = RESPONSES[input.personality][input.approach];
  const shift = toneShift(input);
  const tone = shiftTone(def.baseTone, shift);
  const body = TONE_BODY[tone];

  const rng = createRng(
    input.seed ^
      seedFromString(
        `${input.responderId}:${input.approacherId}:${input.approach}:${input.minute}`,
      ),
  );
  const picked = pick(rng, def.lines);
  // `lines` is typed with three required members, so this is never empty.
  const line = picked.value ?? def.lines[0];

  return {
    tone,
    mark: body.mark,
    gesture: body.gesture,
    line,
    warmth: Math.round(def.warmth * body.scale),
    trust: Math.round(def.trust * body.scale),
    mood: Math.round(def.mood * body.scale),
    shift,
  };
}

/**
 * The good moment worth keeping out of an answer, or null.
 *
 * This is the write side of the loop. A hello is not a memory; a gift, a
 * chore somebody else did and a prank that landed well are — and only when
 * the answer came back at least as warm as `RESPOND.fondness.fromTone`, so a
 * gift thrown at a raccoon who is sick of you is not filed as a kindness.
 *
 * `objectId` is what it was about, and it dedupes: `hasFondness` means the
 * same gift is remembered once rather than once per tap.
 */
export function fondnessFrom(
  response: Response,
  approach: ApproachKind,
  approacherId: string,
  objectId: string,
  day: number,
): Fondness | null {
  if (!RESPOND.fondness.worthRemembering.includes(approach)) return null;
  const floor = TONE_LADDER.indexOf(RESPOND.fondness.fromTone);
  if (TONE_LADDER.indexOf(response.tone) < floor) return null;
  const kind =
    approach === 'gift'
      ? 'gave-a-gift'
      : approach === 'favour'
        ? 'cleaned-up-after-me'
        : 'made-me-laugh';
  return { aboutId: approacherId, kind, objectId, day };
}

/** What the responder's mood becomes after an answer, within the bounds. */
export function moodAfter(mood: Mood, response: Response): Mood {
  return { valence: Math.max(-100, Math.min(100, mood.valence + response.mood)) };
}
