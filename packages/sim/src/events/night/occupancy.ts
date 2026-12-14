/**
 * How full a venue is, and how long its queue takes.
 *
 * Both read the same content curve (`NIGHT_BUSY`) so the crowd drawn
 * inside, the line drawn outside and the chip on the player's screen all
 * agree. Nothing is rolled: a venue at 00:30 on a headline night is as full
 * on every device and every replay.
 */

import { NIGHT_BUSY, NIGHT_DOOR, type NightVenue } from '@roomate/content';
import { windowHolding } from './time.js';
import type { SimClock } from '../../clock/clock.js';

/** The busy share at a fractional hour, eased between the hourly marks. */
function busyShare(venue: NightVenue, minuteOfDay: number): number {
  const curve = NIGHT_BUSY[venue.kind];
  const hour = Math.floor(minuteOfDay / 60) % 24;
  const next = (hour + 1) % 24;
  const t = (minuteOfDay - hour * 60) / 60;
  const from = curve[hour] ?? 0;
  const to = curve[next] ?? 0;
  return from + (to - from) * t;
}

/**
 * People inside at this minute. Zero when the venue is shut; capped at
 * capacity. An event night is busier by the content's boost.
 */
export function occupancyAt(venue: NightVenue, clock: SimClock, eventOn: boolean): number {
  if (windowHolding(clock, venue.hours.opens, venue.hours.closes) === undefined) return 0;
  const boost = eventOn ? NIGHT_DOOR.eventBoost : 1;
  const share = Math.min(1, Math.max(0, busyShare(venue, clock.minuteOfDay) * boost));
  return Math.round(venue.capacity * share);
}

export interface NightQueue {
  /** People waiting outside. */
  readonly length: number;
  /** Sim minutes from the back of the line to the door. */
  readonly minutes: number;
  /** The wait passed the longest the door allows: it is saying "full". */
  readonly atLimit: boolean;
}

const NO_QUEUE: NightQueue = { length: 0, minutes: 0, atLimit: false };

/**
 * The queue outside at this minute. No queue below the content's share of
 * capacity; above it the line grows with how full the room is, and moves
 * at the door's admit rate, or at one-out-one-in once the room is full.
 */
export function queueWait(venue: NightVenue, occupancy: number, clock: SimClock): NightQueue {
  if (windowHolding(clock, venue.hours.opens, venue.hours.closes) === undefined) return NO_QUEUE;
  if (venue.capacity <= 0) return NO_QUEUE;
  const share = occupancy / venue.capacity;
  if (share < NIGHT_DOOR.queueFrom) return NO_QUEUE;
  const pressure = Math.min(1, (share - NIGHT_DOOR.queueFrom) / (1 - NIGHT_DOOR.queueFrom));
  const admit = NIGHT_DOOR.admitPerMinute[venue.kind];
  const length = Math.ceil(
    pressure * admit * NIGHT_DOOR.arrivalShare * NIGHT_DOOR.longestWaitMinutes,
  );
  const rate = occupancy >= venue.capacity ? NIGHT_DOOR.turnoverPerMinute : admit;
  const raw = Math.ceil(length / rate);
  const minutes = Math.min(NIGHT_DOOR.longestWaitMinutes, raw);
  return { length, minutes, atLimit: raw >= NIGHT_DOOR.longestWaitMinutes };
}
