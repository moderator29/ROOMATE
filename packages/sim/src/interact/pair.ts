/**
 * What one raccoon may do to another, and what happens when they do it.
 *
 * Lesson 8 of the experience references asks for the *choices* beside the
 * pair. This is the half underneath them: which of the four approaches are
 * genuinely open right now, why each closed one closed, and the answer that
 * comes back when one is taken.
 *
 * It invents nothing. `respondTo` has priced the four approaches by
 * personality, memory, warmth and tiredness since the temperament pass, and
 * until now no screen ever called it — so the whole of this file is a
 * resolver and a set of conditions over state the flat already holds: the
 * roommate's energy, the messes register, what the player is carrying, and
 * the minute each approach was last aimed at this raccoon.
 *
 * Pure like the rest of the package: no clock, no dice beyond the seeded
 * pick `respondTo` already makes, so the same pair at the same minute give
 * the same answer on two machines and in a test.
 */

import {
  PAIR,
  PAIR_CHIPS,
  PAIR_OPENERS,
  PAIR_REFUSAL,
  GESTURES,
  type PairApproachId,
  type PairChipDef,
  type PersonalityId,
} from '@roomate/content';
import type { Gesture } from './gesture.js';
import { createRng, pick, seedFromString } from '../core/rng.js';
import { respondTo, fondnessFrom, type Response } from '../ai/respond.js';
import type { Fondness, Grievance, Relationship } from '../ai/types.js';
import type { Needs } from '../needs/needs.js';

/** When each approach was last aimed at this raccoon, in absolute sim minutes. */
export type PairHistory = Partial<Record<PairApproachId, number>>;

/** Everything an offer is decided from. All of it already exists in the flat. */
export interface PairOfferInput {
  readonly needs: Needs;
  /** Absolute sim minute, for the cooldowns. */
  readonly minute: number;
  readonly history: PairHistory;
  /** Something this raccoon left lying about, for the favour. Null for none. */
  readonly theirMessObjectId: string | null;
  /** True while the player is carrying something edible. */
  readonly holdingFood: boolean;
}

/** One chip, with the answer to "can this be taken" already worked out. */
export interface PairOffer {
  readonly chip: PairChipDef;
  readonly ok: boolean;
  /** Why not, in the flat's own words. Null while it can be taken. */
  readonly refusal: string | null;
  /** What the favour would be about, so the caller can walk there. */
  readonly objectId: string | null;
}

/** Whether this raccoon is too far gone to answer anything at all. */
export function tooTiredToAnswer(needs: Needs): boolean {
  return needs.energy < PAIR.asleepEnergyUnder;
}

/** Whether this approach is still inside its cooldown. */
export function onCooldown(
  approach: PairApproachId,
  history: PairHistory,
  minute: number,
): boolean {
  const last = history[approach];
  if (last === undefined) return false;
  return minute - last < PAIR.cooldownMinutes;
}

/**
 * The four chips, in their fixed order, each with its verdict.
 *
 * The order never changes with the state: a control that moves under a thumb
 * because a condition changed is the thing `docs/FEEL.md` §10 is about. A
 * chip that cannot be taken is drawn dimmed, with its reason, rather than
 * removed.
 */
export function pairOffers(input: PairOfferInput): readonly PairOffer[] {
  const asleep = tooTiredToAnswer(input.needs);
  return PAIR_CHIPS.slice(0, PAIR.maxChips).map((chip) => {
    const objectId = chip.id === 'favour' ? input.theirMessObjectId : null;
    const refusal = refusalFor(chip.id, input, asleep);
    return { chip, ok: refusal === null, refusal, objectId };
  });
}

function refusalFor(
  approach: PairApproachId,
  input: PairOfferInput,
  asleep: boolean,
): string | null {
  if (asleep) return PAIR_REFUSAL.asleep;
  if (onCooldown(approach, input.history, input.minute)) return PAIR_REFUSAL.justDid;
  if (approach === 'favour' && input.theirMessObjectId === null) {
    return PAIR_REFUSAL.nothingOfTheirs;
  }
  if (approach === 'gift' && !input.holdingFood) return PAIR_REFUSAL.emptyPaws;
  return null;
}

/** Everything an answer is read from, handed straight to `respondTo`. */
export interface PairTakeInput {
  readonly seed: number;
  readonly responderId: string;
  readonly personality: PersonalityId;
  readonly approacherId: string;
  readonly approach: PairApproachId;
  readonly needs: Needs;
  readonly relationship: Relationship;
  readonly grievances: readonly Grievance[];
  readonly fondness: readonly Fondness[];
  readonly day: number;
  readonly minute: number;
  /** What the favour or the gift was about, for the memory's own key. */
  readonly aboutObjectId: string;
}

export interface PairResult {
  /** What the player's own raccoon says as they do it. */
  readonly opener: string;
  readonly response: Response;
  /** The look the answer puts on the responder's body, ready for the rig. */
  readonly gesture: Gesture;
  /** A good moment worth keeping, or null when it was not one. */
  readonly fondness: Fondness | null;
}

/**
 * The answer, the body language and the memory, in one call.
 *
 * The gesture is built here rather than in the client so that the one
 * gesture system drives it: `TONE_BODY` already names which of the six
 * motions a tone wears, and this wraps it in the same `Gesture` shape the
 * idle dice hand back, with the same durations out of `GESTURES.seconds`.
 * There is no second animation path for a reaction.
 */
export function takePair(input: PairTakeInput): PairResult {
  const response = respondTo({
    seed: input.seed,
    responderId: input.responderId,
    personality: input.personality,
    approacherId: input.approacherId,
    approach: input.approach,
    needs: input.needs,
    relationship: input.relationship,
    grievances: input.grievances,
    fondness: input.fondness,
    day: input.day,
    minute: input.minute,
  });
  const openers = PAIR_OPENERS[input.approach];
  const rng = createRng(
    input.seed ^ seedFromString(`${input.approacherId}:${input.approach}:${String(input.minute)}`),
  );
  return {
    opener: pick(rng, openers).value ?? openers[0],
    response,
    gesture: {
      kind: response.gesture,
      startedMinute: input.minute,
      seconds: GESTURES.seconds[response.gesture],
    },
    fondness: fondnessFrom(
      response,
      input.approach,
      input.approacherId,
      input.aboutObjectId,
      input.day,
    ),
  };
}
