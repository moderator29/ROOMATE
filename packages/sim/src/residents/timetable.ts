/**
 * Where a resident is at any minute of any week, and who is at a place.
 *
 * Pure functions of the tables (`packages/content/src/life/residents.ts`)
 * and the sim clock. Nothing is stepped and nothing is stored, so the same
 * person is on the same bench on every device, and asking about somebody
 * across the city costs a lookup.
 *
 * A stop's hour is when they are there *from*; the walk comes before it, and
 * takes as long as the distance says (`legMinutes`). Between the two they
 * are on the way and at neither place, so nobody is ever in two.
 *
 * The crowd draws residents off these same answers
 * (`ai/crowd/residents.ts`), so a place card and the street cannot disagree.
 */

import {
  CLOCK,
  RESIDENTS,
  RESIDENT_SPOTS,
  RESIDENT_TRAVEL,
  WORKERS,
  WORKPLACES,
  residentName,
  venueAt,
  type ResidentDef,
  type ResidentDoing,
  type ResidentSpotDef,
  type ResidentStop,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { presentAtMinute, rotaMinute, rotaOpenAtMinute, weekdayOf } from '../atwork/rota.js';
import { isOpenAt } from '../navigation/hours.js';

const DAY = CLOCK.minutesPerDay;
const WEEK = DAY * 7;

const SPOTS = new Map(RESIDENT_SPOTS.map((spot) => [spot.id, spot]));

export function residentSpot(id: string): ResidentSpotDef {
  const spot = SPOTS.get(id);
  if (spot === undefined) throw new Error(`No resident spot called ${id}.`);
  return spot;
}

function wrap(value: number, by: number): number {
  return ((value % by) + by) % by;
}

/** The minute of the week on this clock: 0 is Monday, midnight. */
export function weekMinute(clock: SimClock): number {
  return weekdayOf(clock.day) * DAY + clock.minuteOfDay;
}

/** One stop on the week's ring, with the walk that leads to it. */
export interface WeekStop {
  readonly index: number;
  readonly spot: ResidentSpotDef;
  readonly doing: ResidentDoing;
  readonly with: string | null;
  /** Minute of the week they are there from. */
  readonly from: number;
  /** Minutes the way here takes, on foot and riding. */
  readonly leg: number;
}

/** Sim minutes from one spot to another: streets walked round, and the ride if there is one. */
export function legMinutes(from: ResidentSpotDef, to: ResidentSpotDef): number {
  if (from.id === to.id) return 0;
  const ride = ridesBetween(from, to) ? RESIDENT_TRAVEL.rideMinutes : 0;
  return Math.ceil(walkMinutes(from, to) + ride);
}

/** Whether the way between two spots is ridden, in part or in whole. */
export function ridesBetween(from: ResidentSpotDef, to: ResidentSpotDef): boolean {
  return (from.away === true || to.away === true) && from.place !== to.place;
}

/** The walking half of a leg. */
export function walkMinutes(from: ResidentSpotDef, to: ResidentSpotDef): number {
  if (from.id === to.id || (from.away === true && to.away === true)) return 0;
  const { detour, extraMetres, paceMetresPerSecond } = RESIDENT_TRAVEL;
  const blocks = Math.abs(from.near.x - to.near.x) + Math.abs(from.near.z - to.near.z);
  /* The next thing along the same wall is a few steps, not a journey. */
  const metres = blocks < 4 ? 14 : blocks * detour + extraMetres;
  return (metres / paceMetresPerSecond) * (60 / CLOCK.secondsPerSimHour);
}

const WEEKS = new WeakMap<ResidentDef, readonly WeekStop[]>();

/** A resident's whole week, in order from Monday. Worked out once. */
export function weekOf(resident: ResidentDef): readonly WeekStop[] {
  const known = WEEKS.get(resident);
  if (known !== undefined) return known;
  const raw: { from: number; stop: ResidentStop }[] = [];
  for (let weekday = 0; weekday < 7; weekday += 1) {
    const day = resident.week.find((one) => one.days.some((on) => on === weekday));
    for (const stop of day?.stops ?? []) raw.push({ from: weekday * DAY + stop.at * 60, stop });
  }
  raw.sort((a, b) => a.from - b.from);
  const week = raw.map(({ from, stop }, index): WeekStop => {
    const before = raw[(index - 1 + raw.length) % raw.length]?.stop ?? stop;
    const spot = residentSpot(stop.spot);
    return {
      index,
      spot,
      doing: stop.doing,
      with: stop.with ?? null,
      from,
      leg: legMinutes(residentSpot(before.spot), spot),
    };
  });
  WEEKS.set(resident, week);
  return week;
}

/** Where somebody is: at a stop, or on the way to the next one. */
export type Whereabouts =
  | {
      readonly kind: 'at';
      readonly stop: WeekStop;
      /** Minutes they have been there, and until they set off. */
      readonly since: number;
      readonly left: number;
    }
  | {
      readonly kind: 'on-the-way';
      readonly from: WeekStop;
      readonly to: WeekStop;
      /** Minutes since they set off, of `to.leg`. */
      readonly into: number;
    };

/** Where a resident is at a minute of the week. */
export function whereAtWeekMinute(resident: ResidentDef, minute: number): Whereabouts {
  const week = weekOf(resident);
  const now = wrap(minute, WEEK);
  /* The stop they reached last: before Monday's first, that is last week's last. */
  let at = week.length - 1;
  for (const stop of week) {
    if (stop.from <= now) at = stop.index;
    else break;
  }
  const stop = week[at];
  const next = week[(at + 1) % week.length];
  if (stop === undefined || next === undefined) {
    throw new Error(`${residentName(resident)} has nowhere to be.`);
  }
  const since = wrap(now - stop.from, WEEK);
  const stay = wrap(next.from - stop.from, WEEK) || WEEK;
  const leaves = stay - next.leg;
  if (since >= leaves) return { kind: 'on-the-way', from: stop, to: next, into: since - leaves };
  return { kind: 'at', stop, since, left: leaves - since };
}

export function whereIs(resident: ResidentDef, clock: SimClock): Whereabouts {
  return whereAtWeekMinute(resident, weekMinute(clock));
}

/** Whether a place is open for somebody to be in at a minute of the week. */
export function placeOpenAt(place: string, minute: number): boolean {
  const venue = venueAt(place);
  if (venue !== undefined) return isOpenAt(venue.hours, minute);
  const workplace = WORKPLACES.find((one) => one.placeId === place && one.built);
  if (workplace === undefined) return true;
  /* The rota counts from day 1; this is the same minute of its first whole week. */
  const offset = weekdayOf(1) * DAY;
  return rotaOpenAtMinute(workplace.hours, wrap(minute - offset, WEEK) + WEEK);
}

/** Somebody at a place now, ready for a card: no lookups left to do. */
export interface PersonHere {
  /** A resident's id, or a member of staff's (`WORKERS`). */
  readonly id: string;
  readonly name: string;
  readonly job: string;
  /** What they are doing here: `work` for anybody on shift. */
  readonly doing: ResidentDoing;
  /** Behind the door rather than on the pavement outside it. */
  readonly indoors: boolean;
  /** Whose approved raccoon draws them: the portrait to show. */
  readonly model: string;
}

/**
 * Who is at a place at this moment: the residents whose hour it is and the
 * staff on shift, residents first. Nobody at home is listed: where somebody
 * sleeps is not a thing to put on a map. Nor is the raccoon the player is,
 * when `playerIs` says: they are wherever the player is.
 */
export function residentsAt(
  placeId: string,
  clock: SimClock,
  playerIs: string | null = null,
): readonly PersonHere[] {
  const here: PersonHere[] = [];
  const minute = weekMinute(clock);
  for (const resident of RESIDENTS) {
    if (resident.id === playerIs) continue;
    const now = whereAtWeekMinute(resident, minute);
    if (now.kind !== 'at' || now.stop.spot.place !== placeId || now.stop.doing === 'home') continue;
    here.push({
      id: resident.id,
      name: residentName(resident),
      job: resident.job,
      doing: now.stop.doing,
      indoors: now.stop.spot.indoors,
      model: resident.id,
    });
  }
  for (const workplace of WORKPLACES) {
    if (workplace.placeId !== placeId || !workplace.built) continue;
    for (const { worker } of presentAtMinute(workplace.id, rotaMinute(clock), WORKERS)) {
      /* A member of the cast may be the player, or a flatmate somewhere else. */
      if (worker.castId !== undefined) continue;
      here.push({
        id: worker.id,
        name: worker.name,
        job: worker.role,
        doing: 'work',
        indoors: true,
        model: worker.model,
      });
    }
  }
  return here;
}
