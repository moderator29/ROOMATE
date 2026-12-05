/**
 * The incident director: what happens to the flat, and when.
 *
 * Every event ends in a prompt with numbered choices, because the founder's
 * rule is that an event must offer a choice, a consequence and a possible
 * reward. Nothing here rolls `Math.random`: the director carries an RNG state
 * and hands the next one back, so a house with the same seed lives the same
 * week.
 */

import { HOUSE_EVENTS, type EventChoiceDef, type HouseEventDef } from '@roomate/content';
import { chance, pickWeighted, type RngState } from '../core/rng.js';
import { clockPhase, type SimClock } from '../clock/clock.js';

export const DIRECTOR = {
  /** At most this many events a day, so the flat is not a game show. */
  maxPerDay: 2,
} as const;

export interface DirectorState {
  readonly rng: RngState;
  readonly day: number;
  readonly firedToday: number;
  /** Event id to the last day it fired, for cooldowns. */
  readonly lastFiredDay: Readonly<Record<string, number>>;
}

export function createDirector(rng: RngState): DirectorState {
  return { rng, day: 0, firedToday: 0, lastFiredDay: {} };
}

/** An event that has fired and is waiting on the player. */
export interface EventInstance {
  readonly defId: string;
  readonly title: string;
  readonly line: string;
  readonly day: number;
  readonly choices: readonly EventChoiceDef[];
}

function eligible(def: HouseEventDef, state: DirectorState, clock: SimClock): boolean {
  if (def.phases.length > 0 && !def.phases.includes(clockPhase(clock))) return false;
  const last = state.lastFiredDay[def.id];
  if (last !== undefined && clock.day - last < def.cooldownDays) return false;
  return true;
}

export interface DirectorStep {
  readonly state: DirectorState;
  /** At most one per call: two events at once reads as noise, not drama. */
  readonly fired: EventInstance | undefined;
}

/**
 * Offers the director a chance to fire, at a phase change or a new day.
 * `probability` is how likely it is to take the chance at all, which is what
 * keeps a quiet afternoon quiet.
 */
export function rollEvent(
  state: DirectorState,
  clock: SimClock,
  probability: number,
  defs: readonly HouseEventDef[] = HOUSE_EVENTS,
): DirectorStep {
  const rolledOver = clock.day !== state.day;
  const base: DirectorState = rolledOver ? { ...state, day: clock.day, firedToday: 0 } : state;

  if (base.firedToday >= DIRECTOR.maxPerDay) return { state: base, fired: undefined };

  const gate = chance(base.rng, probability);
  if (!gate.value) return { state: { ...base, rng: gate.state }, fired: undefined };

  const candidates = defs.filter((def) => eligible(def, base, clock));
  const picked = pickWeighted(gate.state, candidates, (def) => def.weight);
  const rng = picked.state;
  if (!picked.value) return { state: { ...base, rng }, fired: undefined };

  const def = picked.value;
  return {
    state: {
      rng,
      day: clock.day,
      firedToday: base.firedToday + 1,
      lastFiredDay: { ...base.lastFiredDay, [def.id]: clock.day },
    },
    fired: {
      defId: def.id,
      title: def.title,
      line: def.line,
      day: clock.day,
      choices: def.choices,
    },
  };
}

export interface ChoiceOutcome {
  readonly rng: RngState;
  /** What the player is told happened. */
  readonly outcome: string;
  readonly needDeltas: NonNullable<EventChoiceDef['effects']['needDeltas']>;
  readonly moneyDelta: number;
  readonly cleanlinessDelta: number;
  /** False when a chancy choice went the other way. */
  readonly succeeded: boolean;
}

/**
 * Resolves the option the player picked. A choice with a `chance` rolls the
 * seeded RNG and falls back to its `failure`, so the same house with the same
 * seed gets the same luck.
 */
export function resolveChoice(rng: RngState, choice: EventChoiceDef): ChoiceOutcome {
  let state = rng;
  let succeeded = true;

  if (choice.chance !== undefined) {
    const roll = chance(state, choice.chance);
    state = roll.state;
    succeeded = roll.value;
  }

  const branch = succeeded ? choice : (choice.failure ?? choice);
  const effects = branch.effects;
  const outcome = succeeded ? choice.outcome : (choice.failure?.outcome ?? choice.outcome);

  return {
    rng: state,
    outcome,
    needDeltas: effects.needDeltas ?? {},
    moneyDelta: effects.moneyDelta ?? 0,
    cleanlinessDelta: effects.cleanlinessDelta ?? 0,
    succeeded,
  };
}
