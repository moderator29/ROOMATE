/**
 * Calling on a friend: whether anybody comes to the door, and what the host
 * does from hello to goodbye.
 *
 * `doorAnswer` is the knock: in, asleep or out, from the host's own week when
 * he has one (`life/residents.ts`). `stepHost` is the host inside: he waves,
 * leads the way and looks back, sits down and talks, and gets up to see the
 * visitor to the door. Pure: seconds come in with the step, and the ways he
 * walks are worked out from the home's own floor.
 */

import {
  CLOCK,
  HOST_FEEL as F,
  REST,
  residentById,
  type HomeGuestDef,
  type HomeHostDef,
  type HostSpot,
  type HourRange,
  type InteriorDef,
} from '@roomate/content';
import { findPath, navGridFor, type Point } from '../ai/navigate.js';
import { weekdayOf } from '../atwork/rota.js';
import type { SimClock } from '../clock/clock.js';

const DAY = CLOCK.minutesPerDay;
const WEEK = DAY * 7;
const DEG = Math.PI / 180;

const within = (ranges: readonly HourRange[], hour: number): boolean =>
  ranges.some(([from, to]) => hour >= from && hour < to);

/**
 * Whether somebody's own week has him home now, out of the door in good time
 * for his next stop. Null for somebody with no week.
 */
function homeByHisWeek(who: string, clock: SimClock): boolean | null {
  const resident = residentById(who);
  if (resident === undefined) return null;
  const week = resident.week
    .flatMap(({ days, stops }) =>
      days.flatMap((day) => stops.map(({ at, doing }) => ({ from: day * DAY + at * 60, doing }))),
    )
    .sort((a, b) => a.from - b.from);
  const now = weekdayOf(clock.day) * DAY + clock.minuteOfDay;
  const next = week.findIndex(({ from }) => from > now);
  const last = week[(next < 0 ? week.length : next) - 1] ?? week[week.length - 1];
  const coming = week[Math.max(0, next)];
  if (last?.doing !== 'home' || coming === undefined) return false;
  const left = (coming.from - now + WEEK) % WEEK;
  return left > F.leavesEarlyMinutes;
}

export type DoorAnswer = 'in' | 'asleep' | 'out';

/** What knocking at a friend's door gets at this time. */
export function doorAnswer(host: HomeHostDef, clock: SimClock): DoorAnswer {
  const hour = clock.minuteOfDay / 60;
  if (!(homeByHisWeek(host.who, clock) ?? within(host.atHome ?? [], hour))) return 'out';
  return within(host.asleep, hour) ? 'asleep' : 'in';
}

/** Who else is round at the host's at this time. */
export function guestsNow(host: HomeHostDef, clock: SimClock): readonly HomeGuestDef[] {
  const hour = clock.minuteOfDay / 60;
  return host.guests.filter(
    ({ who, hours }) =>
      (hours === undefined || within(hours, hour)) && homeByHisWeek(who, clock) !== false,
  );
}

export type HostPhase = 'welcome' | 'lead' | 'settled' | 'see-out' | 'goodbye';

export interface HostState {
  readonly phase: HostPhase;
  /** Seconds in this phase. */
  readonly seconds: number;
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is +Z. */
  readonly facing: number;
  readonly speed: number;
  readonly seated: boolean;
  /** The visitor has been further in than the doorstep: back by the door now, he is leaving. */
  readonly cameIn: boolean;
  /** What is left of the way he is walking. */
  readonly path: readonly Point[];
  readonly line: string | null;
  /** Rises with every line said. */
  readonly said: number;
  /** Seconds since the last line went up. */
  readonly sinceLine: number;
}

export interface HostInput {
  readonly host: HomeHostDef;
  readonly room: InteriorDef;
  readonly visitor: Point;
  readonly name: string;
  /** How many times he has been let in before: picks the words. */
  readonly visits: number;
  readonly dt: number;
}

const apart = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.z - b.z);

function wordsOf(lines: readonly string[], nth: number, name: string): string | null {
  return lines[nth % lines.length]?.replace('{name}', name) ?? null;
}

/** The host as the door opens: already there, looking at whoever it is. */
export function welcomeHost(host: HomeHostDef, name: string, visits: number): HostState {
  const { x, z, facing } = host.welcomeAt;
  return {
    phase: 'welcome',
    seconds: 0,
    x,
    z,
    facing: facing * DEG,
    speed: 0,
    seated: false,
    cameIn: false,
    path: [],
    line: wordsOf(host.lines.welcome, visits, name),
    said: 1,
    sinceLine: 0,
  };
}

/** The way from where he is to a spot, round the furniture, ending on it. */
function wayTo(room: InteriorDef, from: Point, to: HostSpot): readonly Point[] {
  return [...findPath(navGridFor(room), from, to), { x: to.x, z: to.z }];
}

function turnedTo(state: HostState, to: Point): number {
  return apart(state, to) < 1e-4 ? state.facing : Math.atan2(to.x - state.x, to.z - state.z);
}

function saying(state: HostState, line: string | null): HostState {
  return { ...state, line, said: state.said + 1, sinceLine: 0 };
}

/** One step along his way. He stops for a visitor who is in it. */
function walkOn(state: HostState, input: HostInput): HostState {
  let left = F.pace * input.dt;
  let { x, z, path, facing } = state;
  while (left > 0) {
    const next = path[0];
    if (next === undefined) break;
    const far = apart({ x, z }, next);
    if (far > 1e-4) facing = Math.atan2(next.x - x, next.z - z);
    const step = Math.min(left, far);
    const to =
      far < 1e-4
        ? next
        : { x: x + ((next.x - x) * step) / far, z: z + ((next.z - z) * step) / far };
    const close = apart(to, input.visitor);
    if (close < F.elbow && close < apart({ x, z }, input.visitor)) {
      return { ...state, x, z, path, speed: 0, facing: turnedTo(state, input.visitor) };
    }
    ({ x, z } = to);
    left -= step;
    if (step >= far - 1e-6) path = path.slice(1);
  }
  return { ...state, x, z, path, facing, speed: path.length === 0 ? 0 : F.pace };
}

/** Up, and to the door after him. */
function seeOut(state: HostState, room: InteriorDef, host: HomeHostDef): HostState {
  return {
    ...state,
    phase: 'see-out',
    seconds: 0,
    speed: 0,
    seated: false,
    path: wayTo(room, state, host.welcomeAt),
  };
}

/** The host a moment later. */
export function stepHost(before: HostState, input: HostInput): HostState {
  const { host, room, visitor, name, visits, dt } = input;
  const { lines } = host;
  let state: HostState = {
    ...before,
    seconds: before.seconds + dt,
    sinceLine: before.sinceLine + dt,
  };
  if (state.line !== null && state.sinceLine >= F.lineSeconds) state = { ...state, line: null };
  const fromDoor = apart(visitor, host.doorway);
  if (fromDoor > F.leavingWithin + F.elbow) state = { ...state, cameIn: true };
  const leaving = fromDoor < F.leavingWithin;

  switch (state.phase) {
    case 'welcome': {
      if (state.seconds < F.welcomeSeconds) return { ...state, facing: turnedTo(state, visitor) };
      return saying(
        { ...state, phase: 'lead', seconds: 0, path: wayTo(room, state, host.seat.from) },
        wordsOf(lines.lead, visits, name),
      );
    }
    case 'lead': {
      /* Off again before he ever sat down: he is seen out all the same. */
      if (leaving && state.cameIn) return seeOut(state, room, host);
      if (state.path.length > 0 && apart(state, visitor) > F.waitBeyond) {
        return { ...state, speed: 0, facing: turnedTo(state, visitor) };
      }
      const on = walkOn(state, input);
      if (on.path.length > 0) return on;
      return {
        ...on,
        phase: 'settled',
        seconds: 0,
        seated: true,
        facing: host.seat.from.facing * DEG,
      };
    }
    case 'settled': {
      if (leaving) return seeOut(state, room, host);
      const due = state.sinceLine > F.lineSeconds + F.lineGapSeconds;
      if (!due || apart(state, visitor) > F.earshot) return state;
      return saying(state, wordsOf(lines.settled, state.said, name));
    }
    case 'see-out': {
      /* Off the cushion first, then across the room. */
      if (state.seconds < REST.riseSeconds) return state;
      const on = walkOn(state, input);
      const near = apart(on, visitor) < F.elbow + 0.6;
      if (on.path.length > 0 && !near) return on;
      return saying(
        {
          ...on,
          path: [],
          speed: 0,
          phase: 'goodbye',
          seconds: 0,
          facing: turnedTo(on, visitor),
        },
        wordsOf(lines.goodbye, visits, name),
      );
    }
    case 'goodbye': {
      /* The visitor has thought better of it and stayed: back to the sofa. */
      if (!leaving && state.seconds > F.welcomeSeconds) {
        return {
          ...state,
          phase: 'lead',
          seconds: 0,
          cameIn: false,
          path: wayTo(room, state, host.seat.from),
        };
      }
      return { ...state, facing: turnedTo(state, visitor) };
    }
  }
}
