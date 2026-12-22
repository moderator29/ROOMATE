/**
 * The crowd, in three tiers.
 *
 * The founder's rule, stated plainly: do not simulate every distant person at
 * full detail. So a district's people live at one of three costs, and which
 * one is decided by how far away the player is standing.
 *
 * - **Far.** A span lookup and an increment. No position is computed, no
 *   instance is drawn, no mind is thought. What exists at this range is a
 *   flow: how many people are moving along each pavement ring.
 * - **Middle.** The routine, evaluated. `poseInSpan` is a pure function of
 *   the citizen and the clock, so a middle person costs about thirty
 *   operations and carries no state at all — which is also why they can be
 *   promoted without a seam.
 * - **Near.** A mind on top of the routine: needs that decay, a mood, a
 *   utility choice every few sim minutes, a queue they can join, a bench
 *   they can sit on and a neighbour they can stop and talk to. Capped at
 *   `CROWD.tiers.nearBudget` people, because that is the whole point.
 *
 * Promotion and demotion use the same hysteresis the street's own level of
 * detail uses (`packages/world/src/district/streaming.ts`), and identity is
 * a property of the seed rather than of the tier: a person who walks in from
 * the far distance is not born when they arrive, they are the same citizen
 * with the same coat, standing where the routine already said they were.
 *
 * Pure: seeded RNG, the sim clock, no `Math.random`, no `Date.now`, no timer.
 */

import {
  AI,
  CONVERSATION,
  CROWD,
  CROWD_KINDS,
  KEEPER_WORKWEAR,
  NEEDS,
  WORKWEAR,
  getPersonality,
  getWeather,
  RESIDENTS,
  RESIDENT_ROOM,
  residentById,
  type PauseReason,
  type StopKind,
  type WeatherDef,
  type WeatherId,
} from '@roomate/content';
import { absoluteMinute } from '../agents.js';
import { hoursBetween, type SimClock } from '../../clock/clock.js';
import {
  createRng,
  nextRandom,
  pickWeighted,
  seedFromString,
  type RngState,
} from '../../core/rng.js';
import { createNeeds, stepNeeds, type Needs } from '../../needs/needs.js';
import { needPressure } from '../decide.js';
import { adjustRelationship, relationshipWith } from '../memory.js';
import type { Relationship } from '../types.js';
import {
  hairColour,
  makeCitizens,
  workwearFor,
  type Citizen,
  type CitizenLook,
} from './citizens.js';
import { conversationId, conversationSpot } from './conversation.js';
import { outOfBlocks, stationOpenAt, type CrowdGround, type CrowdStation } from './ground.js';
import {
  buildDayPlan,
  isOutdoors,
  paceOf,
  poseInSpan,
  spanAt,
  type DayPlan,
  type RoutinePose,
} from './routine.js';
import { weatherOnDay } from './weather.js';
import { easeSpread, spaceOut, type SpreadOffset } from './spacing.js';
import { assignPosts, stationArrival, waitArrival, type Arrival, type CrowdPost } from './posts.js';
import { clearOfCast, clearOfVehicles, type CrowdCastSpot, type CrowdVehicle } from './vehicles.js';
import type { Pastime } from './pastime.js';
import {
  cornerKeeper,
  createResidentCast,
  residentsOut,
  withReaction,
  type ResidentCast,
  type ResidentShown,
} from './residents.js';
import {
  createReactions,
  stepReactions,
  type PlayerOnFoot,
  type ReactionState,
  type ResidentMemory,
} from '../../residents/reactions.js';

export type CrowdTier = 'near' | 'middle' | 'far';
export type CrowdActivity = 'walking' | 'standing' | 'queuing' | 'talking' | 'sitting';

/**
 * The index a keeper is drawn under.
 *
 * `index` seeds the renderer's walk phase, and a keeper never walks, so it
 * only has to be a number nobody else uses.
 */
const KEEPER_INDEX = -1;

/** One person, ready to be drawn. The renderer needs nothing else. */
export interface CrowdPerson {
  readonly id: string;
  readonly index: number;
  readonly tier: 'near' | 'middle';
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Metres a second, for the walk cycle. Zero when standing. */
  readonly speed: number;
  readonly activity: CrowdActivity;
  readonly look: CitizenLook;
  /**
   * The work garment they have on, or null for their own coat.
   *
   * Not part of `look`, because it is not a property of the person: it is
   * what this person is wearing at this hour, and it changes when their
   * day does. The renderer draws it as one instanced tabard over the
   * torso, so a street of garments costs one draw call and a street with
   * nobody on duty costs none.
   */
  readonly workwear: string | null;
  /**
   * The seat they are sitting on, in metres above the pavement, or null.
   *
   * Only ever set while they are actually sitting. The renderer has no
   * idea what a bench is and had been settling a sitting figure by a flat
   * 0.3 m, which put them *under* the paving: the bench's own seat height
   * travels with the person instead.
   */
  readonly seatY: number | null;
  /**
   * Why this person is standing still on their way somewhere, or null.
   *
   * `docs/FEEL.md`: stillness with a reason reads as alive and stillness
   * without one reads as broken. It is what turns the body — a window is
   * beside you, a kerb is in front of you — and the renderer may show it
   * however it likes, or not at all.
   */
  readonly reason: PauseReason | null;
  /**
   * The floor this person stands on, in metres above the ground the street
   * is drawn on; left out, the ground itself. The street never sets it: it
   * is for places with storeys, the mall's galleries and its escalator steps.
   */
  readonly floorY?: number;
  /**
   * The conversation this person is in, while they are talking: who is in
   * it (sorted, this person included) and its id. The renderer turns heads
   * to the speaker and shows the turns (`conversationBeat`).
   */
  readonly talk?: CrowdTalk;
  /**
   * What a place's passing crowd has in hand for the whole visit (a case
   * through the airport), over whatever `pastimeOf` would pick. Left out on
   * the street.
   */
  readonly carry?: Pastime;
  /** Who this is, when it is one of the residents, and what they are doing about you (`residents.ts`). */
  readonly resident?: ResidentShown;
}

export interface CrowdTalk {
  readonly id: string;
  readonly members: readonly string[];
  /** A one-off outburst rather than a chat: this is what is said, all the way through. */
  readonly line?: string;
  /** What these people in particular say, in turns (`scriptedBeat`), instead of the street's small talk. */
  readonly lines?: readonly string[];
}

/** What the far tier is: people per pavement ring, and nobody in particular. */
export interface CrowdFlow {
  readonly wayId: string;
  readonly people: number;
}

export interface CrowdCounts {
  readonly near: number;
  readonly middle: number;
  readonly far: number;
  readonly indoors: number;
}

export interface CrowdSnapshot {
  readonly people: readonly CrowdPerson[];
  readonly flows: readonly CrowdFlow[];
  readonly counts: CrowdCounts;
  readonly weather: WeatherDef;
}

/** A near-tier person: the routine, plus somebody thinking about it. */
interface Mind {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
  readonly activity: CrowdActivity;
  /** Absolute sim minute the current pause ends. */
  readonly untilMinute: number;
  readonly stationId: string | null;
  readonly partnerId: string | null;
  /** Everybody in this mind's conversation, itself included, sorted; empty when not talking. */
  readonly group: readonly string[];
  /** The spot the conversation stands round. */
  readonly talkAt: { readonly x: number; readonly z: number } | null;
  readonly needs: Needs;
  readonly relationships: readonly Relationship[];
  readonly nextDecisionMinute: number;
}

/** Somebody who has just been demoted, easing back onto their own routine. */
interface Rejoin {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly secondsLeft: number;
}

export interface CrowdState {
  readonly seed: string;
  readonly ground: CrowdGround;
  readonly citizens: readonly Citizen[];
  readonly plans: readonly DayPlan[];
  readonly weather: WeatherDef;
  readonly weatherDay: number;
  readonly tiers: Readonly<Record<string, CrowdTier>>;
  readonly minds: readonly Mind[];
  /** Citizen ids waiting at a station, front of the queue first. */
  readonly queues: Readonly<Record<string, readonly string[]>>;
  readonly rejoining: readonly Rejoin[];
  /**
   * How far each person is drawn from where their routine puts them, so
   * nobody stands inside anybody else (`spacing.ts`). Eased step by step,
   * never jumped: a gap opens at walking pace.
   */
  readonly spread: Readonly<Record<string, SpreadOffset>>;
  /**
   * Who is standing at which post outside which station (`posts.ts`), so
   * nobody already there is moved along by somebody arriving.
   */
  readonly posts: Readonly<Record<string, CrowdPost>>;
  readonly rng: RngState;
  /** The named people who live here (`residents.ts`), and how they stand with the player. */
  readonly residents: ResidentCast;
  readonly reactions: ReactionState;
}

export interface CrowdStepInput {
  readonly clock: SimClock;
  readonly previousClock: SimClock;
  /** Where the player is standing, in district metres. */
  readonly viewer: { readonly x: number; readonly z: number };
  readonly dtSeconds: number;
  /**
   * Forces the sky, instead of the one the day rolled. The harness uses it
   * to photograph the same street in three weathers; the game does not.
   */
  readonly weather?: WeatherId;
  /**
   * The vehicles on the road this frame (`vehicles.ts`). Left out, the
   * crowd is drawn as if the road were empty, which is what every place
   * without traffic wants.
   */
  readonly vehicles?: readonly CrowdVehicle[];
  /**
   * The roommates playing a scene here, if any (`vehicles.ts`): the crowd
   * keeps walking and steps round them, instead of being hidden.
   */
  readonly cast?: readonly CrowdCastSpot[];
  /** The player on foot, for the residents to take notice of. Left out, nobody does. */
  readonly player?: PlayerOnFoot | null;
}

export function createCrowd(
  seed: string,
  ground: CrowdGround,
  clock: SimClock,
  population: number = CROWD.population,
  memory: ResidentMemory = {},
  /** The raccoon the player is: nobody meets themselves out on the street. */
  playerIs: string | null = null,
): CrowdState {
  const residents = createResidentCast(
    ground,
    RESIDENTS.filter((resident) => resident.id !== playerIs),
  );
  /* The residents are some of the population, not more of it. */
  const citizens = makeCitizens(seed, ground, population - residents.walkers.length);
  const mayWalk = cornerKeeper(residents);
  return {
    seed,
    ground,
    citizens,
    plans: citizens.map((citizen) => buildDayPlan(citizen, ground, mayWalk)),
    weather: weatherOnDay(seed, clock.day),
    weatherDay: clock.day,
    tiers: {},
    minds: [],
    queues: {},
    rejoining: [],
    spread: {},
    posts: {},
    rng: createRng(seedFromString(`${seed}:crowd`)),
    residents,
    reactions: createReactions(memory),
  };
}

/**
 * Which tier a distance belongs to, given the tier it was in.
 *
 * The same shape as the district's own `tierFor`: a boundary is only crossed
 * outwards once you are a good way past it, so a player standing on the line
 * does not promote and demote the same person sixty times a second.
 */
export function tierAt(distance: number, previous: CrowdTier | undefined): CrowdTier {
  const { nearMetres, middleMetres, hysteresisMetres } = CROWD.tiers;
  const near = previous === 'near' ? nearMetres + hysteresisMetres : nearMetres;
  const middle =
    previous === 'near' || previous === 'middle' ? middleMetres + hysteresisMetres : middleMetres;
  if (distance <= near) return 'near';
  if (distance <= middle) return 'middle';
  return 'far';
}

function stationById(ground: CrowdGround, id: string | null): CrowdStation | undefined {
  return id === null ? undefined : ground.stations.find((station) => station.id === id);
}

/** Where the nth person in a queue stands: behind the one in front. */
export function queueSpot(station: CrowdStation, place: number): { x: number; z: number } {
  const back = place * CROWD.queue.spacingMetres;
  return {
    x: station.x - Math.sin(station.facing) * back,
    z: station.z - Math.cos(station.facing) * back,
  };
}

function driftFor(personality: Citizen['personality']): Partial<Record<keyof Needs, number>> {
  const drift = getPersonality(personality).drift;
  return { energy: drift.energy, hygiene: drift.hygiene, sanity: drift.fun, social: drift.social };
}

/**
 * A step towards somewhere, at a pace, never past it.
 *
 * Everything a near-tier person does moves them this way — walking their
 * routine, joining the back of a queue, crossing to a bench — because
 * anything that sets a position directly is a person who teleports, and the
 * player is standing close enough to see it.
 */
function moveToward(
  from: { readonly x: number; readonly z: number },
  to: { readonly x: number; readonly z: number },
  metresPerSecond: number,
  dtSeconds: number,
): { x: number; z: number; speed: number } {
  const distance = Math.hypot(to.x - from.x, to.z - from.z);
  if (distance < 0.001 || dtSeconds <= 0) return { x: to.x, z: to.z, speed: 0 };
  const step = Math.min(distance, metresPerSecond * dtSeconds);
  return {
    x: from.x + ((to.x - from.x) / distance) * step,
    z: from.z + ((to.z - from.z) / distance) * step,
    speed: step / dtSeconds,
  };
}

function faceTowards(x: number, z: number, toX: number, toZ: number, fallback: number): number {
  const dx = toX - x;
  const dz = toZ - z;
  return Math.hypot(dx, dz) < 0.05 ? fallback : Math.atan2(dx, dz);
}

interface NearContext {
  readonly citizen: Citizen;
  readonly pose: RoutinePose;
  readonly minute: number;
  /** The same minute, read round the clock: what the counters go by. */
  readonly minuteOfDay: number;
  readonly weather: WeatherDef;
}

/**
 * Stations of a kind this person could reach without leaving their errand.
 *
 * A shut counter is not one of them. `minuteOfDay` is passed rather than
 * read, because nothing in this package is allowed to ask what time it is.
 */
function stationNear(
  ground: CrowdGround,
  kind: CrowdStation['kind'],
  x: number,
  z: number,
  within: number,
  minuteOfDay: number,
  skip?: ReadonlySet<string | null>,
): CrowdStation | undefined {
  let best: CrowdStation | undefined;
  let bestDistance = within;
  for (const station of ground.stations) {
    if (station.kind !== kind) continue;
    if (skip !== undefined && skip.has(station.id)) continue;
    if (!stationOpenAt(station, minuteOfDay)) continue;
    const distance = Math.hypot(station.x - x, station.z - z);
    if (distance <= bestDistance) {
      bestDistance = distance;
      best = station;
    }
  }
  return best;
}

interface Choice {
  readonly id: 'carry-on' | 'queue' | 'sit' | 'talk';
  readonly weight: number;
  readonly station: CrowdStation | null;
  readonly partnerId: string | null;
  /** A third passer-by drawn into the conversation, or null for a pair. */
  readonly thirdId?: string | null;
}

/**
 * What a near-tier person does next.
 *
 * The same shape as the flat's own decision: pressure from a need, weighted
 * by what is actually reachable, picked with the seeded generator rather
 * than taken as a maximum — three people at one stall is a market, three
 * people who all queue the instant they are hungry is a machine. The need
 * curve is `decide.ts`'s own, so a hungry stranger and a hungry roommate
 * feel the same thing.
 */
function chooseFor(
  state: CrowdState,
  mind: Mind,
  neighbours: readonly Mind[],
  rng: RngState,
  minuteOfDay: number,
  seated: ReadonlySet<string>,
  roomOf: (x: number, z: number) => boolean,
): { choice: Choice; rng: RngState } {
  const { ground } = state;
  const stall = stationNear(ground, 'market', mind.x, mind.z, CROWD.queue.joinMetres, minuteOfDay);
  /*
   * A seat seats one. Two minds could pick the same bench, and a bench is
   * the one place a person is pinned exactly where they were put — nothing
   * spaces a sitting figure out — so the pair sat inside each other. Thirty
   * four overlapping pairs over a minute of the district were this, and
   * nothing else was.
   */
  const taken = new Set<string | null>([
    ...seated,
    ...neighbours
      .filter((other) => other.id !== mind.id && other.activity === 'sitting')
      .map((other) => other.stationId),
  ]);
  const bench = stationNear(ground, 'green', mind.x, mind.z, CROWD.rest.metres, minuteOfDay, taken);
  const queueLength = stall === undefined ? 0 : (state.queues[stall.id] ?? []).length;

  const free = (other: Mind): boolean =>
    other.id !== mind.id &&
    other.activity === 'walking' &&
    Math.hypot(other.x - mind.x, other.z - mind.z) <= CROWD.talk.metres;
  /*
   * Two may stop to talk where nobody else has. A second pair stopping beside
   * the first made a knot of four on a corner that neither had chosen.
   */
  const room = !neighbours.some(
    (other) =>
      other.id !== mind.id &&
      other.activity === 'talking' &&
      Math.hypot(other.x - mind.x, other.z - mind.z) < CROWD.talk.roomMetres,
  );
  const partner = room ? neighbours.find(free) : undefined;
  const third =
    partner === undefined || CONVERSATION.groupMax < 3
      ? undefined
      : neighbours.find((other) => other.id !== partner.id && free(other));
  const warmth =
    partner === undefined ? 0 : relationshipWith(mind.relationships, partner.id).warmth;

  const options: Choice[] = [{ id: 'carry-on', weight: 0.5, station: null, partnerId: null }];
  if (stall !== undefined && queueLength < CROWD.queue.maxLength) {
    options.push({
      id: 'queue',
      weight: needPressure(mind.needs.hunger) * 1.6,
      station: stall,
      partnerId: null,
    });
  }
  if (bench !== undefined) {
    options.push({
      id: 'sit',
      weight: needPressure(mind.needs.energy) * 1.2,
      station: bench,
      partnerId: null,
    });
  }
  if (partner !== undefined) {
    options.push({
      id: 'talk',
      weight: needPressure(mind.needs.social) * (1 + warmth / 150) * CONVERSATION.pull,
      station: null,
      partnerId: partner.id,
    });
  }

  /* Round a resident nobody else stands about: it is their corner, not a crowd's. */
  if (roomOf(mind.x, mind.z)) options.length = 1;
  const picked = pickWeighted(rng, options, (option) => Math.max(0, option.weight));
  const choice = picked.value ?? { id: 'carry-on', weight: 1, station: null, partnerId: null };
  if (choice.id !== 'talk' || third === undefined) return { choice, rng: picked.state };
  /* A third passer-by is drawn in, some of the time: a pair becomes a group. */
  const joins = nextRandom(picked.state);
  return {
    choice: { ...choice, thirdId: joins.value < CONVERSATION.thirdChance ? third.id : null },
    rng: joins.state,
  };
}

/** Takes one id out of every queue. Used when somebody is served or leaves. */
function leaveQueues(
  queues: Readonly<Record<string, readonly string[]>>,
  id: string,
): Record<string, readonly string[]> {
  const out: Record<string, readonly string[]> = {};
  for (const [stationId, waiting] of Object.entries(queues)) {
    out[stationId] = waiting.filter((waitingId) => waitingId !== id);
  }
  return out;
}

interface StepWork {
  queues: Record<string, readonly string[]>;
  rng: RngState;
  /** Benches a resident is on, by station id: nobody else sits there, and whoever was gets up. */
  readonly seated: ReadonlySet<string>;
  /** Whether a spot is close enough to a resident that others leave it to them. */
  readonly roomOf: (x: number, z: number) => boolean;
}

function advanceMind(
  state: CrowdState,
  work: StepWork,
  mind: Mind,
  context: NearContext,
  neighbours: readonly Mind[],
  dtSeconds: number,
  dtHours: number,
): Mind {
  const { pose, citizen, minute } = context;
  let next: Mind = {
    ...mind,
    needs: stepNeeds(mind.needs, dtHours, { gainPerHour: driftFor(citizen.personality) }),
  };

  // Somebody who stopped to talk to you: you stop too, and stand with them.
  if (next.activity === 'walking') {
    const caller = neighbours.find(
      (other) =>
        other.activity === 'talking' && other.id !== next.id && other.group.includes(next.id),
    );
    if (caller !== undefined) {
      next = {
        ...next,
        activity: 'talking',
        partnerId: caller.id,
        group: caller.group,
        talkAt: caller.talkAt,
        stationId: null,
        untilMinute: caller.untilMinute,
        relationships: adjustRelationship(next.relationships, caller.id, {
          warmth: CROWD.talk.warmth,
        }),
      };
    }
  }

  // Waiting, sitting and talking are all the same thing to the clock: stay
  // where you are until the minute you said you would.
  if (next.activity !== 'walking') {
    /* A conversation with nobody left in it is over: walk on. */
    const company =
      next.activity !== 'talking' ||
      neighbours.some((other) => other.id !== next.id && next.group.includes(other.id));
    const ousted =
      next.activity === 'sitting' && next.stationId !== null && work.seated.has(next.stationId);
    if (minute < next.untilMinute && company && !ousted) {
      const station = stationById(state.ground, next.stationId);
      const spot =
        next.activity === 'talking' && next.talkAt !== null
          ? conversationSpot(next.group, next.id, next.talkAt)
          : null;
      const place =
        next.activity === 'queuing' && station !== undefined
          ? queueSpot(station, Math.max(0, (work.queues[station.id] ?? []).indexOf(next.id)))
          : next.activity === 'sitting' && station !== undefined
            ? { x: station.x, z: station.z }
            : spot !== null
              ? spot
              : { x: next.x, z: next.z };
      // The queue shuffles forward; nobody jumps to their place in it.
      const walked = moveToward(next, place, CROWD.pace.stroll * 1.2, dtSeconds);
      const facing =
        spot !== null && walked.speed <= 0.05
          ? spot.facing
          : walked.speed > 0.05
            ? faceTowards(next.x, next.z, place.x, place.z, next.facing)
            : (station?.facing ?? next.facing);
      return { ...next, x: walked.x, z: walked.z, facing, speed: walked.speed };
    }

    // Done. Whatever they were waiting for, they got some of it.
    const filled: Partial<Record<keyof Needs, number>> =
      next.activity === 'queuing'
        ? { hunger: 26 }
        : next.activity === 'sitting'
          ? { energy: 18 }
          : { social: 22 };
    work.queues = leaveQueues(work.queues, next.id);
    next = {
      ...next,
      activity: 'walking',
      stationId: null,
      partnerId: null,
      group: [],
      talkAt: null,
      untilMinute: minute,
      nextDecisionMinute: minute + CROWD.decideEveryMinutes,
      needs: stepNeeds(next.needs, 1, { gainPerHour: filled, rateScale: freeze() }),
    };
  }

  // Walking means walking back onto your own routine, which is the line the
  // middle tier would have drawn. A little faster than the routine itself,
  // so somebody who stopped for a chat catches up rather than lagging all day.
  const pace = paceOf(citizen, pose, context.weather.pace);
  const moved = moveToward(next, pose, Math.max(pace, CROWD.pace.stroll) * 1.35, dtSeconds);
  next = {
    ...next,
    x: moved.x,
    z: moved.z,
    speed: pose.activity === 'walking' ? Math.max(moved.speed, pace * 0.4) : moved.speed,
    facing:
      moved.speed > 0.05 ? faceTowards(next.x, next.z, pose.x, pose.z, next.facing) : pose.facing,
  };

  if (minute < next.nextDecisionMinute) return next;

  const chosen = chooseFor(
    state,
    next,
    neighbours,
    work.rng,
    context.minuteOfDay,
    work.seated,
    work.roomOf,
  );
  work.rng = chosen.rng;
  const choice = chosen.choice;
  const decided: Mind = { ...next, nextDecisionMinute: minute + CROWD.decideEveryMinutes };

  if (choice.id === 'queue' && choice.station !== null) {
    const waiting = work.queues[choice.station.id] ?? [];
    const place = waiting.length;
    work.queues = { ...work.queues, [choice.station.id]: [...waiting, decided.id] };
    return {
      ...decided,
      activity: 'queuing',
      stationId: choice.station.id,
      // Everybody ahead of you is served before you are.
      untilMinute: minute + CROWD.queue.serveMinutes * (place + 1),
    };
  }
  if (choice.id === 'sit' && choice.station !== null) {
    return {
      ...decided,
      activity: 'sitting',
      stationId: choice.station.id,
      untilMinute: minute + CROWD.rest.minutes,
    };
  }
  if (choice.id === 'talk' && choice.partnerId !== null) {
    const members = [decided.id, choice.partnerId, ...(choice.thirdId ? [choice.thirdId] : [])];
    const around = neighbours.filter((other) => members.includes(other.id));
    const xs = [decided.x, ...around.map((other) => other.x)];
    const zs = [decided.z, ...around.map((other) => other.z)];
    return {
      ...decided,
      activity: 'talking',
      partnerId: choice.partnerId,
      group: conversationId(members).split('+'),
      /* They gather round the middle of where they all were. */
      talkAt: {
        x: xs.reduce((sum, x) => sum + x, 0) / xs.length,
        z: zs.reduce((sum, z) => sum + z, 0) / zs.length,
      },
      untilMinute: minute + CROWD.talk.minutes,
      relationships: adjustRelationship(decided.relationships, choice.partnerId, {
        warmth: CROWD.talk.warmth,
      }),
    };
  }
  return decided;
}

/** Fills a need without letting the hour's decay run twice. */
function freeze(): Partial<Record<keyof Needs, number>> {
  return { hunger: 0, energy: 0, hygiene: 0, social: 0, sanity: 0 };
}

function newMind(citizen: Citizen, pose: RoutinePose, minute: number): Mind {
  /*
   * A promoted person keeps everything that was already true of them: their
   * id, their coat, and the spot on the pavement the routine had them on.
   * Only the mind is new, and it starts on needs that match the hour rather
   * than on a full set of bars, so somebody promoted at eight in the evening
   * is plausibly hungry.
   */
  const hunger = NEEDS.start.hunger - ((citizen.index * 7) % 40);
  return {
    id: citizen.id,
    x: pose.x,
    z: pose.z,
    facing: pose.facing,
    speed: 0,
    activity: 'walking',
    untilMinute: minute,
    stationId: null,
    partnerId: null,
    group: [],
    talkAt: null,
    needs: createNeeds({
      hunger,
      energy: NEEDS.start.energy - ((citizen.index * 11) % 35),
      social: NEEDS.start.social - ((citizen.index * 13) % 30),
    }),
    relationships: [],
    nextDecisionMinute: minute + (citizen.index % AI.staggerMinutes),
  };
}

/**
 * Who a near-tier person can see: everybody already advanced this tick, then
 * everybody still holding last tick's position. One list, no duplicates, in a
 * fixed order, because a chat that depends on iteration order is a chat that
 * happens on one machine and not the other.
 */
function neighboursFor(
  advanced: readonly Mind[],
  previous: readonly Mind[],
  nearIds: ReadonlySet<string>,
): readonly Mind[] {
  const seen = new Set(advanced.map((mind) => mind.id));
  return [...advanced, ...previous.filter((mind) => nearIds.has(mind.id) && !seen.has(mind.id))];
}

interface Candidate {
  readonly citizen: Citizen;
  readonly pose: RoutinePose;
  readonly distance: number;
  /** The stop this span is heading for: what decides whether they are at work. */
  readonly stop: StopKind;
  /** Arrived and staying, rather than on the way: who needs a post. */
  readonly staying: boolean;
  tier: CrowdTier;
}

/**
 * One tick of the whole district's population.
 *
 * Deterministic: the only inputs are the state, the clock and the step, and
 * citizens are always visited in index order, so two machines stepping the
 * same seed with the same steps hold the same crowd.
 */
/**
 * Anybody the spacing left inside a vehicle or in a roommate playing a
 * scene, stepped out, with the step folded into their stored offset so it
 * eases back once the way is clear. Seated people and keepers are never in
 * the road, and stay put.
 */
function stepAsideFor(
  spaced: { people: CrowdPerson[]; spread: Record<string, SpreadOffset> },
  planned: readonly CrowdPerson[],
  vehicles: readonly CrowdVehicle[] | undefined,
  cast: readonly CrowdCastSpot[] | undefined,
): { people: CrowdPerson[]; spread: Record<string, SpreadOffset> } {
  const noVehicles = vehicles === undefined || vehicles.length === 0;
  const noCast = cast === undefined || cast.length === 0;
  if (noVehicles && noCast) return spaced;
  const people = spaced.people.map((person, i) => {
    if (person.activity === 'sitting' || person.index === KEEPER_INDEX) return person;
    const round = noCast ? person : clearOfCast(cast, person.x, person.z);
    const clear = noVehicles ? round : clearOfVehicles(vehicles, round.x, round.z);
    if (clear.x === person.x && clear.z === person.z) return person;
    const plan = planned[i];
    if (plan !== undefined) spaced.spread[person.id] = { x: clear.x - plan.x, z: clear.z - plan.z };
    return { ...person, x: clear.x, z: clear.z };
  });
  return { people, spread: spaced.spread };
}

/** What the sweepers have swept up: walked round, like somebody standing there, by everybody but the player. */
export function pilesOf(people: readonly CrowdPerson[]): readonly CrowdCastSpot[] {
  return people.flatMap(({ resident }) => (resident?.pile ? [resident.pile] : []));
}

/** Residents further from the player than this are drawn, and take no notice. */
const REACT_WITHIN_M = 14;

/** The residents out of doors within the crowd's reach, with what they make of the player. */
function stepResidents(
  state: CrowdState,
  input: CrowdStepInput,
  minute: number,
): { people: readonly CrowdPerson[]; reactions: ReactionState } {
  const { viewer } = input;
  const reach = CROWD.tiers.middleMetres;
  const out = residentsOut(state.residents, input.clock).filter(
    (person) => Math.hypot(person.x - viewer.x, person.z - viewer.z) <= reach,
  );
  const close = out.flatMap((person) => {
    const def = person.resident === undefined ? undefined : residentById(person.resident.id);
    if (def === undefined || person.resident === undefined) return [];
    if (Math.hypot(person.x - viewer.x, person.z - viewer.z) > REACT_WITHIN_M) return [];
    return [
      {
        def,
        x: person.x,
        z: person.z,
        facing: person.facing,
        doing: person.resident.doing,
        seated: person.seatY !== null,
      },
    ];
  });
  const stepped = stepReactions(state.reactions, {
    dt: input.dtSeconds,
    minute,
    player: input.player ?? null,
    people: close,
  });
  return {
    people: out.map((person) =>
      withReaction(person, stepped.reactions.get(person.resident?.id ?? '')),
    ),
    reactions: stepped.state,
  };
}

export function stepCrowd(
  state: CrowdState,
  input: CrowdStepInput,
): { state: CrowdState; snapshot: CrowdSnapshot } {
  const minute = absoluteMinute(input.clock);
  const dtHours = Math.max(0, hoursBetween(input.previousClock, input.clock));
  const weather =
    input.weather !== undefined
      ? getWeather(input.weather)
      : input.clock.day === state.weatherDay
        ? state.weather
        : weatherOnDay(state.seed, input.clock.day);

  const flows = new Map<string, number>();
  const candidates: Candidate[] = [];
  let far = 0;
  let indoors = 0;

  state.citizens.forEach((citizen, index) => {
    const plan = state.plans[index];
    if (plan === undefined) return;
    const found = spanAt(plan, input.clock.minuteOfDay);
    if (found === null) {
      indoors += 1;
      return;
    }
    if (!isOutdoors(citizen, found.span, found.walking, input.clock, weather.density)) {
      indoors += 1;
      return;
    }

    const previous = state.tiers[citizen.id];
    const slack = previous === 'far' || previous === undefined ? 0 : CROWD.tiers.hysteresisMetres;
    const coarse =
      Math.hypot(found.span.centre.x - input.viewer.x, found.span.centre.z - input.viewer.z) -
      found.span.radius;
    if (coarse > CROWD.tiers.middleMetres + slack) {
      // The far tier, and all it ever costs: a count on a pavement.
      const way = state.ground.ways[found.span.to.way];
      const wayId = way?.id ?? 'way';
      flows.set(wayId, (flows.get(wayId) ?? 0) + 1);
      far += 1;
      return;
    }

    const pose = poseInSpan(
      citizen,
      found.span,
      found.walking,
      input.clock.minuteOfDay,
      weather.pace,
    );
    const distance = Math.hypot(pose.x - input.viewer.x, pose.z - input.viewer.z);
    const tier = tierAt(distance, previous);
    if (tier === 'far') {
      const way = state.ground.ways[found.span.to.way];
      const wayId = way?.id ?? 'way';
      flows.set(wayId, (flows.get(wayId) ?? 0) + 1);
      far += 1;
      return;
    }
    candidates.push({
      citizen,
      pose,
      distance,
      stop: found.span.kind,
      staying: !found.walking,
      tier,
    });
  });

  // The near tier is a budget, not a radius: the nearest few get a mind and
  // everybody else walks their routine, however close the line says they are.
  const nearOrder = candidates
    .filter((candidate) => candidate.tier === 'near')
    .sort((a, b) =>
      a.distance === b.distance ? a.citizen.index - b.citizen.index : a.distance - b.distance,
    );
  nearOrder.slice(CROWD.tiers.nearBudget).forEach((candidate) => {
    candidate.tier = 'middle';
  });

  /*
   * Everybody who has arrived somewhere stands at a post, and a place that
   * is full is a place they have gone inside (`posts.ts`). Somebody paused
   * on the way — at a kerb, a window — joins a short line back along the
   * way they came, so a busy corner is a line, not a knot. A mind gets a
   * post as well, because a mind following its routine walks to the
   * routine's own pose — so it walks to its post, rather than being put
   * there.
   */
  const reacted = stepResidents(state, input, minute);
  const settled = reacted.people.filter((person) => person.resident?.doing !== 'walk');
  const roomOf = (x: number, z: number): boolean =>
    settled.some((one) => Math.hypot(one.x - x, one.z - z) < RESIDENT_ROOM.quietM);
  /* Whoever has come to a counter a resident is at does their business inside. */
  const gone = new Set<string>();
  const arrivals: Arrival[] = [];
  for (const candidate of candidates) {
    const { pose, citizen } = candidate;
    if (candidate.staying && roomOf(pose.x, pose.z)) {
      gone.add(citizen.id);
    } else if (candidate.staying) {
      arrivals.push(stationArrival(state.ground, citizen.id, pose.span.to, pose.span.kind));
    } else if (pose.reason !== null && candidate.tier === 'middle') {
      arrivals.push(
        waitArrival(state.ground, citizen.id, pose.x, pose.z, pose.heading, pose.reason),
      );
    }
  }
  const handed = assignPosts(arrivals, state.posts, settled);
  indoors += handed.inside.size + gone.size;
  /*
   * The shift onto, off or between posts is carried in the eased offset
   * rather than drawn as a jump: somebody who arrives at a door steps along
   * to their post at the easing's own walking pace. Only for somebody who
   * was drawn in the middle tier last step; anybody new to the street is
   * simply where they are, and a mind walks itself.
   */
  const spreadIn: Record<string, SpreadOffset> = { ...state.spread };
  const placed: Candidate[] = [];
  for (const candidate of candidates) {
    const id = candidate.citizen.id;
    if (handed.inside.has(id) || gone.has(id)) continue;
    const post = handed.posts[id];
    const held = state.posts[id];
    const pose = post === undefined ? candidate.pose : { ...candidate.pose, x: post.x, z: post.z };
    if (candidate.tier === 'middle' && state.tiers[id] === 'middle') {
      const fromX = held?.x ?? candidate.pose.x;
      const fromZ = held?.z ?? candidate.pose.z;
      const shiftX = fromX - pose.x;
      const shiftZ = fromZ - pose.z;
      if (Math.abs(shiftX) > 1e-6 || Math.abs(shiftZ) > 1e-6) {
        const was = spreadIn[id] ?? { x: 0, z: 0 };
        spreadIn[id] = { x: was.x + shiftX, z: was.z + shiftZ };
      }
    }
    placed.push(pose === candidate.pose ? candidate : { ...candidate, pose });
  }
  candidates.length = 0;
  candidates.push(...placed);

  const tiers: Record<string, CrowdTier> = {};
  for (const candidate of candidates) tiers[candidate.citizen.id] = candidate.tier;

  const work: StepWork = {
    queues: { ...state.queues },
    rng: state.rng,
    roomOf,
    seated: new Set(
      reacted.people.flatMap((person) =>
        person.seatY === null
          ? []
          : state.ground.stations
              .filter((s) => s.seatY !== undefined && s.x === person.x && s.z === person.z)
              .map((s) => s.id),
      ),
    ),
  };
  const nearIds = new Set(candidates.filter((c) => c.tier === 'near').map((c) => c.citizen.id));

  // Demotions first, so a mind that is going away releases its place in the
  // queue before anybody behind it is moved up.
  const rejoining: Rejoin[] = [];
  for (const mind of state.minds) {
    if (nearIds.has(mind.id)) continue;
    work.queues = leaveQueues(work.queues, mind.id);
    rejoining.push({
      id: mind.id,
      x: mind.x,
      z: mind.z,
      facing: mind.facing,
      secondsLeft: CROWD.rejoinSeconds,
    });
  }

  const kept = new Map(state.minds.filter((mind) => nearIds.has(mind.id)).map((m) => [m.id, m]));
  const minds: Mind[] = [];
  const nearCandidates = candidates
    .filter((candidate) => candidate.tier === 'near')
    .sort((a, b) => a.citizen.index - b.citizen.index);

  for (const candidate of nearCandidates) {
    const existing = kept.get(candidate.citizen.id);
    const mind = existing ?? newMind(candidate.citizen, candidate.pose, minute);
    const context: NearContext = {
      citizen: candidate.citizen,
      pose: candidate.pose,
      minute,
      minuteOfDay: input.clock.minuteOfDay,
      weather,
    };
    minds.push(
      advanceMind(
        state,
        work,
        mind,
        context,
        neighboursFor(minds, state.minds, nearIds),
        input.dtSeconds,
        dtHours,
      ),
    );
  }

  // Somebody who has just lost their mind eases back onto the routine's own
  // line rather than snapping to it, which is the only place a demotion
  // could otherwise be seen.
  const byId = new Map(candidates.map((candidate) => [candidate.citizen.id, candidate]));
  const stillRejoining: Rejoin[] = [];
  const blended = new Map<string, Rejoin>();
  for (const entry of [...state.rejoining, ...rejoining]) {
    const candidate = byId.get(entry.id);
    if (candidate === undefined || entry.secondsLeft <= 0) continue;
    const k = Math.min(1, input.dtSeconds / entry.secondsLeft);
    const next: Rejoin = {
      id: entry.id,
      x: entry.x + (candidate.pose.x - entry.x) * k,
      z: entry.z + (candidate.pose.z - entry.z) * k,
      facing: candidate.pose.facing,
      secondsLeft: entry.secondsLeft - input.dtSeconds,
    };
    if (next.secondsLeft > 0) stillRejoining.push(next);
    blended.set(next.id, next);
  }

  const people: CrowdPerson[] = [];
  const blocks = state.ground.blocks;
  for (const mind of minds) {
    const candidate = byId.get(mind.id);
    if (candidate === undefined) continue;
    /*
     * A mind walking its routine stops where the routine stops, and for the
     * routine's own reason. The mind's own state is left alone: a pause on
     * the way somewhere is not a decision it made, it is the walk it is
     * already walking, so it needs no `untilMinute` and nothing to leave.
     */
    const pausing =
      mind.activity === 'walking' &&
      candidate.pose.reason !== null &&
      mind.speed < CROWD.spacing.stillSpeedMps;
    /*
     * Nobody stands inside a stall. A mind walks to a station, a bench or
     * whoever it is talking to, and none of those know what is standing on
     * the pavement between them, so the last word on where a person is
     * drawn is this.
     */
    const clear = outOfBlocks(blocks, mind.x, mind.z);
    people.push({
      id: mind.id,
      index: candidate.citizen.index,
      tier: 'near',
      x: clear.x,
      z: clear.z,
      facing: pausing ? candidate.pose.facing : mind.facing,
      speed: mind.speed,
      activity: pausing ? 'standing' : mind.activity,
      look: candidate.citizen.look,
      /*
       * Somebody standing in a queue is a customer, whatever their day
       * says. A trader's work and a trader's shopping are the same
       * `market` stop in the routine, so without this the queue at a
       * stall came out half in aprons — and the one thing the garment
       * exists to do is tell the person serving from the person being
       * served. They put it back on when they walk away.
       */
      workwear:
        mind.activity === 'queuing' ? null : workwearFor(candidate.citizen.role, candidate.stop),
      seatY:
        mind.activity === 'sitting'
          ? (stationById(state.ground, mind.stationId)?.seatY ?? null)
          : null,
      reason: pausing ? candidate.pose.reason : null,
      ...(mind.activity === 'talking' && mind.group.length > 1
        ? { talk: { id: conversationId(mind.group), members: mind.group } }
        : {}),
    });
  }
  for (const candidate of candidates) {
    if (candidate.tier === 'near' && nearIds.has(candidate.citizen.id)) continue;
    const easing = blended.get(candidate.citizen.id);
    const clear = outOfBlocks(blocks, easing?.x ?? candidate.pose.x, easing?.z ?? candidate.pose.z);
    people.push({
      id: candidate.citizen.id,
      index: candidate.citizen.index,
      tier: 'middle',
      x: clear.x,
      z: clear.z,
      facing: easing?.facing ?? candidate.pose.facing,
      /*
       * The pose's own speed, not the person's nominal pace: the walk plan
       * says how fast this metre of this walk is being covered, and the
       * renderer runs the walk cycle off it. Handing over a nominal pace
       * while the position moved at another is what a skate is.
       */
      speed: candidate.pose.activity === 'walking' ? candidate.pose.speed : 0,
      activity: candidate.pose.activity === 'walking' ? 'walking' : 'standing',
      look: candidate.citizen.look,
      workwear: workwearFor(candidate.citizen.role, candidate.stop),
      /* The middle tier walks and stands; only a mind sits down. */
      seatY: null,
      reason: candidate.pose.reason,
    });
  }

  /*
   * The regulars: whoever keeps a counter, standing behind it while it is
   * open. They have no mind and no routine — a keeper is where their work
   * is, and their shift is the venue's hours, so when the counter shuts
   * they are simply not in the snapshot and the street has one fewer
   * person in it. They cost a matrix each and no draw call: the renderer
   * draws them out of the same instanced meshes as everybody else.
   */
  const raccoon = CROWD_KINDS[0];
  if (raccoon !== undefined) {
    for (const station of state.ground.stations) {
      const keeper = station.keeper;
      if (keeper === undefined) continue;
      if (!stationOpenAt(station, input.clock.minuteOfDay)) continue;
      people.push({
        id: `keeper-${keeper.id}`,
        index: KEEPER_INDEX,
        tier: 'near',
        x: keeper.x,
        z: keeper.z,
        facing: keeper.facing,
        speed: 0,
        activity: 'standing',
        look: {
          kind: raccoon,
          fur: keeper.fur,
          /*
           * Carried, not drawn: every keeper wears the raccoon head
           * today, and the hair mesh is scaled away on any head that is
           * not human. It is derived from the keeper's own name so that
           * the day a keeper is a person, they do not all have the same
           * hair.
           */
          hair: hairColour(seedFromString(keeper.id)),
          coat: keeper.outfit,
          height: 1,
          girth: 1,
        },
        /*
         * A keeper is at work by definition — they are standing behind
         * their own counter during their own opening hours — so they are
         * the one person on the street who is never out of their apron.
         */
        workwear: WORKWEAR[KEEPER_WORKWEAR],
        seatY: null,
        reason: null,
      });
    }
  }

  people.push(...reacted.people);

  const spaced = stepAsideFor(
    easeSpread(people, spaceOut(people, blocks), spreadIn, input.dtSeconds, blocks),
    people,
    input.vehicles,
    [...(input.cast ?? []), ...pilesOf(reacted.people)],
  );
  const snapshot: CrowdSnapshot = {
    people: spaced.people,
    flows: [...flows.entries()]
      .map(([wayId, count]) => ({ wayId, people: count }))
      .sort((a, b) => (a.wayId < b.wayId ? -1 : 1)),
    counts: {
      near: minds.length,
      middle: people.length - minds.length,
      far,
      indoors,
    },
    weather,
  };

  return {
    state: {
      ...state,
      weather,
      weatherDay: input.clock.day,
      tiers,
      minds,
      queues: work.queues,
      rejoining: stillRejoining,
      spread: spaced.spread,
      posts: handed.posts,
      rng: work.rng,
      reactions: reacted.reactions,
    },
    snapshot,
  };
}
