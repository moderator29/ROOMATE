/**
 * The rota: who is at work, where, and in what, at a given minute.
 *
 * Every answer here is a pure function of the rota tables in
 * `packages/content/src/atwork` and the sim clock. Nothing is stepped and
 * nothing is stored, so a nurse at the Mend is on the ward at three in the
 * morning on every device and on the server alike, and a person nobody is
 * looking at costs nothing until somebody asks where they are.
 *
 * Two rules carry most of the weight (`docs/design/CAST-AT-WORK.md` §3):
 *
 * - **A shift belongs to the day it starts.** Nineteen to seven on a
 *   Thursday is Thursday's, and is still running at three on Friday.
 * - **The week is Lane 13's.** Move-in day is a Friday (`WORK_WEEK`).
 */

import {
  AT_WORK,
  CLOCK,
  WORKERS,
  WORKPLACES,
  WORK_COSTUMES,
  WORK_WEEK,
  type CostumeId,
  type OpenSpan,
  type Outfit,
  type RotaShift,
  type WorkHours,
  type WorkerDef,
  type WorkplaceDef,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';

const DAY = CLOCK.minutesPerDay;

/** A remainder that is never negative, so day 0 and earlier still have a weekday. */
function wrap(value: number, by: number): number {
  return ((value % by) + by) % by;
}

/** The weekday a sim day falls on. Monday is 0; day 1 is `WORK_WEEK.firstWeekday`. */
export function weekdayOf(day: number): number {
  return wrap(WORK_WEEK.firstWeekday + day - 1, WORK_WEEK.days);
}

/** Whether a weekday is one of these. Takes the table's own `Weekday` lists. */
function onDay(days: readonly number[], day: number): boolean {
  return days.includes(weekdayOf(day));
}

/** Minutes since midnight at the start of day 1: one number for a moment in the game. */
export function rotaMinute(clock: SimClock): number {
  return (clock.day - 1) * DAY + clock.minuteOfDay;
}

/** The clock at an absolute minute. The inverse of `rotaMinute`. */
export function clockAtRotaMinute(minute: number): SimClock {
  const dayIndex = Math.floor(minute / DAY);
  return { day: dayIndex + 1, minuteOfDay: minute - dayIndex * DAY };
}

/** A table hour as a whole minute of the day. Tables write twenty past ten as 10 + 20/60. */
export function hourToMinute(hour: number): number {
  return Math.round(hour * 60);
}

/**
 * How many minutes a stretch from one hour to another lasts.
 *
 * Wraps midnight when `to` is the smaller number. Nought to twenty-four is a
 * whole day; the same hour at both ends is nothing at all.
 */
export function spanMinutes(from: number, to: number): number {
  const start = hourToMinute(from);
  const end = hourToMinute(to);
  if (end === start) return 0;
  return end > start ? end - start : end + DAY - start;
}

/** A span of hours on one actual day: its start and end as absolute minutes. */
export interface Occurrence {
  /** The sim day it started on. */
  readonly day: number;
  readonly start: number;
  readonly end: number;
}

/**
 * The occurrence of a span that covers this absolute minute, if any.
 *
 * Only today's and yesterday's can: no span in the tables is longer than a
 * day, which the rota audit holds every table to.
 */
export function occurrenceAt(span: OpenSpan, minute: number): Occurrence | undefined {
  const today = Math.floor(minute / DAY) + 1;
  const length = spanMinutes(span.from, span.to);
  for (const day of [today, today - 1]) {
    if (!onDay(span.days, day)) continue;
    const start = (day - 1) * DAY + hourToMinute(span.from);
    const end = start + length;
    if (minute >= start && minute < end) return { day, start, end };
  }
  return undefined;
}

/** Whether something with these hours is open at an absolute minute. */
export function rotaOpenAtMinute(hours: WorkHours, minute: number): boolean {
  return hours.some((span) => occurrenceAt(span, minute) !== undefined);
}

/** Whether something with these hours is open on this clock. */
export function rotaOpenAt(hours: WorkHours, clock: SimClock): boolean {
  return rotaOpenAtMinute(hours, rotaMinute(clock));
}

/** A post's own hours, or its workplace's when it keeps the same ones. */
export function postHours(workplace: WorkplaceDef, postId: string): WorkHours {
  return workplace.posts.find((post) => post.id === postId)?.hours ?? workplace.hours;
}

/** One actual shift: the rota line and the day it is being worked. */
export interface ShiftOccurrence extends Occurrence {
  readonly shift: RotaShift;
}

/** The shift of this worker running at an absolute minute, if any. */
export function shiftAtMinute(worker: WorkerDef, minute: number): ShiftOccurrence | undefined {
  for (const shift of worker.rota) {
    const occurrence = occurrenceAt(shift, minute);
    if (occurrence !== undefined) return { ...occurrence, shift };
  }
  return undefined;
}

/** Whether an absolute minute falls inside one of this occurrence's breaks. */
export function onBreakAt(occurrence: ShiftOccurrence, minute: number): boolean {
  const shiftStart = hourToMinute(occurrence.shift.from);
  return (occurrence.shift.breaks ?? []).some((pause) => {
    const offset = wrap(hourToMinute(pause.from) - shiftStart, DAY);
    const start = occurrence.start + offset;
    return minute >= start && minute < start + spanMinutes(pause.from, pause.to);
  });
}

/** The next shift this worker starts after an absolute minute, within a week and a day. */
export function nextShiftAfter(worker: WorkerDef, minute: number): ShiftOccurrence | undefined {
  const firstDay = Math.floor(minute / DAY) + 1;
  let best: ShiftOccurrence | undefined;
  for (let day = firstDay; day <= firstDay + WORK_WEEK.days; day += 1) {
    for (const shift of worker.rota) {
      if (!onDay(shift.days, day)) continue;
      const start = (day - 1) * DAY + hourToMinute(shift.from);
      if (start <= minute) continue;
      if (best === undefined || start < best.start) {
        best = { day, start, end: start + spanMinutes(shift.from, shift.to), shift };
      }
    }
    if (best !== undefined) return best;
  }
  return best;
}

/** Where a worker is, as far as work is concerned. */
export type AtWorkState =
  /** Not working and not on the way: their own time, their own clothes. */
  | { readonly kind: 'off' }
  /** On the way in, in their own clothes. */
  | {
      readonly kind: 'commute';
      readonly workplaceId: string;
      readonly postId: string;
      /** Minutes until the shift starts. */
      readonly startsIn: number;
    }
  /** At the post, in costume. */
  | {
      readonly kind: 'on-post';
      readonly workplaceId: string;
      readonly postId: string;
      readonly costume: CostumeId | null;
      readonly side: boolean;
      /** Minutes until the shift ends. */
      readonly endsIn: number;
    }
  /** On a break at the workplace's break post, costume still on. */
  | {
      readonly kind: 'on-break';
      readonly workplaceId: string;
      /** The break post, or the shift's own post where the workplace has none. */
      readonly postId: string;
      readonly costume: CostumeId | null;
      readonly side: boolean;
    };

function findWorkplace(workplaces: readonly WorkplaceDef[], id: string): WorkplaceDef | undefined {
  return workplaces.find((place) => place.id === id);
}

/** Where this worker is at an absolute minute. */
export function stateAtMinute(
  worker: WorkerDef,
  minute: number,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): AtWorkState {
  const running = shiftAtMinute(worker, minute);
  if (running !== undefined) {
    const { shift } = running;
    const side = shift.side === true;
    if (onBreakAt(running, minute)) {
      const breakPost = findWorkplace(workplaces, shift.workplaceId)?.breakPostId;
      return {
        kind: 'on-break',
        workplaceId: shift.workplaceId,
        postId: breakPost ?? shift.postId,
        costume: shift.costume,
        side,
      };
    }
    return {
      kind: 'on-post',
      workplaceId: shift.workplaceId,
      postId: shift.postId,
      costume: shift.costume,
      side,
      endsIn: running.end - minute,
    };
  }
  const next = nextShiftAfter(worker, minute);
  if (next !== undefined && next.start - minute <= AT_WORK.commuteMinutes) {
    return {
      kind: 'commute',
      workplaceId: next.shift.workplaceId,
      postId: next.shift.postId,
      startsIn: next.start - minute,
    };
  }
  return { kind: 'off' };
}

/** Where this worker is on this clock. */
export function atWorkState(
  worker: WorkerDef,
  clock: SimClock,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): AtWorkState {
  return stateAtMinute(worker, rotaMinute(clock), workplaces);
}

/** Somebody at a workplace right now, and what they are doing there. */
export interface PresentWorker {
  readonly worker: WorkerDef;
  readonly state: Extract<AtWorkState, { kind: 'on-post' | 'on-break' }>;
}

/** Everybody at a workplace at an absolute minute: at their posts or on a break. */
export function presentAtMinute(
  workplaceId: string,
  minute: number,
  workers: readonly WorkerDef[] = WORKERS,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): readonly PresentWorker[] {
  const present: PresentWorker[] = [];
  for (const worker of workers) {
    const state = stateAtMinute(worker, minute, workplaces);
    if (
      (state.kind === 'on-post' || state.kind === 'on-break') &&
      state.workplaceId === workplaceId
    ) {
      present.push({ worker, state });
    }
  }
  return present;
}

/** Everybody at a workplace on this clock. */
export function staffAt(
  workplaceId: string,
  clock: SimClock,
  workers: readonly WorkerDef[] = WORKERS,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): readonly PresentWorker[] {
  return presentAtMinute(workplaceId, rotaMinute(clock), workers, workplaces);
}

/** Who is working one post on this clock: not those on a break from it. */
export function onPostAt(
  workplaceId: string,
  postId: string,
  clock: SimClock,
  workers: readonly WorkerDef[] = WORKERS,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): readonly WorkerDef[] {
  return staffAt(workplaceId, clock, workers, workplaces)
    .filter((entry) => entry.state.kind === 'on-post' && entry.state.postId === postId)
    .map((entry) => entry.worker);
}

/**
 * What somebody is wearing: their own outfit, with the costume over it.
 *
 * A costume fills only the slots it names; every other slot stays theirs.
 * That is the ruling of 14 December — a work costume is worn over the
 * approved look, never instead of it.
 */
export function dressForShift(own: Outfit, costume: CostumeId | null): Outfit {
  if (costume === null) return own;
  return { ...own, ...WORK_COSTUMES[costume] };
}

/** What a worker is wearing at an absolute minute: costume on shift, their own off it. */
export function outfitAtMinute(
  worker: WorkerDef,
  own: Outfit,
  minute: number,
  workplaces: readonly WorkplaceDef[] = WORKPLACES,
): Outfit {
  const state = stateAtMinute(worker, minute, workplaces);
  if (state.kind === 'on-post' || state.kind === 'on-break') {
    return dressForShift(own, state.costume);
  }
  return own;
}
