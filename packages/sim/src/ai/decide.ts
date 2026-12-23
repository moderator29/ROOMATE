/**
 * How a roommate chooses what to do next.
 *
 * Utility scoring, not a behaviour tree and not a random walk. Every goal is
 * scored from need pressure, the hour of the day, personality, mood and
 * whether the object it needs is actually free, and then the choice is made
 * among the best few with the seeded RNG. Taking the maximum would have three
 * raccoons washing up at once; weighting the top few gives a household.
 *
 * Pure: it reads state and hands back a choice and the next RNG state.
 */

import {
  AI,
  ECONOMY,
  FLATMATES,
  GOAL_IDS,
  GOAL_NEED,
  GOAL_VERBS,
  NEEDS,
  type InteriorDef,
  type GoalId,
  type InteractionVerb,
  type InteriorObjectDef,
  type RoommateDef,
} from '@roomate/content';
import { pickWeighted, type RngState } from '../core/rng.js';
import type { SimClock } from '../clock/clock.js';
import { daysUntilRent } from '../economy/household.js';
import { gateRefusal, interactSpot, type HouseholdState } from '../interact/interact.js';
import { restCapacity } from '../interact/rest.js';
import { interactionsOf, seatingFor, type SeatRef } from '../interact/seating.js';
import { scheduleBias } from './schedule.js';
import { hasElbowRoom } from './elbowRoom.js';
import { isFreeFor, type Reservations } from './reservations.js';
import { isBlocked } from './blocked.js';
import type { Agent, Mess } from './types.js';

/** Everything a scorer is allowed to look at. */
export interface AiWorld {
  readonly apartment: InteriorDef;
  readonly clock: SimClock;
  readonly household: HouseholdState;
  /** Washing up and other jobs somebody left behind. */
  readonly messes: readonly Mess[];
  /**
   * The bed the player sleeps in. A bed holds one, so a roommate who turned in
   * there first would leave him nowhere to lie down.
   */
  readonly playersBeds?: readonly string[];
  /** Everyone else in the flat: the other agents and the player. */
  readonly occupants: readonly { readonly id: string; readonly x: number; readonly z: number }[];
}

export interface GoalChoice {
  readonly goal: GoalId;
  readonly objectId: string;
  readonly verb: InteractionVerb;
  /** The seat it is done in, or null on his feet. */
  readonly on: SeatRef | null;
}

export interface ScoredGoal extends GoalChoice {
  readonly score: number;
}

/**
 * How badly a need wants attention: gentle above the complaint band, steep
 * below it, so AI urgency and the colour of the player's own meter agree.
 */
export function needPressure(value: number): number {
  const complain = NEEDS.complainBelow;
  if (value >= complain) return 0.35 * ((100 - value) / (100 - complain));
  return 0.35 + 0.65 * ((complain - value) / complain);
}

/** The house's own pressure for goals that serve the flat rather than a need. */
function housePressure(goal: GoalId, agent: Agent, world: AiWorld, bias: number): number {
  if (goal === 'sleep') {
    // Bedtime is a reason on its own, not only an empty energy bar.
    const bedtime = bias >= 1.5 ? AI.bedtimePressure : 0;
    return Math.max(bedtime, needPressure(agent.needs.energy));
  }
  if (goal === 'tidy') {
    // A clean flat with nothing left out is no pressure at all: without this
    // floor at zero the three of them polish the place around the clock.
    const dirt = Math.max(0, ECONOMY.messyBelow - world.household.cleanliness) / ECONOMY.messyBelow;
    return Math.min(1, dirt * 0.8 + world.messes.length * AI.messPressure);
  }
  if (goal === 'work') {
    const short =
      Math.max(0, world.household.rentMinor - world.household.balance) / world.household.rentMinor;
    const days = Math.max(1, daysUntilRent(world.clock));
    const urgency = 1 - (days - 1) / ECONOMY.rentEveryDays;
    return Math.min(1, short * (0.4 + 0.6 * urgency));
  }
  const need = GOAL_NEED[goal];
  return need === null ? 0 : needPressure(agent.needs[need]);
}

/** A flat mood weights comfort up and duty down, and the other way about. */
function moodMultiplier(goal: GoalId, valence: number): number {
  const m = valence / 100;
  if (goal === 'fun') return 1 - 0.3 * m;
  if (goal === 'social') return 1 + 0.2 * m;
  if (goal === 'tidy') return 1 + 0.35 * m;
  if (goal === 'work') return 1 + 0.25 * m;
  return 1;
}

function distance(agent: Agent, object: InteriorObjectDef): number {
  const spot = interactSpot(object);
  return Math.hypot(agent.mover.x - spot.x, agent.mover.z - spot.z);
}

/** Beds a roommate calls their own: anyone else sleeps elsewhere if they can. */
const PRIVATE_BEDS = new Set(FLATMATES.map((mate) => mate.bedObjectId));

/**
 * The nearest free object that serves this goal, with the verb to use on it.
 * Undefined means the goal is not feasible right now, which scores zero.
 */
export function targetFor(
  agent: Agent,
  goal: GoalId,
  world: AiWorld,
  reservations: Reservations,
  bedObjectId: string,
): GoalChoice | undefined {
  const wanted = GOAL_VERBS[goal];
  let best: GoalChoice | undefined;
  // Sitting down on your own is not socialising, it is sitting down. Without
  // this the flat spends its evenings on separate chairs in silence.
  const needsCompany = goal === 'social';
  let bestCost = Number.POSITIVE_INFINITY;
  const nowMinute = world.clock.day * 1440 + world.clock.minuteOfDay;

  for (const object of world.apartment.objects) {
    if (isBlocked(agent.blocked, object.id, nowMinute)) continue;
    if (goal === 'sleep' && world.playersBeds?.includes(object.id) === true) continue;
    for (const def of interactionsOf(object)) {
      if (!wanted.includes(def.verb)) continue;
      /*
       * Room for this raccoon depends on what it means to do: a sofa seats
       * two who want to sit and only one who wants to lie down on it.
       * Checking the object rather than the seat had the whole sofa claimed
       * by the first raccoon to sit on it, so the flat never sat together.
       */
      if (!isFreeFor(reservations, object.id, agent.id, restCapacity(object, def.anim))) continue;
      const seating = seatingFor(world.apartment, object, def, reservations, agent.id);
      if (seating === null) continue;
      if (!hasElbowRoom(world.apartment, reservations, agent.id, object, seating)) continue;
      if (gateRefusal(def, agent.needs) !== undefined) continue;
      if (def.moneyDelta < 0 && world.household.balance + def.moneyDelta < 0) continue;

      // Your own bed beats a nearer one, and a mess you can see beats a
      // tidier corner of the flat: both are expressed as a distance discount
      // so the comparison stays one number.
      if (needsCompany) {
        const spot = interactSpot(object);
        const company = world.occupants.some(
          (other) => Math.hypot(other.x - spot.x, other.z - spot.z) <= AI.companyMetres,
        );
        if (!company) continue;
      }

      let cost = distance(agent, object);
      if (goal === 'sleep' && object.id === bedObjectId) cost -= 12;
      else if (goal === 'sleep' && object.kind === 'bed' && PRIVATE_BEDS.has(object.id)) {
        cost += AI.othersBedMetres;
      }
      // Whatever they have just finished is the least interesting thing in
      // the flat: it stops a raccoon sitting on one chair all evening.
      if (object.id === agent.lastObjectId) cost += 8;
      if (goal === 'tidy' && world.messes.some((m) => m.objectId === object.id)) cost -= 12;
      if (cost < bestCost) {
        bestCost = cost;
        best = { goal, objectId: object.id, verb: def.verb, on: seating.on };
      }
    }
  }
  return best;
}

export function scoreGoals(
  def: RoommateDef,
  agent: Agent,
  world: AiWorld,
  reservations: Reservations,
): readonly ScoredGoal[] {
  const scored: ScoredGoal[] = [];
  for (const goal of GOAL_IDS) {
    const target = targetFor(agent, goal, world, reservations, def.bedObjectId);
    if (!target) continue;

    // A need in the critical band stops being a preference. Nothing the flat
    // wants outranks a raccoon that has not eaten.
    const need = GOAL_NEED[goal];
    const critical =
      need !== null && agent.needs[need] < NEEDS.criticalBelow ? AI.criticalBoost : 1;

    const bias = scheduleBias(def, world.clock, goal);
    const score =
      critical *
        housePressure(goal, agent, world, bias) *
        bias *
        def.weights[goal] *
        moodMultiplier(goal, agent.mood.valence) -
      (agent.goal !== null && agent.goal !== goal ? AI.switchingCost : 0);

    if (score > 0) scored.push({ ...target, score });
  }
  return scored.sort((a, b) =>
    b.score === a.score ? (a.goal < b.goal ? -1 : 1) : b.score - a.score,
  );
}

export interface Decision {
  readonly choice: GoalChoice | undefined;
  readonly rng: RngState;
}

/** Scores every goal, then picks among the best few, weighted by score. */
export function decide(
  def: RoommateDef,
  agent: Agent,
  world: AiWorld,
  reservations: Reservations,
  rng: RngState,
): Decision {
  const scored = scoreGoals(def, agent, world, reservations).slice(0, AI.topCandidates);
  const picked = pickWeighted(rng, scored, (goal) => goal.score ** AI.pickSharpness);
  return { choice: picked.value, rng: picked.state };
}
