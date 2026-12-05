/**
 * The flat, running itself.
 *
 * Three roommates wake, eat, work, slouch and sleep on their own hours, notice
 * what you leave behind and say something about it. Everything in here is
 * pure and seeded: `stepAgents` takes a state and hands back the next one, so
 * the same seed lives the same day on every machine and on the server.
 *
 * Decisions are not taken every tick. An agent re-decides when its plan ends,
 * when a schedule band turns over, when it notices a mess, or when its
 * decision floor arrives — which is a few times a sim hour, not sixty times a
 * second.
 */

import {
  AI,
  INTERACT,
  ROOMMATES,
  getPersonality,
  type CharacterId,
  type InteractionDef,
  type ObjectDef,
  type RoommateDef,
  type SpeechTrigger,
} from '@roomate/content';
import { stepMovement, type MoverState } from '../core/movement.js';
import { pickWeighted, type RngState } from '../core/rng.js';
import type { Obstacles } from '../world/collision.js';
import { hoursBetween, type SimClock } from '../clock/clock.js';
import { createNeeds, applyNeedDeltas, stepNeeds } from '../needs/needs.js';
import { findInteraction } from '../interact/catalogue.js';
import {
  gateRefusal,
  interactSpot,
  roomAt,
  type HouseholdState,
  type InteractionEffects,
} from '../interact/interact.js';
import { applyAgentInteractionToHousehold } from '../economy/household.js';
import { pickLine } from '../speech/speech.js';
import { decide, type AiWorld } from './decide.js';
import { crossedBand } from './schedule.js';
import { addGrievance, adjustRelationship, grievanceCount, hasGrievance, relationshipWith } from './memory.js';
import { isFreeFor, releaseAll, reserve, NO_RESERVATIONS, type Reservations } from './reservations.js';
import type { Agent, AgentLine, Mess } from './types.js';

export interface AgentsState {
  readonly agents: readonly Agent[];
  readonly reservations: Reservations;
  readonly messes: readonly Mess[];
  readonly rng: RngState;
}

export interface AgentsStepInput {
  readonly clock: SimClock;
  /** The clock before this step, for band and day crossings. */
  readonly previousClock: SimClock;
  readonly household: HouseholdState;
  readonly obstacles: Obstacles;
  readonly apartment: AiWorld['apartment'];
  /** Where the player is, so roommates can see them and the mess they left. */
  readonly player: { readonly id: string; readonly x: number; readonly z: number } | null;
  readonly dtSeconds: number;
  readonly dtMinutes: number;
}

export interface AgentsStepResult {
  readonly state: AgentsState;
  readonly household: HouseholdState;
  readonly speech: readonly AgentLine[];
  /** Somebody has had enough. The caller offers this to the event director. */
  readonly argument: { readonly agentId: CharacterId; readonly aboutId: string } | null;
}

export function absoluteMinute(clock: SimClock): number {
  return clock.day * 1440 + clock.minuteOfDay;
}

function objectById(apartment: AiWorld['apartment'], id: string): ObjectDef | undefined {
  return apartment.objects.find((o) => o.id === id);
}

function effectsFor(def: InteractionDef, agentId: string, objectId: string): InteractionEffects {
  return {
    interactionId: def.id,
    actorId: agentId,
    objectId,
    verb: def.verb,
    durationMinutes: def.durationMinutes,
    needDeltas: def.needDeltas,
    moneyDelta: def.moneyDelta,
    cleanlinessDelta: def.cleanlinessDelta,
    anim: def.anim,
    isChore: def.chore === true,
  };
}

/** The three of them, asleep or otherwise, where their own beds are. */
export function createAgents(apartment: AiWorld['apartment'], rng: RngState): AgentsState {
  const agents = ROOMMATES.map((def, index): Agent => {
    const bed = objectById(apartment, def.bedObjectId);
    const spot = bed ? interactSpot(bed) : (apartment.spawnPoints[index] ?? { x: 1, z: 1 });
    return {
      id: def.id,
      mover: { x: spot.x, z: spot.z, facing: 0, speed: 0 },
      needs: createNeeds(),
      mood: { valence: def.baselineMood },
      goal: null,
      targetObjectId: null,
      verb: null,
      activity: 'idle',
      remainingMinutes: 0,
      walkedMinutes: 0,
      // Staggered, so the three never re-decide on the same tick.
      nextDecisionMinute: index * AI.staggerMinutes,
      grievances: [],
      relationships: [],
      blockedObjectIds: [],
    };
  });
  return { agents, reservations: NO_RESERVATIONS, messes: [], rng };
}

/** Records that somebody left something behind for the flat to deal with. */
export function addMess(state: AgentsState, mess: Mess): AgentsState {
  if (state.messes.some((m) => m.objectId === mess.objectId)) return state;
  return { ...state, messes: [...state.messes, mess] };
}

function definitionFor(id: CharacterId): RoommateDef {
  const found = ROOMMATES.find((r) => r.id === id);
  if (!found) throw new Error(`No schedule for roommate: ${id}`);
  return found;
}

/** Personality drift, finally read by something: `fun` lands on sanity. */
function driftFor(def: RoommateDef): Partial<Record<'energy' | 'hygiene' | 'sanity' | 'social', number>> {
  const drift = getPersonality(def.personality).drift;
  return {
    energy: drift.energy,
    hygiene: drift.hygiene,
    sanity: drift.fun,
    social: drift.social,
  };
}

interface Shared {
  reservations: Reservations;
  messes: readonly Mess[];
  household: HouseholdState;
  rng: RngState;
  speech: AgentLine[];
  argument: { agentId: CharacterId; aboutId: string } | null;
}

interface Working extends Shared {
  agent: Agent;
}

function say(work: Working, trigger: SpeechTrigger): void {
  const line = pickLine(work.rng, trigger);
  work.rng = line.rng;
  if (line.line !== undefined) work.speech.push({ agentId: work.agent.id, text: line.line });
}

/** Lets go of the object in hand and goes back to deciding. */
function abandon(work: Working, nextDecisionMinute: number): void {
  work.reservations = releaseAll(work.reservations, work.agent.id);
  work.agent = {
    ...work.agent,
    activity: 'idle',
    goal: null,
    targetObjectId: null,
    verb: null,
    remainingMinutes: 0,
    walkedMinutes: 0,
    mover: { ...work.agent.mover, speed: 0 },
    nextDecisionMinute,
  };
}

function finishUsing(work: Working, apartment: AiWorld['apartment'], minute: number): void {
  const objectId = work.agent.targetObjectId;
  const verb = work.agent.verb;
  const object = objectId === null ? undefined : objectById(apartment, objectId);
  const def = object && verb !== null ? findInteraction(object.kind, verb) : undefined;

  if (def && object) {
    const effects = effectsFor(def, work.agent.id, object.id);
    work.household = applyAgentInteractionToHousehold(work.household, effects);
    work.agent = { ...work.agent, needs: applyNeedDeltas(work.agent.needs, def.needDeltas) };

    const cleared = work.messes.find((m) => m.objectId === object.id);
    if (cleared && effects.isChore) {
      work.messes = work.messes.filter((m) => m.objectId !== object.id);
      work.agent = {
        ...work.agent,
        relationships: adjustRelationship(work.agent.relationships, cleared.byId, {
          warmth: -2,
          trust: 1,
        }),
      };
      say(work, 'mess-cleaned');
    } else if (effects.isChore) {
      say(work, 'chore-done');
    } else if (def.verb === 'sleep' || def.verb === 'nap') {
      say(work, 'waking');
    }
  }

  abandon(work, minute);
}

function startUsing(work: Working, def: InteractionDef, minute: number): void {
  if (def.verb === 'sleep') say(work, 'turning-in');
  work.agent = {
    ...work.agent,
    activity: 'using',
    remainingMinutes: def.durationMinutes,
    walkedMinutes: 0,
    mover: { ...work.agent.mover, speed: 0 },
    nextDecisionMinute: minute + def.durationMinutes,
  };
}

function walk(work: Working, object: ObjectDef, input: AgentsStepInput, minute: number): void {
  const spot = interactSpot(object);
  const dx = spot.x - work.agent.mover.x;
  const dz = spot.z - work.agent.mover.z;
  const reach = Math.hypot(dx, dz);

  if (reach <= INTERACT.reachMetres) {
    const verb = work.agent.verb;
    const def = verb === null ? undefined : findInteraction(object.kind, verb);
    if (!def || gateRefusal(def, work.agent.needs) !== undefined) {
      abandon(work, minute);
      return;
    }
    startUsing(work, def, minute);
    return;
  }

  const length = reach || 1;
  const mover: MoverState = stepMovement(
    work.agent.mover,
    { x: dx / length, z: dz / length, run: false },
    input.dtSeconds,
    input.obstacles,
  );
  const walked = work.agent.walkedMinutes + input.dtMinutes;
  work.agent = { ...work.agent, mover, walkedMinutes: walked };
  // Stuck behind the sofa for long enough is a plan that has failed. The
  // object goes on a short blocklist so the next decision does not walk the
  // same raccoon into the same corner for the rest of the day.
  if (walked > AI.walkTimeoutMinutes) {
    const blocked = [...work.agent.blockedObjectIds, object.id].slice(-AI.blockedObjects);
    abandon(work, minute + AI.decisionFloorMinutes);
    work.agent = { ...work.agent, blockedObjectIds: blocked };
  }
}

/**
 * Seeing the washing up somebody else left. The reaction is weighted, not
 * scripted: a tidy raccoon in a good mood washes it, a messy one shrugs, and
 * a short-tempered one with a list of previous offences starts something.
 */
function noticeMesses(
  work: Working,
  def: RoommateDef,
  input: AgentsStepInput,
  minute: number,
): void {
  for (const mess of work.messes) {
    if (mess.byId === work.agent.id) continue;
    if (hasGrievance(work.agent.grievances, mess.byId, 'left-dishes', input.clock.day)) continue;

    const object = objectById(input.apartment, mess.objectId);
    if (!object) continue;
    const spot = interactSpot(object);
    const near =
      Math.hypot(work.agent.mover.x - spot.x, work.agent.mover.z - spot.z) <= AI.noticeMetres ||
      roomAt(input.apartment, work.agent.mover.x, work.agent.mover.z)?.id === object.room;
    if (!near) continue;

    const relationship = relationshipWith(work.agent.relationships, mess.byId);
    const previous = grievanceCount(work.agent.grievances, mess.byId, input.clock.day);

    work.agent = {
      ...work.agent,
      grievances: addGrievance(work.agent.grievances, {
        aboutId: mess.byId,
        kind: 'left-dishes',
        day: input.clock.day,
      }),
      mood: { valence: work.agent.mood.valence - AI.grievanceMoodCost },
      relationships: adjustRelationship(work.agent.relationships, mess.byId, {
        warmth: -AI.grievanceWarmthCost,
      }),
    };

    const reactions = [
      { id: 'wash', weight: def.tidiness * (1 + relationship.warmth / 200) },
      { id: 'ignore', weight: (1 - def.tidiness) * 1.2 },
      { id: 'argue', weight: def.temper * (previous / 2) * (1 - relationship.warmth / 100) },
    ] as const;
    const picked = pickWeighted(work.rng, reactions, (r) => Math.max(0, r.weight));
    work.rng = picked.state;

    if (picked.value?.id === 'argue') {
      say(work, 'argument');
      work.argument = { agentId: work.agent.id, aboutId: mess.byId };
    } else {
      say(work, 'mess-noticed');
    }

    if (picked.value?.id === 'wash' && isFreeFor(work.reservations, object.id, work.agent.id)) {
      const verb = findInteraction(object.kind, 'wash')?.verb ?? findInteraction(object.kind, 'tidy')?.verb;
      if (verb !== undefined) {
        work.reservations = reserve(work.reservations, object.id, work.agent.id);
        work.agent = {
          ...work.agent,
          goal: 'tidy',
          targetObjectId: object.id,
          verb,
          activity: 'walking',
          walkedMinutes: 0,
          nextDecisionMinute: minute + AI.decisionFloorMinutes,
        };
      }
    }
    // One grievance a tick is plenty; a monologue is not a flat.
    return;
  }
}

export function stepAgents(state: AgentsState, input: AgentsStepInput): AgentsStepResult {
  const dtHours = hoursBetween(input.previousClock, input.clock);
  const minute = absoluteMinute(input.clock);

  const shared: Shared = {
    reservations: state.reservations,
    messes: state.messes,
    household: input.household,
    rng: state.rng,
    speech: [],
    argument: null,
  };

  const next: Agent[] = [];

  for (const agent of state.agents) {
    const def = definitionFor(agent.id);
    const work: Working = { ...shared, agent };

    // Needs and mood move every tick; decisions do not.
    const newDay = input.clock.day !== input.previousClock.day;
    const drift = driftFor(def);
    work.agent = {
      ...work.agent,
      blockedObjectIds: newDay ? [] : work.agent.blockedObjectIds,
      needs: stepNeeds(work.agent.needs, dtHours, { gainPerHour: drift }),
      mood: {
        valence:
          work.agent.mood.valence +
          (def.baselineMood - work.agent.mood.valence) * AI.moodDriftPerHour * dtHours,
      },
    };

    if (work.agent.activity === 'using') {
      const remaining = work.agent.remainingMinutes - input.dtMinutes;
      work.agent = { ...work.agent, remainingMinutes: remaining };
      if (remaining <= 0) finishUsing(work, input.apartment, minute);
    } else if (work.agent.activity === 'walking') {
      const object =
        work.agent.targetObjectId === null
          ? undefined
          : objectById(input.apartment, work.agent.targetObjectId);
      if (object) walk(work, object, input, minute);
      else abandon(work, minute);
    }

    if (work.agent.activity === 'idle') {
      noticeMesses(work, def, input, minute);
    }

    const due =
      work.agent.activity === 'idle' &&
      (minute >= work.agent.nextDecisionMinute ||
        crossedBand(def, input.previousClock, input.clock));

    if (due) {
      const world: AiWorld = {
        apartment: input.apartment,
        clock: input.clock,
        household: work.household,
        messes: work.messes,
        occupants: [
          ...state.agents.filter((a) => a.id !== agent.id).map((a) => ({ id: a.id, x: a.mover.x, z: a.mover.z })),
          ...(input.player ? [input.player] : []),
        ],
      };
      const chosen = decide(def, work.agent, world, work.reservations, work.rng);
      work.rng = chosen.rng;
      if (chosen.choice) {
        work.reservations = reserve(work.reservations, chosen.choice.objectId, work.agent.id);
        work.agent = {
          ...work.agent,
          goal: chosen.choice.goal,
          targetObjectId: chosen.choice.objectId,
          verb: chosen.choice.verb,
          activity: 'walking',
          walkedMinutes: 0,
          nextDecisionMinute: minute + AI.decisionFloorMinutes,
        };
      } else {
        work.agent = { ...work.agent, nextDecisionMinute: minute + AI.decisionFloorMinutes };
      }
    }

    next.push(work.agent);
    shared.reservations = work.reservations;
    shared.messes = work.messes;
    shared.household = work.household;
    shared.rng = work.rng;
    shared.argument = work.argument ?? shared.argument;
  }

  return {
    state: {
      agents: next,
      reservations: shared.reservations,
      messes: shared.messes,
      rng: shared.rng,
    },
    household: shared.household,
    speech: shared.speech,
    argument: shared.argument,
  };
}
