/**
 * What the cat decides to do next.
 *
 * Eligibility is pure: a behaviour's trigger is a row of data in
 * `packages/content/src/pet/cat.ts` and every field that is set has to pass.
 * Only the choice between the eligible ones uses a number, and that number
 * comes off the cat's own seeded generator, so the client's guess and the
 * server's answer agree about which morning the mug went.
 */

import {
  CAT_BEHAVIOURS,
  CAT_POORLY_BEHAVIOUR,
  type CatBehaviourDef,
  type CatSpotId,
  type CatTriggerDef,
} from '@roomate/content';
import { clockHour } from '../clock/clock.js';
import { nextInt, nextRandom, type RngState } from '../core/rng.js';
import type { CatState, CatView } from './cat.js';

/** Whether an hour falls in a range that may wrap past midnight. */
export function hourInRange(hour: number, from: number, to: number): boolean {
  return from <= to ? hour >= from && hour < to : hour >= from || hour < to;
}

/** Whether every condition a trigger sets is met right now. */
export function triggerPasses(trigger: CatTriggerDef, cat: CatState, view: CatView): boolean {
  if (trigger.fedBelow !== undefined && cat.fed >= trigger.fedBelow) return false;
  if (trigger.fedAtLeast !== undefined && cat.fed < trigger.fedAtLeast) return false;
  if (trigger.contentBelow !== undefined && cat.content >= trigger.contentBelow) return false;
  if (trigger.contentAtLeast !== undefined && cat.content < trigger.contentAtLeast) return false;
  if (trigger.someoneHome === true && view.occupantsHome <= 0) return false;
  if (trigger.someoneAsleep === true && view.sleepersHome <= 0) return false;
  if (trigger.sinceTrayMinutes !== undefined && cat.sinceTrayMinutes < trigger.sinceTrayMinutes) {
    return false;
  }
  if (trigger.larderAtLeast !== undefined && view.larderPortions < trigger.larderAtLeast) {
    return false;
  }
  if (trigger.hours !== undefined) {
    const { from, to } = trigger.hours;
    if (!hourInRange(clockHour(view.clock), from, to)) return false;
  }
  return true;
}

/**
 * Everything the cat could do right now, in table order.
 *
 * The quiet state is excluded on purpose: it is forced by the poorly gate in
 * `cat.ts` and is never a thing the cat chooses. A behaviour with no weight
 * is excluded for the same reason — a zero weight is how the table says "not
 * by choice".
 */
export function eligibleBehaviours(cat: CatState, view: CatView): readonly CatBehaviourDef[] {
  return CAT_BEHAVIOURS.filter(
    (def) =>
      def.id !== CAT_POORLY_BEHAVIOUR && def.weight > 0 && triggerPasses(def.trigger, cat, view),
  );
}

export interface CatChoice {
  readonly behaviour: CatBehaviourDef;
  readonly spot: CatSpotId;
  readonly rng: RngState;
}

/**
 * One weighted roll.
 *
 * `sleeping` and `loafing` have no trigger at all, so the eligible list is
 * never empty and there is no silent fallback to paper over. If the table
 * ever loses both of those, the cat carries on doing what it was doing
 * rather than throwing in the middle of a frame.
 */
export function chooseBehaviour(cat: CatState, view: CatView): CatChoice {
  const options = eligibleBehaviours(cat, view);
  const total = options.reduce((sum, def) => sum + def.weight, 0);
  if (total <= 0) {
    return { behaviour: catDoingNow(cat), spot: cat.spot, rng: cat.rng };
  }

  const roll = nextRandom(cat.rng);
  let ticket = roll.value * total;
  let chosen = options[options.length - 1];
  for (const def of options) {
    ticket -= def.weight;
    if (ticket < 0) {
      chosen = def;
      break;
    }
  }
  /* The loop above always assigns, and the list is non-empty because
     `total` is positive. The fallback keeps the types honest. */
  if (chosen === undefined) {
    return { behaviour: catDoingNow(cat), spot: cat.spot, rng: roll.state };
  }

  const spot = pickSpot(chosen, cat, roll.state);
  return { behaviour: chosen, spot: spot.spot, rng: spot.rng };
}

/** Where a behaviour happens: one of its own spots, or wherever the cat is. */
function pickSpot(
  def: CatBehaviourDef,
  cat: CatState,
  rng: RngState,
): { readonly spot: CatSpotId; readonly rng: RngState } {
  const spots = def.spots ?? [];
  if (spots.length === 0) return { spot: cat.spot, rng };
  const drawn = nextInt(rng, spots.length);
  const spot = spots[drawn.value];
  if (spot === undefined) return { spot: cat.spot, rng: drawn.state };
  return { spot, rng: drawn.state };
}

/** The definition of whatever the cat is already doing. */
function catDoingNow(cat: CatState): CatBehaviourDef {
  const found = CAT_BEHAVIOURS.find((def) => def.id === cat.doing);
  if (found === undefined) throw new Error(`No cat behaviour called ${cat.doing}.`);
  return found;
}
