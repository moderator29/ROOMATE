/**
 * The crowd's routine: what a person is doing at this hour, and where that
 * puts them.
 *
 * A citizen's day is a ring of spans — walk to somewhere, stay there, walk
 * on. Every span is bounded by two stations and a sim minute, so a position
 * is a pure function of the citizen and the clock: no stepping, no stored
 * state, no accumulated error. That is what makes the far tier free. A
 * person a hundred metres away costs nothing at all until something asks
 * where they are, and the answer is the same answer on every device.
 *
 * The flat's roommates get their hours from `schedule.ts`; the city gets its
 * hours from here, and both read the same wrapping-window rule so that
 * "ten at night until six" means one thing in ROOMATE.
 */

import {
  CLOCK,
  CROWD,
  CROWD_DENSITY_BY_HOUR,
  CROWD_MOTION,
  type PauseReason,
  type StopKind,
} from '@roomate/content';
import { clockHour, type SimClock } from '../../clock/clock.js';
import { createRng, nextRandom, seedFromString } from '../../core/rng.js';
import type { Citizen } from './citizens.js';
import {
  pathLength,
  poseAlong,
  routeBetween,
  type CrowdGround,
  type CrowdStation,
  type PathPose,
  type RouteVariation,
} from './ground.js';
import { emptyWalkPlan, planWalk, walkAt, type WalkPlan } from './errands.js';
import { coversWrapping } from '../schedule.js';
import type { Point } from '../navigate.js';

/** Metres walked in one sim minute, at a pace given in metres a second. */
export function metresPerSimMinute(paceMetresPerSecond: number): number {
  return (paceMetresPerSecond * CLOCK.secondsPerSimHour) / 60;
}

/** Stops indoors do not put anybody on the pavement. */
export function isOutdoorStop(kind: StopKind): boolean {
  return kind !== 'home' && kind !== 'work';
}

/** One leg of a routine: the walk to a stop, and the stay once there. */
export interface RoutineSpan {
  readonly index: number;
  readonly to: CrowdStation;
  readonly kind: StopKind;
  /** Minute of day the walk begins. */
  readonly leaveMinute: number;
  /** Minute of day the walk ends and the stay begins. */
  readonly arriveMinute: number;
  /** Minute of day the next walk begins. */
  readonly untilMinute: number;
  readonly path: readonly Point[];
  readonly length: number;
  /**
   * The pace this leg demands, in metres a second: its length over its own
   * window.
   *
   * Kept because some legs demand a pace nobody walks at. A role's stops
   * are nudged by up to an hour of this person's own lateness and then
   * re-sorted, so two of them can land a few minutes apart with a route
   * across the district between them — and a third of the district's legs
   * came out over 1.65 metres a second, the worst of them at 13.7. Nobody
   * walks those legs: `isOutdoors` keeps them off the street rather than
   * sliding somebody down a pavement at a sprint under a walk cycle.
   */
  readonly pace: number;
  /**
   * A circle that holds the whole span. The tier test uses it to answer
   * "could this person possibly be near?" without walking the path, which
   * is what keeps the far tier free.
   */
  readonly centre: Point;
  readonly radius: number;
  /**
   * How this walk is actually walked: the pace it changes at, where they
   * stop and why (`errands.ts`). Built once with the day rather than at the
   * tick, which is what keeps a walk with a life in it as cheap as the
   * straight division it replaced.
   */
  readonly walk: WalkPlan;
  /** Every way there goes through somebody's corner: they keep in for this one (`WalkKeeper`). */
  readonly keptIn: boolean;
}

/**
 * Whether a walk may be taken: false where it would go through a resident's
 * corner while they are in it (`residents.ts`). Asked once, as the day is
 * planned, so nobody is ever taken off the street in front of the player.
 */
export type WalkKeeper = (
  citizen: Citizen,
  path: readonly Point[],
  length: number,
  leaveMinute: number,
  minutes: number,
) => boolean;

export interface DayPlan {
  readonly citizenId: string;
  readonly spans: readonly RoutineSpan[];
}

const DAY = CLOCK.minutesPerDay;

function wrap(minute: number): number {
  return ((minute % DAY) + DAY) % DAY;
}

/** Minutes forward from `from` to `to` around the clock face. */
function forward(from: number, to: number): number {
  const delta = wrap(to - from);
  return delta === 0 ? DAY : delta;
}

/**
 * A citizen's whole day, built once.
 *
 * Travel is the path's real length at the person's own pace, clamped to most
 * of the gap before they are due: a long walk across the district starts
 * earlier, and a stop ten minutes after the last one is reached briskly
 * rather than by standing still and arriving anyway.
 */
/**
 * This person's own way of walking this leg: where they cross, and whether
 * they go round the far side of the block. Rolled off their id and the leg,
 * so it is the same route on every machine and the same route every day.
 *
 * Exported so a test can ask what route somebody *would* have walked
 * without the variation and compare: a route that is longer than the plain
 * one because its walker crossed further up the street is not the same
 * thing as one that goes round the far side of a block, and a test that
 * cannot tell them apart does not guard either.
 */
export function routeVariationFor(citizenId: string, index: number): RouteVariation {
  const { crossingChoices, longWayChance, longWayMaxExtraMetres } = CROWD_MOTION.routing;
  const roll = nextRandom(createRng(seedFromString(`${citizenId}:route:${index}`)));
  const second = nextRandom(roll.state);
  return {
    crossing: Math.floor(roll.value * crossingChoices),
    crossingChoices,
    longWay: second.value < longWayChance,
    longWayMaxExtraMetres,
  };
}

/**
 * How much time in hand this person has on this leg, as a share of the bare
 * walk. Zero for somebody leaving exactly when they have to.
 */
function slackFor(citizen: Citizen, index: number): number {
  const { chance, maxShare } = CROWD_MOTION.slack;
  const roll = nextRandom(createRng(seedFromString(`${citizen.id}:slack:${index}`)));
  if (roll.value >= chance) return 0;
  return maxShare * nextRandom(roll.state).value;
}

export function buildDayPlan(citizen: Citizen, ground: CrowdGround, mayWalk?: WalkKeeper): DayPlan {
  /*
   * The role's hours, moved by this person's own lateness and then by a few
   * minutes per stop. Re-sorted afterwards, because a stop nudged past the
   * one behind it would otherwise make a day that runs backwards.
   */
  const stops = citizen.role.stops
    .map((stop, index) => {
      const drift = nextRandom(createRng(seedFromString(`${citizen.id}:stop:${index}`)));
      const minutes = citizen.shiftMinutes + (drift.value - 0.5) * 22;
      return { at: stop.at, fromHour: wrap(stop.fromHour * 60 + minutes) / 60 };
    })
    .sort((a, b) => a.fromHour - b.fromHour);
  const spans: RoutineSpan[] = [];
  const speed = metresPerSimMinute(citizen.pace);

  stops.forEach((stop, index) => {
    const previous = stops[(index - 1 + stops.length) % stops.length];
    if (previous === undefined) return;
    const from = citizen.stops[previous.at];
    const to = citizen.stops[stop.at];
    const arriveMinute = wrap(stop.fromHour * 60);
    const previousArrive = wrap(previous.fromHour * 60);
    const gap = forward(previousArrive, arriveMinute);
    /*
     * The walk takes the time it needs. What it may not do is eat the whole
     * gap: a stop nobody is ever standing at is not a stop, so a stay is
     * kept at the far end and the walk gets the rest.
     */
    const { stayMinutes } = CROWD_MOTION.walkWindow;
    const usual = routeVariationFor(citizen.id, index);
    const lay = (variation: RouteVariation) => {
      const path = routeBetween(ground, from, to, variation);
      const length = pathLength(path);
      const bare = length / speed;
      /*
       * Somebody with a long way to go does not hang about at the stop behind
       * them: when the route will not fit in the gap less a stay, the stay is
       * what gives. Only a route that will not fit in the *whole* gap is one
       * nobody walks, and `isOutdoors` keeps those off the street.
       */
      const most = Math.max(0.5, bare > gap - stayMinutes ? gap : gap - stayMinutes);
      const walkMinutes = Math.max(0.5, Math.min(bare * (1 + slackFor(citizen, index)), most));
      const leaveMinute = wrap(arriveMinute - walkMinutes);
      return { path, length, walkMinutes, leaveMinute };
    };
    let laid = lay(usual);
    let keptIn =
      mayWalk !== undefined &&
      !mayWalk(citizen, laid.path, laid.length, laid.leaveMinute, laid.walkMinutes);
    /* Another zebra, or the other way round the block, before giving the walk up. */
    for (let other = 1; keptIn && other <= usual.crossingChoices; other += 1) {
      const tried = lay({
        ...usual,
        crossing: usual.crossing + other,
        longWay: other === usual.crossingChoices ? !usual.longWay : usual.longWay,
      });
      if (
        mayWalk?.(citizen, tried.path, tried.length, tried.leaveMinute, tried.walkMinutes) !== true
      )
        continue;
      laid = tried;
      keptIn = false;
    }
    const { path, length, walkMinutes, leaveMinute } = laid;

    spans.push({
      index,
      to,
      kind: stop.at,
      leaveMinute,
      keptIn,
      arriveMinute,
      walk: planWalk(citizen.id, index, path, length, walkMinutes),
      // Filled in below: a stay ends when the next walk begins, not when the
      // next stop is due. Ending it at the next arrival would hide every
      // walk behind the stay in front of it.
      untilMinute: arriveMinute,
      path,
      length,
      pace: (length / walkMinutes) * (60 / CLOCK.secondsPerSimHour),
      ...boundsOf(path, to),
    });
  });

  const tiled = spans.map((span, index) => ({
    ...span,
    untilMinute: spans[(index + 1) % spans.length]?.leaveMinute ?? span.arriveMinute,
  }));
  return { citizenId: citizen.id, spans: tiled };
}

/** The smallest circle around a span's path and its stop, near enough. */
function boundsOf(path: readonly Point[], to: CrowdStation): { centre: Point; radius: number } {
  const points: readonly Point[] = path.length > 0 ? path : [{ x: to.x, z: to.z }];
  let minX = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let minZ = Number.POSITIVE_INFINITY;
  let maxZ = Number.NEGATIVE_INFINITY;
  for (const point of points) {
    minX = Math.min(minX, point.x);
    maxX = Math.max(maxX, point.x);
    minZ = Math.min(minZ, point.z);
    maxZ = Math.max(maxZ, point.z);
  }
  const centre = { x: (minX + maxX) / 2, z: (minZ + maxZ) / 2 };
  // Room for the knot of people who stand around a stop, not only the path.
  return { centre, radius: Math.hypot(maxX - centre.x, maxZ - centre.z) + 3 };
}

export type RoutineActivity = 'walking' | 'standing' | 'inside';

export interface RoutinePose extends PathPose {
  readonly span: RoutineSpan;
  readonly activity: RoutineActivity;
  /** 0 at the start of what they are doing, 1 at the end of it. */
  readonly through: number;
  /**
   * Metres a second, as really covered along the path.
   *
   * Derived from the walk plan rather than handed over beside it: the
   * renderer runs the walk cycle off this number, so a speed that is not
   * the derivative of the position is a pair of feet skating over the
   * paving.
   */
  readonly speed: number;
  /**
   * Why somebody who is on their way somewhere is standing still, or null
   * because they are not. `docs/FEEL.md`: stillness with a reason reads as
   * alive, and stillness without one reads as broken.
   */
  readonly reason: PauseReason | null;
  /**
   * The way the walk itself runs here, radians, 0 is +Z: the path's own
   * direction, whichever way a pause has turned the body. A line of people
   * waiting at a kerb forms back along it (`posts.ts`).
   */
  readonly heading: number;
}

/**
 * Where everybody stands around a stop, so six people at one stall are a
 * knot of people rather than one person drawn six times. The golden angle
 * spreads them without a table of offsets and without a roll of the dice.
 */
function standingOffset(citizen: Citizen, span: RoutineSpan): Point {
  const turn = (citizen.index * 2.399_963_23 + span.index) % (Math.PI * 2);
  // Small: a pavement is two and a half metres wide, and somebody standing
  // three metres off a door is standing in the road.
  const radius = 0.4 + ((citizen.index + span.index) % 4) * 0.3;
  return { x: Math.cos(turn) * radius, z: Math.sin(turn) * radius };
}

/**
 * Which way somebody is pointing, walking or stopped.
 *
 * A figure frozen mid-stride facing straight down the pavement is the whole
 * complaint, so a stop turns the body to whatever it stopped for: a window
 * is beside you, a kerb is in front of you, and a person waiting at a door
 * faces the door. Which side the window is on is this person's own, because
 * the simulation is not allowed to know which side of a pavement a shopfront
 * is. `spacing.ts` has the last word and will turn them again if there is
 * somebody to turn towards — which is how two people who stop at the same
 * corner end up facing each other.
 */
function pausedFacing(
  citizen: Citizen,
  span: RoutineSpan,
  along: number,
  reason: PauseReason | null,
  backwards: boolean,
): number {
  if (reason === null) return backwards ? along + Math.PI : along;
  if (reason === 'waiting') return span.to.facing;
  if (reason === 'window') {
    const side = citizen.index % 2 === 0 ? 1 : -1;
    return along + side * CROWD_MOTION.pause.turnRadians;
  }
  /* A kerb and a thing in your hand are both in front of you. */
  return along;
}

/**
 * The span a citizen is inside at this minute, and whether they are walking
 * it or standing at the end of it. A handful of comparisons: this is all the
 * far tier ever pays.
 */
export function spanAt(
  plan: DayPlan,
  minuteOfDay: number,
): { span: RoutineSpan; walking: boolean } | null {
  const minute = wrap(minuteOfDay);
  for (const span of plan.spans) {
    if (coversWrapping(span.leaveMinute, span.arriveMinute, minute)) return { span, walking: true };
    if (coversWrapping(span.arriveMinute, span.untilMinute, minute))
      return { span, walking: false };
  }
  const first = plan.spans[0];
  return first === undefined ? null : { span: first, walking: false };
}

/** Where a citizen stands inside a span they are known to be in. */
export function poseInSpan(
  citizen: Citizen,
  span: RoutineSpan,
  walking: boolean,
  minuteOfDay: number,
  paceScale = 1,
): RoutinePose {
  const minute = wrap(minuteOfDay);
  if (walking) {
    const walked = (forward(span.leaveMinute, minute) % DAY) * Math.max(0.01, paceScale);
    const total = Math.max(0.5, forward(span.leaveMinute, span.arriveMinute));
    const at = walkAt(span.walk, walked);
    const along = poseAlong(span.path, at.metres);
    const standing = at.reason !== null;
    return {
      x: along.x,
      z: along.z,
      facing: pausedFacing(citizen, span, along.facing, at.reason, at.backwards),
      span,
      activity: standing ? 'standing' : 'walking',
      through: Math.min(1, walked / total),
      speed: at.speedMetresPerSecond * Math.max(0.01, paceScale),
      reason: at.reason,
      heading: at.backwards ? along.facing + Math.PI : along.facing,
    };
  }
  const offset = standingOffset(citizen, span);
  const stayed = forward(span.arriveMinute, minute);
  const total = Math.max(1, forward(span.arriveMinute, span.untilMinute));
  const inside = !isOutdoorStop(span.kind);
  return {
    x: span.to.x + (inside ? 0 : offset.x),
    z: span.to.z + (inside ? 0 : offset.z),
    facing: span.to.facing,
    span,
    activity: inside ? 'inside' : 'standing',
    through: Math.min(1, stayed / total),
    speed: 0,
    reason: null,
    heading: span.to.facing,
  };
}

/** What this citizen is doing at this minute, and where. Pure, O(spans). */
export function poseAt(citizen: Citizen, plan: DayPlan, clock: SimClock): RoutinePose {
  const found = spanAt(plan, clock.minuteOfDay);
  if (found === null) {
    const home = citizen.stops.home;
    const span: RoutineSpan = {
      index: 0,
      to: home,
      kind: 'home',
      leaveMinute: 0,
      arriveMinute: 0,
      untilMinute: 0,
      path: [],
      length: 0,
      pace: 0,
      centre: { x: home.x, z: home.z },
      radius: 3,
      walk: emptyWalkPlan(),
      keptIn: false,
    };
    return {
      x: home.x,
      z: home.z,
      facing: home.facing,
      span,
      activity: 'inside',
      through: 0,
      speed: 0,
      reason: null,
      heading: home.facing,
    };
  }
  return poseInSpan(citizen, found.span, found.walking, clock.minuteOfDay);
}

/** A stable roll in [0, 1) for one citizen's one span on one day. */
function spanRoll(citizen: Citizen, span: RoutineSpan, day: number): number {
  return nextRandom(createRng(seedFromString(`${citizen.id}:${span.index}:${day}`))).value;
}

/**
 * Whether this person is on the street at all.
 *
 * Indoor stops are never on the street. The rest are gated by the hour's own
 * density and by the weather, and the roll is deliberately stable over
 * different windows for the two cases:
 *
 * - **Walking**, the roll is taken once for the whole walk, on the hour they
 *   set off. Nobody ever blinks out of existence in the middle of a
 *   pavement, and the morning rush is the seven o'clock number.
 * - **Standing** at a stall or a bench, the roll is taken once an hour. A
 *   stall that is busy at noon and quiet at four is the whole point, and the
 *   only thing a player can see at the turn of the hour is somebody stepping
 *   into a shop or coming out of one — which is where people come from.
 */
export function isOutdoors(
  citizen: Citizen,
  span: RoutineSpan,
  walking: boolean,
  clock: SimClock,
  weatherDensity: number,
): boolean {
  if (!walking && !isOutdoorStop(span.kind)) return false;
  /*
   * A leg the routine does not leave time to walk is a leg nobody walks:
   * they are indoors for it, and on the pavement again at the stop. Better
   * a person who was not out than a person who slid.
   */
  if (walking && (span.keptIn || span.pace > CROWD_MOTION.maxPaceMetresPerSecond)) return false;
  const hour = walking
    ? clockHour({ day: clock.day, minuteOfDay: wrap(span.leaveMinute) })
    : clockHour(clock);
  const density = CROWD_DENSITY_BY_HOUR[hour] ?? 0.4;
  const window = walking ? clock.day : clock.day * 24 + hour;
  return spanRoll(citizen, span, window) < Math.min(1, density * weatherDensity);
}

/** How fast this person is walking, in metres a second, right now. */
export function paceOf(citizen: Citizen, pose: RoutinePose, weatherPace: number): number {
  if (pose.activity !== 'walking') return 0;
  return Math.min(CROWD.pace.hurry, Math.max(CROWD.pace.stroll, citizen.pace * weatherPace));
}
