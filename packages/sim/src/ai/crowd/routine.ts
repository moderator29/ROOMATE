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

import { CLOCK, CROWD, CROWD_DENSITY_BY_HOUR, type StopKind } from '@roomate/content';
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
} from './ground.js';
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
   * A circle that holds the whole span. The tier test uses it to answer
   * "could this person possibly be near?" without walking the path, which
   * is what keeps the far tier free.
   */
  readonly centre: Point;
  readonly radius: number;
}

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
export function buildDayPlan(citizen: Citizen, ground: CrowdGround): DayPlan {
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
    const path = routeBetween(ground, from, to);
    const length = pathLength(path);
    const gap = forward(previousArrive, arriveMinute);
    const walkMinutes = Math.max(0.5, Math.min(length / speed, gap * 0.7));

    spans.push({
      index,
      to,
      kind: stop.at,
      leaveMinute: wrap(arriveMinute - walkMinutes),
      arriveMinute,
      // Filled in below: a stay ends when the next walk begins, not when the
      // next stop is due. Ending it at the next arrival would hide every
      // walk behind the stay in front of it.
      untilMinute: arriveMinute,
      path,
      length,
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
function boundsOf(
  path: readonly Point[],
  to: CrowdStation,
): { centre: Point; radius: number } {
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
    if (coversWrapping(span.arriveMinute, span.untilMinute, minute)) return { span, walking: false };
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
): RoutinePose {
  const minute = wrap(minuteOfDay);
  if (walking) {
    const walked = forward(span.leaveMinute, minute) % DAY;
    const total = Math.max(0.5, forward(span.leaveMinute, span.arriveMinute));
    const through = Math.min(1, walked / total);
    return { ...poseAlong(span.path, through * span.length), span, activity: 'walking', through };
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
      centre: { x: home.x, z: home.z },
      radius: 3,
    };
    return { x: home.x, z: home.z, facing: home.facing, span, activity: 'inside', through: 0 };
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
