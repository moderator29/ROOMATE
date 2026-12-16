/**
 * The sim clock. Day, hour, minute and phase, advanced by a time step the
 * caller measures: nothing here reads a wall clock, so the client's
 * prediction and the server's authority stay on the same minute.
 */

import { CLOCK, type DayPhase } from '@roomate/content';

export interface SimClock {
  /** Day 1 is move-in day. */
  readonly day: number;
  /** Minutes since midnight, fractional. 0 to 1440. */
  readonly minuteOfDay: number;
}

export function createClock(
  day: number = CLOCK.startDay,
  hour: number = CLOCK.startHour,
): SimClock {
  return { day, minuteOfDay: hour * 60 };
}

/**
 * How fast the clock runs while the player does `verb`: sleep runs it at
 * `CLOCK.sleepTimeScale`, anything else (or nothing) at its normal pace.
 */
export function timeScaleFor(verb: string | null): number {
  return verb === 'sleep' ? CLOCK.sleepTimeScale : 1;
}

/** Sim minutes a real-time step is worth. */
export function simMinutesFor(dtSeconds: number): number {
  return (dtSeconds / CLOCK.secondsPerSimHour) * 60;
}

/** Advances the clock by a real-time step, rolling over at midnight. */
export function tickClock(clock: SimClock, dtSeconds: number): SimClock {
  return advanceMinutes(clock, simMinutesFor(dtSeconds));
}

/** Advances by sim minutes directly: what a timed interaction does. */
export function advanceMinutes(clock: SimClock, minutes: number): SimClock {
  if (minutes <= 0) return clock;
  const total = clock.minuteOfDay + minutes;
  const daysPassed = Math.floor(total / CLOCK.minutesPerDay);
  return {
    day: clock.day + daysPassed,
    minuteOfDay: total - daysPassed * CLOCK.minutesPerDay,
  };
}

export function clockHour(clock: SimClock): number {
  return Math.floor(clock.minuteOfDay / 60);
}

export function clockMinute(clock: SimClock): number {
  return Math.floor(clock.minuteOfDay % 60);
}

/** Which part of the day it is. Night wraps midnight. */
export function clockPhase(clock: SimClock): DayPhase {
  const hour = clockHour(clock);
  const { morning, afternoon, evening, night } = CLOCK.phaseStart;
  if (hour >= night || hour < morning) return 'night';
  if (hour >= evening) return 'evening';
  if (hour >= afternoon) return 'afternoon';
  return 'morning';
}

/** 0 at midnight, 0.5 at noon. The renderer lerps the light along this. */
export function timeOfDay01(clock: SimClock): number {
  return clock.minuteOfDay / CLOCK.minutesPerDay;
}

/** Sim hours between two readings. Negative when `to` is before `from`. */
export function hoursBetween(from: SimClock, to: SimClock): number {
  const fromMinutes = from.day * CLOCK.minutesPerDay + from.minuteOfDay;
  const toMinutes = to.day * CLOCK.minutesPerDay + to.minuteOfDay;
  return (toMinutes - fromMinutes) / 60;
}

/** `08:32`, always two digits, 24 hour. The chip adds the day itself. */
export function formatClock(clock: SimClock): string {
  const hour = clockHour(clock).toString().padStart(2, '0');
  const minute = clockMinute(clock).toString().padStart(2, '0');
  return `${hour}:${minute}`;
}
