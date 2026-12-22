/**
 * The residents, on the street: their timetable (`residents/timetable.ts`)
 * walked on the crowd's own pavements, in the crowd's own list.
 *
 * They are drawn by the same renderer, spaced by the same rules and walk
 * the same planned walks as every citizen. What differs is where the plan
 * comes from: a named person's week rather than a role's hours, so they are
 * out when it says they are and never rolled for.
 *
 * Pure: the ground, the tables and the clock.
 */

import {
  CLOCK,
  CONVERSATION,
  CROWD_KINDS,
  PERSON_SCALE,
  RESIDENTS,
  RESIDENT_CHATS,
  RESIDENT_HOLDS,
  RESIDENT_ROOM,
  RESIDENT_SPOTS,
  type ResidentDef,
  type ResidentDoing,
  type ResidentGesture,
  type ResidentSpotDef,
} from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';
import {
  ridesBetween,
  walkMinutes,
  weekOf,
  whereIs,
  type WeekStop,
  type Whereabouts,
} from '../../residents/timetable.js';
import { pilePoint, type Reaction } from '../../residents/reactions.js';
import type { CitizenLook } from './citizens.js';
import { conversationId } from './conversation.js';
import type { CrowdPerson } from './crowd.js';
import { planWalk, walkAt, type WalkPlan } from './errands.js';
import {
  nearestPointOn,
  pathLength,
  poseAlong,
  routeBetween,
  type CrowdGround,
  type CrowdStation,
} from './ground.js';
import { createRng, nextRandom, seedFromString } from '../../core/rng.js';
import type { WalkKeeper } from './routine.js';
import type { Pastime } from './pastime.js';
import type { Point } from '../navigate.js';

export const RESIDENT_PREFIX = 'resident-';

/** What the renderer is told about a resident, over the person it already draws. */
export interface ResidentShown {
  readonly id: string;
  readonly doing: ResidentDoing | 'walk';
  readonly gesture: ResidentGesture | null;
  readonly gestureS: number;
  readonly gestureLasts: number;
  readonly lookAt: { readonly x: number; readonly z: number } | null;
  readonly say: string | null;
  readonly sayKey: string;
  /** What a sweeper has swept up: where it lies, and how much of it is left, 0 to 1. */
  readonly pile: { readonly x: number; readonly z: number; readonly whole: number } | null;
}

/** A station this far from the point the table names is a different thing. */
const NEAR_M = 6;
/** Two people talking stand this far round from the line of the frontage, so both faces show. */
const CHAT_TURN = 0.75;

/** The index residents are drawn under: past every citizen, short of the passers (`passers.ts`). */
const FIRST_INDEX = 10_000;

/** The approved raccoons at their own size and in their own colours: nothing about them is rolled. */
function lookOf(): CitizenLook {
  const kind = CROWD_KINDS[0];
  if (kind === undefined) throw new Error('The crowd has no kinds.');
  return {
    kind,
    fur: '#ffffff',
    hair: '#ffffff',
    coat: '#ffffff',
    height: PERSON_SCALE,
    girth: 1,
  };
}

/** Where a spot is on this ground, or null when the thing it hangs off is not there. */
export function residentStation(ground: CrowdGround, spot: ResidentSpotDef): CrowdStation | null {
  let base: Pick<CrowdStation, 'x' | 'z' | 'facing' | 'seatY'> | null = null;
  if (spot.on !== undefined) {
    /* A shop's own door, window or stall: that one, wherever it now stands. */
    base = ground.stations.find((station) => station.id === spot.on) ?? null;
  } else if (spot.by === null) {
    base = { x: spot.near.x, z: spot.near.z, facing: 0 };
  } else {
    let nearest = NEAR_M;
    for (const station of [...(ground.seats ?? []), ...ground.stations]) {
      if (station.kind !== spot.by) continue;
      const d = Math.hypot(station.x - spot.near.x, station.z - spot.near.z);
      if (d >= nearest) continue;
      nearest = d;
      base = station;
    }
  }
  if (base === null) return null;
  const f = base.facing;
  const along = spot.along ?? 0;
  const out = spot.out ?? 0;
  const x = base.x + Math.cos(f) * along - Math.sin(f) * out;
  const z = base.z - Math.sin(f) * along - Math.cos(f) * out;
  const turn = { in: 0, kept: 0, out: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[spot.face];
  return {
    id: `spot-${spot.id}`,
    kind: spot.by ?? 'errand',
    x,
    z,
    facing: f + turn,
    ...anchorOf(ground, x, z),
    ...(base.seatY === undefined || along !== 0 || out !== 0 ? {} : { seatY: base.seatY }),
  };
}

/** The pavement ring nearest a point, and the point on it. */
function anchorOf(ground: CrowdGround, x: number, z: number): { way: number; at: number } {
  let best = { way: 0, at: 0 };
  let nearest = Number.POSITIVE_INFINITY;
  ground.ways.forEach((way, index) => {
    const at = nearestPointOn(way, x, z);
    const point = way.points[at];
    if (point === undefined) return;
    const d = Math.hypot(point.x - x, point.z - z);
    if (d < nearest) {
      nearest = d;
      best = { way: index, at };
    }
  });
  return best;
}

/** A walk between two stops, laid on the pavement and paced. */
export interface ResidentWalk {
  readonly path: readonly Point[];
  readonly length: number;
  readonly minutes: number;
  readonly plan: WalkPlan;
}

interface Walker {
  readonly def: ResidentDef;
  readonly index: number;
  readonly look: CitizenLook;
  /** Walks already laid, by the stop they lead to. */
  readonly walks: Map<number, ResidentWalk>;
}

export interface ResidentCast {
  readonly ground: CrowdGround;
  readonly stations: ReadonlyMap<string, CrowdStation>;
  readonly walkers: readonly Walker[];
}

/**
 * The residents of this ground: everybody whose whole week it has a place
 * for. A street with none of their spots has none of them on it, and one
 * bench gone takes only the people who sat there.
 */
export function createResidentCast(
  ground: CrowdGround,
  residents: readonly ResidentDef[] = RESIDENTS,
): ResidentCast {
  const stations = new Map<string, CrowdStation>();
  for (const spot of RESIDENT_SPOTS) {
    const station = residentStation(ground, spot);
    if (station !== null) stations.set(spot.id, station);
  }
  const placed = residents.filter((def) => weekOf(def).every((stop) => stations.has(stop.spot.id)));
  const look = lookOf();
  return {
    ground,
    stations,
    walkers: placed.map((def, i) => ({ def, index: FIRST_INDEX + i, look, walks: new Map() })),
  };
}

/** Where this person stands at a stop: the spot itself, or their side of a conversation at it. */
export function residentPlace(cast: ResidentCast, def: ResidentDef, stop: WeekStop): CrowdStation {
  const station = cast.stations.get(stop.spot.id);
  if (station === undefined) throw new Error(`Nothing on this ground for ${stop.spot.id}.`);
  /* Two at a table are already facing each other. */
  if (stop.with === null || station.seatY !== undefined) return station;
  const side = def.id < stop.with ? 1 : -1;
  const angle = station.facing + Math.PI / 2 + CHAT_TURN;
  const r = CONVERSATION.ringM.pair * side;
  return {
    ...station,
    x: station.x + Math.sin(angle) * r,
    z: station.z + Math.cos(angle) * r,
    facing: angle + (side > 0 ? Math.PI : 0),
  };
}

/** The walk to a stop from the one before it, laid once. */
export function residentWalk(
  cast: ResidentCast,
  walker: Pick<Walker, 'def' | 'walks'>,
  from: WeekStop,
  to: WeekStop,
): ResidentWalk {
  const known = walker.walks.get(to.index);
  if (known !== undefined) return known;
  const path = routeBetween(
    cast.ground,
    residentPlace(cast, walker.def, from),
    residentPlace(cast, walker.def, to),
  );
  const length = pathLength(path);
  const minutes = Math.max(0.5, walkMinutes(from.spot, to.spot));
  const walk = {
    path,
    length,
    minutes,
    plan: planWalk(walker.def.id, to.index, path, length, minutes),
  };
  walker.walks.set(to.index, walk);
  return walk;
}

/** A resident's corner: where they are, and between which minutes of the day. */
interface Corner {
  readonly x: number;
  readonly z: number;
  readonly from: number;
  readonly to: number;
}

/** Everywhere a resident stays out of doors, on any day of the week. */
function cornersOf(cast: ResidentCast): readonly Corner[] {
  const day = CLOCK.minutesPerDay;
  const out = new Map<string, Corner>();
  for (const { def } of cast.walkers) {
    const week = weekOf(def);
    week.forEach((stop, i) => {
      const next = week[(i + 1) % week.length];
      if (next === undefined || stop.spot.indoors) return;
      const at = residentPlace(cast, def, stop);
      const from = stop.from % day;
      const stay = (next.from - next.leg - stop.from + day * 7) % (day * 7);
      const corner = { x: at.x, z: at.z, from, to: Math.min(from + stay, day) };
      out.set([at.x, at.z, corner.from, corner.to].join(), corner);
    });
  }
  return [...out.values()];
}

/**
 * Keeps the townsfolk's walks out of the residents' corners (`RESIDENT_ROOM`),
 * but for the few who stroll by, so three people doing their own thing are
 * seen doing it and not through a crowd.
 *
 * Asked of every walk of everybody's day while the street loads, so it is
 * arithmetic on the path's own stretches: which come near a corner, and when
 * at a steady pace. The pauses move that by minutes, hence `slackMinutes`.
 */
export function cornerKeeper(cast: ResidentCast): WalkKeeper {
  const corners = cornersOf(cast);
  const { cornerM, strollBy, slackMinutes } = RESIDENT_ROOM;
  const strolls = new Map<string, boolean>();
  return (citizen, path, length, leaveMinute, minutes) => {
    let stroller = strolls.get(citizen.id);
    if (stroller === undefined) {
      const roll = nextRandom(createRng(seedFromString(`${citizen.id}:strolls-by`)));
      stroller = roll.value < strollBy;
      strolls.set(citizen.id, stroller);
    }
    if (stroller || length <= 0) return true;
    let walked = 0;
    for (let i = 1; i < path.length; i += 1) {
      const a = path[i - 1];
      const b = path[i];
      if (a === undefined || b === undefined) continue;
      const stretch = Math.hypot(b.x - a.x, b.z - a.z);
      const at = leaveMinute + (walked / length) * minutes;
      const until = leaveMinute + ((walked + stretch) / length) * minutes;
      walked += stretch;
      for (const corner of corners) {
        if (Math.min(a.x, b.x) - cornerM > corner.x || Math.max(a.x, b.x) + cornerM < corner.x)
          continue;
        if (awayFrom(corner, a, b) >= cornerM) continue;
        if (overlaps(corner, at - slackMinutes, until + slackMinutes)) return false;
      }
    }
    return true;
  };
}

/** Metres from a point to the nearest of a straight stretch. */
function awayFrom(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const long = dx * dx + dz * dz;
  const k = long === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.z - a.z) * dz) / long));
  return Math.hypot(a.x + dx * k - p.x, a.z + dz * k - p.z);
}

/** Whether a stretch of time and a stay share any minute of the day, past midnight or not. */
function overlaps(corner: Corner, from: number, until: number): boolean {
  const day = CLOCK.minutesPerDay;
  return (
    (from < corner.to && until > corner.from) ||
    (from - day < corner.to && until - day > corner.from)
  );
}

const CARRY: Readonly<Partial<Record<ResidentDoing, Pastime>>> = {
  sweep: 'sweeping',
  'read-phone': 'phone',
  film: 'phone',
  deliver: 'parcel',
};

/** One resident as the crowd draws them, or null while they are behind a door or away. */
function personFor(
  cast: ResidentCast,
  walker: Walker,
  now: Whereabouts,
  partners: ReadonlySet<string>,
): CrowdPerson | null {
  const { def } = walker;
  const base = {
    id: `${RESIDENT_PREFIX}${def.id}`,
    index: walker.index,
    tier: 'middle' as const,
    look: walker.look,
    workwear: null,
  };
  const shown = (
    doing: ResidentDoing | 'walk',
    pile: ResidentShown['pile'] = null,
  ): ResidentShown => ({
    id: def.id,
    doing,
    gesture: null,
    gestureS: 0,
    gestureLasts: 0,
    lookAt: null,
    say: null,
    sayKey: '',
    pile,
  });
  if (now.kind === 'on-the-way') {
    const { from, to } = now;
    if (from.spot.away === true && to.spot.away === true) return null;
    const walk = residentWalk(cast, walker, from, to);
    /* The ride is before the walk coming back, and after it going out. */
    const ride = ridesBetween(from.spot, to.spot) ? to.leg - walk.minutes : 0;
    const into = from.spot.away === true ? now.into - ride : now.into;
    if (into < 0 || (to.spot.away === true && into > walk.minutes)) return null;
    const at = walkAt(walk.plan, into);
    const pose = poseAlong(walk.path, at.metres);
    const still = at.speedMetresPerSecond === 0;
    const carry = to.doing === 'deliver' ? { carry: 'parcel' as const } : {};
    return {
      ...base,
      x: pose.x,
      z: pose.z,
      facing: at.backwards ? pose.facing + Math.PI : pose.facing,
      speed: at.speedMetresPerSecond,
      activity: still ? 'standing' : 'walking',
      seatY: null,
      reason: at.reason,
      ...carry,
      resident: shown('walk'),
    };
  }
  const { stop } = now;
  if (stop.spot.indoors) return null;
  const station = residentPlace(cast, def, stop);
  const seated = station.seatY !== undefined;
  const ids = stop.with === null ? [] : [def.id, stop.with].sort();
  const talking = stop.with !== null && partners.has(stop.with);
  const members = ids.map((id) => `${RESIDENT_PREFIX}${id}`);
  const lines = RESIDENT_CHATS[ids.join('+')];
  const carry = RESIDENT_HOLDS[def.id]?.[stop.doing] ?? CARRY[stop.doing];
  return {
    ...base,
    x: station.x,
    z: station.z,
    facing: station.facing,
    speed: 0,
    activity: seated ? 'sitting' : talking ? 'talking' : 'standing',
    seatY: station.seatY ?? null,
    reason: null,
    ...(carry === undefined ? {} : { carry }),
    ...(talking
      ? {
          talk: { id: conversationId(members), members, ...(lines === undefined ? {} : { lines }) },
        }
      : {}),
    resident: shown(
      stop.doing,
      stop.doing === 'sweep' ? { ...pilePoint(station), whole: 1 } : null,
    ),
  };
}

/** Every resident out of doors now. */
export function residentsOut(cast: ResidentCast, clock: SimClock): readonly CrowdPerson[] {
  const where = cast.walkers.map((walker) => whereIs(walker.def, clock));
  const chatting = new Set<string>();
  cast.walkers.forEach((walker, i) => {
    const now = where[i];
    if (now?.kind === 'at' && now.stop.with !== null) chatting.add(walker.def.id);
  });
  return cast.walkers.flatMap((walker, i) => {
    const now = where[i];
    const person = now === undefined ? null : personFor(cast, walker, now, chatting);
    return person === null ? [] : [person];
  });
}

/** Looked at over the shoulder: the feet stay where they are. */
const HEAD_ONLY: ReadonlySet<ResidentGesture | null> = new Set([
  null,
  'notice',
  'witness',
  'stare',
  'sigh',
]);

/** A resident with what they are doing about the player laid over them. */
export function withReaction(person: CrowdPerson, reaction: Reaction | undefined): CrowdPerson {
  const { resident } = person;
  if (resident === undefined || reaction === undefined) return person;
  const { gesture, lookAt } = reaction;
  /* A hello and a telling-off are given facing you; a glance is only the head. */
  const turns = lookAt !== null && !HEAD_ONLY.has(gesture) && person.seatY === null;
  const { talk, ...rest } = person;
  return {
    ...rest,
    x: person.x + reaction.aside.x,
    z: person.z + reaction.aside.z,
    facing:
      turns && gesture !== null
        ? Math.atan2(lookAt.x - person.x, lookAt.z - person.z)
        : person.facing,
    ...(talk === undefined || (gesture !== null && gesture !== 'notice') ? {} : { talk }),
    resident: {
      ...resident,
      gesture,
      gestureS: reaction.gestureS,
      gestureLasts: reaction.gestureLasts,
      lookAt,
      say: reaction.say,
      sayKey: reaction.sayKey,
      pile: resident.pile === null ? null : { ...resident.pile, whole: reaction.pile },
    },
  };
}
