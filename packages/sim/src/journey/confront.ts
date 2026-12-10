/**
 * Answering somebody to their face.
 *
 * A confrontation is resolved the way an event is — a seeded roll, a branch,
 * a bag of deltas — with two things an event cannot do: it can move the
 * landlord's patience, and it can settle the arrears in full at the exact
 * amount owed.
 *
 * That second one is why the money is worked out here rather than written
 * into the content. The board's humour sits in the lines; the sums have to
 * be right, and "pay what you owe" means the figure on the notice, not a
 * number somebody typed into a tuning file last week.
 */

import {
  EVICTION,
  ROOMMATE_CONFRONT,
  formatCoinsFull,
  type ConfrontationChoiceDef,
  type ConfrontationDef,
} from '@roomate/content';
import { chance, type RngState } from '../core/rng.js';
import type { Needs } from '../needs/needs.js';
import type { Arrears, LandlordState } from './eviction.js';
import { grantGrace, movePatience } from './eviction.js';

/** What the flat knows when a choice is taken. */
export interface ConfrontContext {
  readonly day: number;
  /** The household jar, in minor units. */
  readonly balanceMinor: number;
  readonly arrears: Arrears;
  readonly landlord: LandlordState;
}

export interface ChoiceOffer {
  readonly choice: ConfrontationChoiceDef;
  /** Counting from one: the key drawn on the button. */
  readonly index: number;
  readonly enabled: boolean;
  /**
   * Why it is refused, or what it will cost. Empty when there is nothing to
   * say. Written here so a screen never explains a rule it does not own.
   */
  readonly hint: string;
}

/** Can this one be taken, and what does the player need to know first? */
export function offerFor(
  choice: ConfrontationChoiceDef,
  index: number,
  context: ConfrontContext,
): ChoiceOffer {
  if (choice.requires === 'can-settle-arrears') {
    const short = context.arrears.owedMinor - context.balanceMinor;
    if (short > 0) {
      return { choice, index, enabled: false, hint: formatCoinsFull(short) };
    }
    return { choice, index, enabled: true, hint: formatCoinsFull(context.arrears.owedMinor) };
  }
  return { choice, index, enabled: true, hint: '' };
}

/** Every choice on a confrontation, in order, with its offer worked out. */
export function offersFor(
  def: ConfrontationDef,
  context: ConfrontContext,
): readonly ChoiceOffer[] {
  return def.choices.map((choice, index) => offerFor(choice, index + 1, context));
}

export interface ConfrontOutcome {
  readonly rng: RngState;
  /** What the player is told happened. */
  readonly outcome: string;
  readonly needDeltas: Partial<Record<keyof Needs, number>>;
  /** Coins in or out of the jar, in minor units. Exact, arrears included. */
  readonly moneyDelta: number;
  readonly cleanlinessDelta: number;
  /** What was paid off the notice. Nought unless the arrears were settled. */
  readonly settledMinor: number;
  /**
   * A late fee added to the notice, in minor units.
   *
   * On the notice and not out of the jar: the household this happens to is
   * the one with nothing in the jar, and taking it from there put the
   * balance below nothing while the line on screen said otherwise.
   */
  readonly noticeFeeMinor: number;
  /** The landlord after the answer: patience, grace and all. */
  readonly landlord: LandlordState;
  /** The rent day the household is now paid through, when it changed. */
  readonly rentPaidThroughDay: number | undefined;
  /** False when a chancy choice went the other way. */
  readonly succeeded: boolean;
}

export const CONFRONT_REFUSAL = {
  unknownChoice: 'That is not one of the answers.',
  cannotAfford: 'There is not enough in the jar.',
} as const;

export interface ConfrontRefusal {
  readonly ok: false;
  readonly reason: string;
}

export interface ConfrontResolved {
  readonly ok: true;
  readonly result: ConfrontOutcome;
}

export type ConfrontResult = ConfrontResolved | ConfrontRefusal;

/**
 * Resolve the option the player picked.
 *
 * Refuses rather than clamps: a choice the player could not afford must not
 * quietly do half of itself, because the jar and the notice would then
 * disagree about what happened. The caller shows the reason and the
 * confrontation stays open.
 */
export function resolveConfrontation(
  rng: RngState,
  def: ConfrontationDef,
  choiceId: string,
  context: ConfrontContext,
): ConfrontResult {
  const index = def.choices.findIndex((entry) => entry.id === choiceId);
  const choice = def.choices[index];
  if (!choice) return { ok: false, reason: CONFRONT_REFUSAL.unknownChoice };

  const offer = offerFor(choice, index + 1, context);
  if (!offer.enabled) return { ok: false, reason: CONFRONT_REFUSAL.cannotAfford };

  let state = rng;
  let succeeded = true;
  if (choice.chance !== undefined) {
    const roll = chance(state, choice.chance);
    state = roll.state;
    succeeded = roll.value;
  }

  const effects = succeeded ? choice.effects : (choice.failure?.effects ?? choice.effects);
  const outcome = succeeded ? choice.outcome : (choice.failure?.outcome ?? choice.outcome);

  const settledMinor = effects.settlesArrears === true ? context.arrears.owedMinor : 0;
  const moneyDelta = (effects.moneyDelta ?? 0) - settledMinor;
  const noticeFeeMinor = settledMinor > 0 ? 0 : (effects.noticeFeeMinor ?? 0);

  let landlord = movePatience(context.landlord, effects.patienceDelta ?? 0);
  landlord = grantGrace(landlord, context.day, effects.graceDays ?? 0);
  if (settledMinor > 0) {
    landlord = { ...landlord, patience: EVICTION.patienceMax, graceUntilDay: 0, servedDay: 0 };
  }

  return {
    ok: true,
    result: {
      rng: state,
      outcome,
      needDeltas: effects.needDeltas ?? {},
      moneyDelta,
      cleanlinessDelta: effects.cleanlinessDelta ?? 0,
      settledMinor,
      noticeFeeMinor,
      landlord,
      rentPaidThroughDay: settledMinor > 0 ? context.day : undefined,
      succeeded,
    },
  };
}

/** What the roommate weighs before he comes into the kitchen. */
export interface RoommateCheck {
  /** The verb the player just finished. */
  readonly verb: string;
  readonly day: number;
  /** The day he last came, or null if he never has. */
  readonly lastDay: number | null;
}

/**
 * Whether the roommate catches the player at it, this time.
 *
 * Only after a snack, only once the quiet days have passed, and then on a
 * seeded roll: the same seed is caught on the same slice.
 */
export function roommateCatches(
  rng: RngState,
  check: RoommateCheck,
): { readonly rng: RngState; readonly due: boolean } {
  if (!ROOMMATE_CONFRONT.verbs.includes(check.verb)) return { rng, due: false };
  if (check.lastDay !== null && check.day - check.lastDay < ROOMMATE_CONFRONT.minDaysBetween) {
    return { rng, due: false };
  }
  const roll = chance(rng, ROOMMATE_CONFRONT.chance);
  return { rng: roll.state, due: roll.value };
}
