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
  APPROACH,
  INTERACT,
  MOVEMENT,
  REST,
  ROOMMATES,
  getPersonality,
  type CharacterId,
  type InteractionDef,
  type InteriorObjectDef,
  type RoommateDef,
  type SpeechTrigger,
} from '@roomate/content';
import { stepMovement, type MoverState } from '../core/movement.js';
import { clearingStep } from '../world/collision.js';
import { wallBetween } from '../world/wallBetween.js';
import { comfortAt, comfortDrain } from '../world/comfort.js';
import { createRng, nextInt, pickWeighted, type RngState } from '../core/rng.js';
import type { Obstacles } from '../world/collision.js';
import { hoursBetween, type SimClock } from '../clock/clock.js';
import { createNeeds, applyNeedDeltas, stepNeeds } from '../needs/needs.js';
import { bodyOfAgent, placeIsFree } from './elbowRoom.js';
import {
  givesWayTo,
  inPassage,
  towardsRecess,
  wayIsClear,
  type GivingWay,
  type Walker,
} from './passage.js';
import { findInteraction } from '../interact/catalogue.js';
import { bodyExtras } from '../interact/interact.js';
import { restCapacity } from '../interact/rest.js';
import { poseOf } from '../interact/seating.js';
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
import { routeBetween, WAYPOINT_REACH, type Point } from './navigate.js';
import { blockObject } from './blocked.js';
import { crossedBand, minutesLeftInNight } from './schedule.js';
import {
  addGrievance,
  adjustRelationship,
  grievanceCount,
  hasGrievance,
  relationshipWith,
} from './memory.js';
import {
  isFreeFor,
  releaseAll,
  reserve,
  reserveSeat,
  NO_RESERVATIONS,
  type Reservations,
} from './reservations.js';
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
  /** See `AiWorld.playersBeds`. */
  readonly playersBeds?: readonly string[];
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

function objectById(apartment: AiWorld['apartment'], id: string): InteriorObjectDef | undefined {
  return apartment.objects.find((o) => o.id === id);
}

function effectsFor(
  def: InteractionDef,
  agentId: string,
  objectId: string,
  apartment: AiWorld['apartment'],
): InteractionEffects {
  return {
    interactionId: def.id,
    actorId: agentId,
    objectId,
    verb: def.verb,
    durationMinutes: def.durationMinutes,
    needDeltas: def.needDeltas,
    moneyDelta: def.moneyDelta,
    pocketDelta: 0,
    cleanlinessDelta: def.cleanlinessDelta,
    anim: def.anim,
    isChore: def.chore === true,
    ...bodyExtras(apartment, objectId, def),
  };
}

/**
 * Who the flat's AI roommates are, once a player has moved in.
 *
 * The flat sleeps `sleeps`. A player who is one of the roommates takes that
 * roommate's place. A player from outside takes a bed too, so when the flat
 * is full one AI roommate makes way (DECISIONS, 15 December: four roommates,
 * the flat sleeps four). Which one is drawn from the house seed, so every
 * machine agrees, and over many flats each of them is the one away in turn,
 * never always the same raccoon.
 */
export function flatCast(
  sleeps: number,
  seed: number,
  playerId?: CharacterId,
): readonly RoommateDef[] {
  const cast = ROOMMATES.filter((def) => def.id !== playerId);
  const beds = playerId === undefined ? sleeps : sleeps - 1;
  const over = cast.length - Math.max(0, beds);
  if (over <= 0) return cast;
  const away = new Set<number>();
  let rng = createRng(seed);
  while (away.size < over) {
    const draw = nextInt(rng, cast.length);
    rng = draw.state;
    away.add(draw.value);
  }
  return cast.filter((_, index) => !away.has(index));
}

/**
 * The flat's residents, stood on its own spawn points.
 *
 * Not beside their beds: a bedroom whose doorway the furniture has narrowed
 * below the collision radius is a room a raccoon cannot walk out of, and the
 * spawn points are the one place the apartment data guarantees is clear.
 *
 * `playerId` is the roommate a human has taken over. There are three of them
 * and the player picks one, so without this the flat runs an AI copy of the
 * raccoon the player is already driving: two Bosses, one of whom opens the
 * fridge on his own. Left out, the whole cast is simulated, which is what the
 * tests and a spectator view want.
 */
export function createAgents(
  apartment: AiWorld['apartment'],
  rng: RngState,
  playerId?: CharacterId,
  cast: readonly RoommateDef[] = ROOMMATES.filter((def) => def.id !== playerId),
): AgentsState {
  const points = apartment.spawnPoints;
  const agents = cast.map((def, index): Agent => {
    const spot = points[(index + 1) % Math.max(1, points.length)] ?? { x: 1, z: 1 };
    return {
      id: def.id,
      mover: { x: spot.x, z: spot.z, facing: 0, speed: 0 },
      needs: createNeeds(),
      mood: { valence: def.baselineMood },
      goal: null,
      targetObjectId: null,
      verb: null,
      seatOn: null,
      seat: 0,
      activity: 'idle',
      remainingMinutes: 0,
      lastObjectId: null,
      path: [],
      walkedMinutes: 0,
      stalledMinutes: 0,
      passageMinutes: 0,
      givingWay: null,
      wasAt: null,
      // Staggered, so the three never re-decide on the same tick, and from
      // one step in: nobody walks off in the minute a session opens on them.
      nextDecisionMinute: (index + 1) * AI.staggerMinutes,
      grievances: [],
      fondness: [],
      relationships: [],
      blocked: [],
    };
  });
  return { agents, reservations: NO_RESERVATIONS, messes: [], rng };
}

/** Records that somebody left something behind for the flat to deal with. */
export function addMess(state: AgentsState, mess: Mess): AgentsState {
  if (state.messes.some((m) => m.objectId === mess.objectId)) return state;
  return { ...state, messes: [...state.messes, mess] };
}

/** Where he walks to for what he is about: the seat he has claimed, or the thing itself. */
function goalSpot(
  agent: Pick<Agent, 'targetObjectId' | 'seatOn'>,
  apartment: AiWorld['apartment'],
): Point | undefined {
  const id = agent.seatOn ?? agent.targetObjectId;
  const object = id === null ? undefined : objectById(apartment, id);
  return object === undefined ? undefined : interactSpot(object);
}

/** Where what he is about is done from, and the way there from where he is; null when he is about nothing. */
export function routeOf(
  agent: Agent,
  apartment: AiWorld['apartment'],
): { readonly to: Point; readonly way: readonly Point[] } | null {
  const to = goalSpot(agent, apartment);
  if (to === undefined) return null;
  return { to, way: trimRoute(agent.mover, routeBetween(apartment, agent.mover, to)) };
}

/** Drops a leading waypoint the raccoon is already past. */
function trimRoute(from: Point, route: readonly Point[]): readonly Point[] {
  const first = route[0];
  const second = route[1];
  if (!first || !second) return route;
  const fromSecond = Math.hypot(from.x - second.x, from.z - second.z);
  const firstSecond = Math.hypot(first.x - second.x, first.z - second.z);
  return fromSecond <= firstSecond ? route.slice(1) : route;
}

function definitionFor(id: CharacterId): RoommateDef {
  const found = ROOMMATES.find((r) => r.id === id);
  if (!found) throw new Error(`No schedule for roommate: ${id}`);
  return found;
}

/** Personality drift, finally read by something: `fun` lands on sanity. */
function driftFor(
  def: RoommateDef,
): Partial<Record<'energy' | 'hygiene' | 'sanity' | 'social', number>> {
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
    seatOn: null,
    seat: 0,
    remainingMinutes: 0,
    path: [],
    walkedMinutes: 0,
    stalledMinutes: 0,
    givingWay: null,
    wasAt: null,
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
    const effects = effectsFor(def, work.agent.id, object.id, apartment);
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

function startUsing(work: Working, def: InteractionDef, minute: number, clock: SimClock): void {
  if (def.verb === 'sleep') say(work, 'turning-in');
  work.agent = {
    ...work.agent,
    activity: 'using',
    givingWay: null,
    remainingMinutes: sleepMinutes(work.agent.id, def, clock),
    walkedMinutes: 0,
    stalledMinutes: 0,
    wasAt: null,
    mover: { ...work.agent.mover, speed: 0 },
    nextDecisionMinute: minute + sleepMinutes(work.agent.id, def, clock),
  };
}

/**
 * How long this use actually lasts.
 *
 * Everything but a full night runs its listed time. A night in bed is a
 * 420-minute block nothing interrupts, so a roommate who turned in at four
 * in the morning stayed there until eleven however early a riser they are —
 * which had the Boss and the Freeloader both asleep all morning and no
 * routine to tell apart. A night now ends when that roommate's own night
 * ends, with a floor so a bedtime five minutes before the alarm is still
 * worth taking.
 */
function sleepMinutes(id: CharacterId, def: InteractionDef, clock: SimClock): number {
  if (def.verb !== 'sleep') return def.durationMinutes;
  const left = minutesLeftInNight(definitionFor(id), clock);
  /*
   * Out of hours it is a kip, not a night. A raccoon who ran its energy
   * down by lunchtime took the whole 420-minute block at twenty past
   * twelve and slept until seven in the evening — the "sleeping mostly"
   * the founder watched. See `AI.daytimeSleepMinutes`.
   */
  if (left === null) return Math.min(def.durationMinutes, AI.daytimeSleepMinutes);
  return Math.max(AI.decisionFloorMinutes, Math.min(def.durationMinutes, left));
}

/** Movement is sub-stepped so a coarse tick cannot overshoot a doorway. */
const MAX_MOVE_STEP_SECONDS = 0.2;

/** Everybody on the move he might meet in a passage. */
function walkersFor(others: readonly Agent[], input: AgentsStepInput): Walker[] {
  const walking = others.flatMap((other): Walker[] => {
    if (other.activity !== 'walking') return [];
    const spot = goalSpot(other, input.apartment);
    const heading = other.path[0] ?? spot ?? other.mover;
    const { x, z } = other.mover;
    const { id, passageMinutes, givingWay } = other;
    return [
      {
        id,
        x,
        z,
        heading,
        onward: [...other.path.slice(1), ...(spot === undefined ? [] : [spot])],
        passageMinutes,
        aside: givingWay !== null && !givingWay.over && !givingWay.leaving,
      },
    ];
  });
  if (input.player === null) return walking;
  return [
    ...walking,
    { ...input.player, heading: null, onward: [], passageMinutes: Infinity, aside: false },
  ];
}

/**
 * Taking turns where two do not fit: true while he is stepping out of the
 * way or waiting there, and his own walk stands still.
 */
function givesWay(
  work: Working,
  input: AgentsStepInput,
  spot: Point,
  others: readonly Agent[],
): boolean {
  const { apartment, obstacles, dtMinutes } = input;
  const inside = inPassage(apartment, obstacles, work.agent.mover);
  const passageMinutes = inside ? work.agent.passageMinutes + dtMinutes : 0;
  work.agent = { ...work.agent, passageMinutes };
  const was = work.agent.givingWay;
  if (was?.over === true) return false;
  const walkers = walkersFor(others, input);
  const heading = work.agent.path[0] ?? spot;
  const giving = was ?? givesWayTo(work.agent, heading, walkers, apartment, obstacles);
  if (giving === null) return false;
  const { mover } = work.agent;
  const goTo = (aim: Point, now: GivingWay): true => {
    const gone = Math.hypot(aim.x - mover.x, aim.z - mover.z) || 1;
    const push = { x: (aim.x - mover.x) / gone, z: (aim.z - mover.z) / gone, run: false };
    const moved = stepMovement(mover, push, input.dtSeconds, obstacles);
    work.agent = { ...work.agent, mover: moved, givingWay: now };
    return true;
  };
  const waitedMinutes = giving.waitedMinutes + dtMinutes;
  const over = giving.waitedMinutes > AI.passage.patienceMinutes;
  if (over || giving.leaving || wayIsClear(giving, walkers, apartment, obstacles)) {
    const { door } = giving;
    const back = door === null ? 0 : Math.hypot(door.x - mover.x, door.z - mover.z);
    /* Square out of the doorway again, not slantwise into its frame. */
    if (
      door !== null &&
      back > AI.passage.arrivedM &&
      waitedMinutes < 2 * AI.passage.patienceMinutes
    )
      return goTo(door, { ...giving, waitedMinutes, leaving: true });
    const path = trimRoute(mover, routeBetween(apartment, mover, spot));
    work.agent = { ...work.agent, path, givingWay: over ? { ...giving, over } : null };
    return false;
  }
  const aim = towardsRecess(giving, mover, apartment, obstacles);
  if (aim !== null) return goTo(aim, { ...giving, waitedMinutes });
  const other = walkers.find(({ id }) => id === giving.toId);
  const facing =
    other === undefined ? mover.facing : Math.atan2(other.x - mover.x, other.z - mover.z);
  work.agent = {
    ...work.agent,
    mover: { ...mover, facing, speed: 0 },
    givingWay: { ...giving, waitedMinutes },
  };
  return true;
}

function walk(
  work: Working,
  object: InteriorObjectDef,
  input: AgentsStepInput,
  minute: number,
  others: readonly Agent[],
): void {
  const spot = goalSpot(work.agent, input.apartment) ?? interactSpot(object);
  if (givesWay(work, input, spot, others)) return;
  let remaining = input.dtSeconds;

  while (remaining > 0) {
    const step = Math.min(MAX_MOVE_STEP_SECONDS, remaining);
    remaining -= step;

    // Walk the waypoints first, then the object itself. Anything already
    // under foot is dropped, so a raccoon never doubles back to a door it is
    // standing in.
    let path = work.agent.path;
    while (path.length > 0) {
      const next = path[0];
      if (next === undefined) break;
      const near = Math.hypot(next.x - work.agent.mover.x, next.z - work.agent.mover.z);
      if (near > WAYPOINT_REACH) break;
      path = path.slice(1);
    }
    if (path !== work.agent.path) work.agent = { ...work.agent, path };

    const atSpot = Math.hypot(spot.x - work.agent.mover.x, spot.z - work.agent.mover.z);
    if (
      path.length === 0 &&
      atSpot <= INTERACT.reachMetres &&
      !wallBetween(input.apartment, work.agent.mover, spot)
    ) {
      const verb = work.agent.verb;
      const def = verb === null ? undefined : findInteraction(object.kind, verb);
      if (!def || gateRefusal(def, work.agent.needs) !== undefined) {
        abandon(work, minute);
        return;
      }
      const bodies = [
        ...others
          .filter((other) => other.activity !== 'walking')
          .map((other) => bodyOfAgent(other, input.apartment)),
        ...(input.player ? [input.player] : []),
      ];
      const frame = poseOf(input.apartment, work.agent)?.frame ?? null;
      if (!placeIsFree(work.agent, frame, bodies)) {
        const blocked = blockObject(work.agent.blocked, object.id, minute);
        abandon(work, minute);
        work.agent = { ...work.agent, blocked };
        return;
      }
      startUsing(work, def, minute, input.clock);
      return;
    }

    const heading: Point = path[0] ?? spot;
    const dx = heading.x - work.agent.mover.x;
    const dz = heading.z - work.agent.mover.z;
    const length = Math.hypot(dx, dz) || 1;
    /*
     * Wedged: collision slides one axis at a time, so the inside corner of
     * a chair shuts both and the heading is useless. Step towards open floor
     * for as long as that lasts. A roommate found one of these pockets on
     * the way to bed, stood in it until the walk timed out, put his own bed
     * on the blocklist for the day and slept on the sofa instead.
     */
    const wedged = work.agent.stalledMinutes > APPROACH.unwedgeMinutes;
    const out = wedged ? clearingStep(work.agent.mover, MOVEMENT.radius, input.obstacles) : null;
    const aim = out ?? { x: dx / length, z: dz / length };
    const mover: MoverState = stepMovement(
      work.agent.mover,
      { x: aim.x, z: aim.z, run: false },
      step,
      input.obstacles,
    );
    work.agent = { ...work.agent, mover };
  }

  const walked = work.agent.walkedMinutes + input.dtMinutes;
  const wasAt = work.agent.wasAt ?? { x: work.agent.mover.x, z: work.agent.mover.z };
  const gained = Math.hypot(work.agent.mover.x - wasAt.x, work.agent.mover.z - wasAt.z);
  const moving = gained > APPROACH.progressMetres;
  work.agent = {
    ...work.agent,
    walkedMinutes: walked,
    stalledMinutes: moving ? 0 : work.agent.stalledMinutes + input.dtMinutes,
    wasAt: moving ? { x: work.agent.mover.x, z: work.agent.mover.z } : wasAt,
  };
  /*
   * Stuck behind the sofa, or walking for too long, is a plan that has
   * failed. Getting nowhere gives up after `AI.stallGiveUpMinutes` rather
   * than the whole walk timeout (FLAT-276). The object goes on a short
   * blocklist for `AI.blockedRetryMinutes` (FLAT-277), so the next decision
   * picks something else and the object is tried again later the same day.
   */
  const stalled = work.agent.stalledMinutes > AI.stallGiveUpMinutes;
  if (stalled || walked > AI.walkTimeoutMinutes) {
    const blocked = blockObject(work.agent.blocked, object.id, minute);
    abandon(work, minute + AI.decisionFloorMinutes);
    work.agent = { ...work.agent, blocked };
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
    if (hasGrievance(work.agent.grievances, mess.byId, mess.objectId, input.clock.day)) continue;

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
        objectId: mess.objectId,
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
      // The first time is a sigh. The second is a conversation.
      { id: 'argue', weight: def.temper * previous * (1 - relationship.warmth / 100) },
    ] as const;
    const picked = pickWeighted(work.rng, reactions, (r) => Math.max(0, r.weight));
    work.rng = picked.state;

    if (picked.value?.id === 'argue') {
      say(work, 'argument');
      work.argument = { agentId: work.agent.id, aboutId: mess.byId };
    } else {
      say(work, 'mess-noticed');
    }

    const handsFree = work.agent.activity !== 'using';
    if (
      picked.value?.id === 'wash' &&
      handsFree &&
      isFreeFor(work.reservations, object.id, work.agent.id)
    ) {
      const verb =
        findInteraction(object.kind, 'wash')?.verb ?? findInteraction(object.kind, 'tidy')?.verb;
      if (verb !== undefined) {
        work.reservations = reserve(
          releaseAll(work.reservations, work.agent.id),
          object.id,
          work.agent.id,
        );
        work.agent = {
          ...work.agent,
          goal: 'tidy',
          targetObjectId: object.id,
          verb,
          seatOn: null,
          seat: 0,
          activity: 'walking',
          path: trimRoute(work.agent.mover, routeBetween(input.apartment, work.agent.mover, spot)),
          walkedMinutes: 0,
          nextDecisionMinute: minute + AI.decisionFloorMinutes,
        };
      }
    }
    // One grievance a tick is plenty; a monologue is not a flat.
    return;
  }
}

/**
 * What the raccoon is doing to its own energy drain right now.
 *
 * Lying down stops it and sitting slows it. Without this a roommate burned
 * energy at the full rate through an eight-hour night and was handed it all
 * back on waking, so every one of them spent the day pinned at zero, every
 * decision was a critical-energy decision, and the flat slept through the
 * afternoon. The numbers are `REST.drain` in `packages/content`.
 */
function restScale(
  agent: Agent,
  apartment: AiWorld['apartment'],
): Partial<Record<'energy', number>> {
  const pose = restingPose(agent, apartment);
  if (pose === undefined) return {};
  return { energy: REST.drain[pose] };
}

/** The pose a raccoon is holding right now, if it is off its feet at all. */
function restingPose(agent: Agent, apartment: AiWorld['apartment']): 'sit' | 'lie' | undefined {
  return agent.activity === 'using' ? poseOf(apartment, agent)?.frame?.pose : undefined;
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

    /*
     * A personality's own tiredness does not follow it into bed: the
     * hustler's energy drift went on pulling through an eight-hour night,
     * so the one thing meant to restore energy still lost it.
     */
    const lying = restingPose(work.agent, input.apartment) === 'lie';
    const drift = lying ? { ...driftFor(def), energy: 0 } : driftFor(def);
    work.agent = {
      ...work.agent,
      needs: stepNeeds(work.agent.needs, dtHours, {
        gainPerHour: drift,
        rateScale: {
          ...comfortDrain(
            comfortAt(
              input.apartment,
              work.agent.mover.x,
              work.agent.mover.z,
              input.clock.minuteOfDay,
            ),
          ),
          ...restScale(work.agent, input.apartment),
        },
      }),
      mood: {
        valence:
          work.agent.mood.valence +
          (def.baselineMood - work.agent.mood.valence) * AI.moodDriftPerHour * dtHours,
      },
    };

    // Noticing happens whatever they are doing: you can see the sink from
    // the doorway. Only what they do about it waits for a free pair of hands.
    noticeMesses(work, def, input, minute);

    if (work.agent.activity === 'using') {
      const remaining = work.agent.remainingMinutes - input.dtMinutes;
      work.agent = { ...work.agent, remainingMinutes: remaining };
      if (remaining <= 0) finishUsing(work, input.apartment, minute);
    } else if (work.agent.activity === 'walking') {
      const object =
        work.agent.targetObjectId === null
          ? undefined
          : objectById(input.apartment, work.agent.targetObjectId);
      const others = [...next, ...state.agents.slice(next.length + 1)];
      if (object) walk(work, object, input, minute, others);
      else abandon(work, minute);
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
        ...(input.playersBeds === undefined ? {} : { playersBeds: input.playersBeds }),
        occupants: [
          ...state.agents
            .filter((a) => a.id !== agent.id)
            .map((a) => ({ id: a.id, x: a.mover.x, z: a.mover.z })),
          ...(input.player ? [input.player] : []),
        ],
      };
      const chosen = decide(def, work.agent, world, work.reservations, work.rng);
      work.rng = chosen.rng;
      if (chosen.choice) {
        const spot = objectById(input.apartment, chosen.choice.objectId);
        /*
         * Claim a seat, not the whole sofa: two roommates sit down together,
         * and the one who arrives second takes the other cushion rather than
         * the one already sat on. A job at a table claims the table, and the
         * chair he does it in.
         */
        const { on } = chosen.choice;
        const chosenDef = spot ? findInteraction(spot.kind, chosen.choice.verb) : undefined;
        const seat = on === null ? undefined : objectById(input.apartment, on.objectId);
        if (on?.objectId !== chosen.choice.objectId) {
          work.reservations = reserve(work.reservations, chosen.choice.objectId, work.agent.id);
        }
        if (on !== null && seat !== undefined && chosenDef !== undefined) {
          work.reservations = reserveSeat(
            work.reservations,
            on.objectId,
            on.seat,
            work.agent.id,
            restCapacity(seat, chosenDef.anim),
          );
        }
        const at = goalSpot(
          { targetObjectId: chosen.choice.objectId, seatOn: on?.objectId ?? null },
          input.apartment,
        );
        work.agent = {
          ...work.agent,
          goal: chosen.choice.goal,
          targetObjectId: chosen.choice.objectId,
          verb: chosen.choice.verb,
          seatOn: on?.objectId ?? null,
          seat: on?.seat ?? 0,
          activity: 'walking',
          path: at
            ? trimRoute(work.agent.mover, routeBetween(input.apartment, work.agent.mover, at))
            : [],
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
