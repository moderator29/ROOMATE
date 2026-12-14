/**
 * A session at a venue, from the desk to the door: booked, paid, the beats,
 * finished, settled.
 *
 * The Mend's pattern, with one difference that matters: **an activity is paid
 * at the door, before the first beat.** `book` quotes the price and refuses a
 * purse that cannot cover it; it hands back a session that is not yet paid.
 * Nothing here moves money: the caller takes the price through the wallet and
 * only then calls `markPaid`. An unpaid session never starts, never moves a
 * need and never pays a prize.
 *
 * Nothing completes at once. A session is a run of beats on the sim clock,
 * each at one prop with one animation, and it ends when the last beat ends
 * (or, for a jump, when the raccoon lands). Pure: the same clock, needs, purse
 * and seed give the same session and the same grade on every device.
 */

import {
  ACTIVITY,
  NEED_KEYS,
  activityById,
  activityMinutes,
  activityVenue,
  type ActivityBeat,
  type ActivityDef,
  type ActivityGrade,
  type ActivityId,
  type ActivityRefusalId,
  type NeedKey,
  type SkillId,
} from '@roomate/content';
import type { SimClock } from '../clock/clock.js';
import { nextRandom, type RngState } from '../core/rng.js';
import type { Needs } from '../needs/needs.js';
import { simMinute } from '../hospital/care.js';
import { levelIn, type SkillBook } from './skill.js';

const MINUTES_PER_DAY = 1440;

/** One booking at one activity. Times are whole sim minutes since day one began. */
export interface ActivitySession {
  readonly activityId: ActivityId;
  /** The press that booked it. A repeat of the same press books nothing more. */
  readonly requestId: string;
  readonly bookedAt: number;
  /** The first beat begins here: now for a walk-up, the slot for a booked one. */
  readonly startsAt: number;
  /** The last beat ends here. A jump runs until it lands instead. */
  readonly endsAt: number;
  /** When it ended other than on time: left early, or landed. Null while it has not. */
  readonly endedAt: number | null;
  /** True when it ended because the player walked out before the end. */
  readonly early: boolean;
  /** What the door charged, fixed at booking. */
  readonly priceMinor: number;
  /** Set only once the wallet has taken the price. Free sessions are paid at booking. */
  readonly paid: boolean;
  readonly settled: boolean;
}

export type SessionStage = 'unpaid' | 'booked' | 'active' | 'finished' | 'settled';

function defOf(session: ActivitySession): ActivityDef | undefined {
  return activityById(session.activityId);
}

/** Where a session is at, at a given sim minute. */
export function sessionStage(session: ActivitySession, now: number): SessionStage {
  if (session.settled) return 'settled';
  if (!session.paid) return 'unpaid';
  if (session.endedAt !== null && now >= session.endedAt) return 'finished';
  if (now < session.startsAt) return 'booked';
  /* A jump is over when it lands, however long the canopy ride took. */
  if (defOf(session)?.experience === 'parachute') return 'active';
  return now >= session.endsAt ? 'finished' : 'active';
}

/** Whether the venue's doors are open at a minute of the day. */
export function venueOpenAt(activity: ActivityDef, minuteOfDay: number): boolean {
  const hours = activityVenue(activity.venue)?.hours ?? null;
  if (hours === null) return true;
  const m = ((minuteOfDay % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
  return m >= hours.opens && m < hours.closes;
}

/**
 * When the next session of an activity can start, at or after `now`, today.
 * A walk-up starts now if the doors are open and it finishes before they shut;
 * a slotted one starts at the next slot that does. Null when there is none
 * left today.
 */
export function nextStart(activity: ActivityDef, now: number): number | null {
  const length = activityMinutes(activity);
  const dayStart = now - (((now % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY);
  const hours = activityVenue(activity.venue)?.hours ?? null;
  const fits = (start: number): boolean => {
    const m = start - dayStart;
    if (!venueOpenAt(activity, m)) return false;
    return hours === null || m + length <= hours.closes;
  };
  if (activity.slot.kind === 'walk-up') return fits(now) ? now : null;
  for (let t = activity.slot.from; t <= activity.slot.until; t += activity.slot.minutes) {
    const start = dayStart + t;
    if (start >= now && fits(start)) return start;
  }
  return null;
}

export interface BookInput {
  readonly activityId: string;
  readonly requestId: string;
  readonly now: SimClock;
  readonly needs: Needs;
  readonly purseMinor: number;
  readonly skills: SkillBook;
  /** The session already held, if there is one. */
  readonly current: ActivitySession | null;
  /** Seats already taken in the slot this booking would land in. */
  readonly takenSeats: number;
  /** Storm or rough sea: outdoor activities are refused. */
  readonly storm: boolean;
}

export type BookResult =
  | {
      readonly ok: true;
      readonly session: ActivitySession;
      /** What the caller must take through the wallet before calling `markPaid`. */
      readonly chargeMinor: number;
    }
  | { readonly ok: false; readonly reason: ActivityRefusalId };

/**
 * Ask at the desk.
 *
 * Refused, in this order: an activity that does not exist; a session already
 * held and not yet settled; a skill the activity needs and the raccoon lacks;
 * an outdoor activity in a storm; no session left today (closed); a full
 * slot; a raccoon too tired to do it; a purse that cannot cover the price.
 */
export function bookActivity(input: BookInput): BookResult {
  const activity = activityById(input.activityId);
  if (activity === undefined) return { ok: false, reason: 'unknown-activity' };
  const now = simMinute(input.now);
  if (input.current !== null && sessionStage(input.current, now) !== 'settled') {
    return { ok: false, reason: 'already-in' };
  }
  if (
    activity.requires !== null &&
    levelIn(input.skills, activity.requires.skill) < activity.requires.level
  ) {
    return { ok: false, reason: 'needs-skill' };
  }
  if (activity.outdoor && input.storm) return { ok: false, reason: 'weather' };
  const startsAt = nextStart(activity, now);
  if (startsAt === null) return { ok: false, reason: 'closed' };
  if (input.takenSeats >= activity.seats) return { ok: false, reason: 'full' };
  if (input.needs.energy < activity.minEnergy) return { ok: false, reason: 'too-tired' };
  if (activity.priceMinor > Math.max(0, input.purseMinor)) return { ok: false, reason: 'short' };
  return {
    ok: true,
    chargeMinor: activity.priceMinor,
    session: {
      activityId: activity.id,
      requestId: input.requestId,
      bookedAt: now,
      startsAt,
      endsAt: startsAt + activityMinutes(activity),
      endedAt: null,
      early: false,
      priceMinor: activity.priceMinor,
      paid: activity.priceMinor === 0,
      settled: false,
    },
  };
}

/** The wallet took the money: the session is the player's. Call only after a debit succeeded. */
export function markPaid(session: ActivitySession): ActivitySession {
  return session.paid ? session : { ...session, paid: true };
}

export interface BeatNow {
  readonly beat: ActivityBeat;
  readonly index: number;
  /** How far through this beat, 0 to 1. */
  readonly progress: number;
}

/** The beat being performed at a minute, or null when the session is not active. */
export function currentBeat(session: ActivitySession, now: number): BeatNow | null {
  if (sessionStage(session, now) !== 'active') return null;
  const activity = defOf(session);
  if (activity === undefined) return null;
  let from = session.startsAt;
  for (let index = 0; index < activity.beats.length; index += 1) {
    const beat = activity.beats[index];
    if (beat === undefined) break;
    const to = from + beat.minutes;
    if (now < to) return { beat, index, progress: (now - from) / beat.minutes };
    from = to;
  }
  /* A jump past its planned length is still under canopy: hold the last airborne beat. */
  const last = activity.beats[activity.beats.length - 1];
  return last === undefined ? null : { beat: last, index: activity.beats.length - 1, progress: 1 };
}

/** How far through the whole session, 0 to 1. */
export function sessionProgress(session: ActivitySession, now: number): number {
  const stage = sessionStage(session, now);
  if (stage === 'unpaid' || stage === 'booked') return 0;
  if (stage === 'finished' || stage === 'settled') return 1;
  const span = session.endsAt - session.startsAt;
  return span <= 0 ? 1 : Math.min(1, Math.max(0, (now - session.startsAt) / span));
}

/** Sim minutes until the next thing: the start, or the end. */
export function sessionMinutesLeft(session: ActivitySession, now: number): number {
  const stage = sessionStage(session, now);
  if (stage === 'booked') return session.startsAt - now;
  if (stage === 'active') return Math.max(0, session.endsAt - now);
  return 0;
}

/**
 * What a timed session did for the needs between two sim minutes: the
 * activity's whole effect, spread evenly over its beats. Nothing for an
 * unpaid, settled or not-yet-started session. A jump's effect arrives in one
 * piece at the landing, in `settleActivity`.
 */
export function activityGain(
  session: ActivitySession,
  fromMinute: number,
  toMinute: number,
): Partial<Record<NeedKey, number>> {
  if (!session.paid || session.settled) return {};
  const activity = defOf(session);
  if (activity === undefined || activity.experience !== 'timed') return {};
  const stop =
    session.endedAt === null ? session.endsAt : Math.min(session.endsAt, session.endedAt);
  const start = Math.max(fromMinute, session.startsAt);
  const end = Math.min(toMinute, stop);
  const minutes = end - start;
  const length = session.endsAt - session.startsAt;
  if (minutes <= 0 || length <= 0) return {};
  const share = minutes / length;
  const out: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const whole = activity.needs[key] ?? 0;
    if (whole !== 0) out[key] = whole * share;
  }
  return out;
}

/** Whether one grade is at least another. */
export function gradeAtLeast(grade: ActivityGrade, floor: ActivityGrade): boolean {
  return ACTIVITY.gradeOrder.indexOf(grade) >= ACTIVITY.gradeOrder.indexOf(floor);
}

/** The grade a roll and a skill level make. */
export function gradeFor(roll: number, level: number): ActivityGrade {
  const score = roll + level * ACTIVITY.grade.perLevel;
  if (score >= ACTIVITY.grade.great) return 'great';
  if (score < ACTIVITY.grade.rough) return 'rough';
  return 'decent';
}

export interface ActivitySettleInput {
  readonly session: ActivitySession;
  readonly now: number;
  readonly rng: RngState;
  readonly skills: SkillBook;
  /** A jump's grade, from its landing. Required for a jump, ignored otherwise. */
  readonly landing: ActivityGrade | null;
}

export interface ActivityReward {
  readonly grade: ActivityGrade;
  /** The finish bonus, scaled by the grade; for a jump, the whole effect too. */
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  readonly skill: SkillId | null;
  readonly practice: number;
  /** A house prize the caller credits through the wallet, then announces. Zero is none. */
  readonly prizeMinor: number;
}

export type ActivitySettleResult =
  | {
      readonly ok: true;
      readonly session: ActivitySession;
      readonly reward: ActivityReward;
      readonly rng: RngState;
    }
  | { readonly ok: false; readonly reason: ActivityRefusalId };

/**
 * Collect what a finished session earned. Only once finished, and only once.
 * The grade is the seed's and the skill's for a timed session, the landing's
 * for a jump. Nothing moves money: the prize is a number the caller credits.
 */
export function settleActivity(input: ActivitySettleInput): ActivitySettleResult {
  const { session, now } = input;
  const stage = sessionStage(session, now);
  if (stage === 'settled') return { ok: false, reason: 'nothing-owed' };
  if (stage === 'unpaid') return { ok: false, reason: 'unpaid' };
  if (stage !== 'finished') return { ok: false, reason: 'not-finished' };
  const activity = defOf(session);
  if (activity === undefined) return { ok: false, reason: 'unknown-activity' };

  let rng = input.rng;
  let grade: ActivityGrade;
  if (activity.experience === 'parachute') {
    if (input.landing === null) return { ok: false, reason: 'not-finished' };
    grade = input.landing;
  } else {
    const roll = nextRandom(rng);
    rng = roll.state;
    const level = activity.skill === null ? 0 : levelIn(input.skills, activity.skill);
    grade = gradeFor(roll.value, level);
  }

  const factor = ACTIVITY.gradeFactor[grade];
  const needDeltas: Partial<Record<NeedKey, number>> = {};
  for (const key of NEED_KEYS) {
    const bonus = (activity.finishBonus[key] ?? 0) * factor;
    const whole = activity.experience === 'parachute' ? (activity.needs[key] ?? 0) : 0;
    if (bonus + whole !== 0) needDeltas[key] = bonus + whole;
  }
  const prizeMinor =
    activity.prize !== null && gradeAtLeast(grade, activity.prize.on) ? activity.prize.minor : 0;
  return {
    ok: true,
    rng,
    session: { ...session, settled: true },
    reward: {
      grade,
      needDeltas,
      skill: activity.skill,
      practice: activity.skill === null ? 0 : Math.round(activity.practice * factor),
      prizeMinor,
    },
  };
}

/** The raccoon touched down: the jump session is finished at this minute. */
export function landSession(session: ActivitySession, now: number): ActivitySession {
  if (session.endedAt !== null) return session;
  return { ...session, endedAt: Math.max(now, session.startsAt) };
}

export type LeaveResult =
  | {
      readonly ok: true;
      /** What is left of the session: null when it is gone. */
      readonly session: ActivitySession | null;
      /** Money the caller gives back through the wallet, then announces. */
      readonly refundMinor: number;
      readonly way: 'free' | 'cancelled' | 'left-early';
    }
  | { readonly ok: false; readonly reason: ActivityRefusalId };

/**
 * Walking out. Before the start, the booking is cancelled, with the money
 * back where the venue gives it. During, the session ends early: what was
 * gained so far stays, the finish bonus and any prize are forfeit, nothing is
 * refunded, and there is nothing to collect. A jump cannot be left once the
 * plane is up. A finished session is collected first.
 */
export function leaveActivity(
  session: ActivitySession | null,
  now: number,
  airborne: boolean,
): LeaveResult {
  if (session === null) return { ok: true, session: null, refundMinor: 0, way: 'free' };
  const stage = sessionStage(session, now);
  if (stage === 'settled') return { ok: true, session: null, refundMinor: 0, way: 'free' };
  if (stage === 'finished') return { ok: false, reason: 'not-finished' };
  if (stage === 'unpaid') return { ok: true, session: null, refundMinor: 0, way: 'cancelled' };
  const activity = defOf(session);
  if (stage === 'booked') {
    const refund = activity?.refundBeforeStart === true ? session.priceMinor : 0;
    return { ok: true, session: null, refundMinor: refund, way: 'cancelled' };
  }
  if (airborne) return { ok: false, reason: 'airborne' };
  return {
    ok: true,
    session: { ...session, endedAt: now, early: true, settled: true },
    refundMinor: 0,
    way: 'left-early',
  };
}

/**
 * A session read back against a clock that went backwards (a reload starts
 * the clock over) keeps its place: every time on it moves back by the same
 * amount. Null when nothing needs moving.
 */
export function rebaseSession(session: ActivitySession, now: number): ActivitySession | null {
  if (session.settled || now >= session.bookedAt) return null;
  const shift = now - session.bookedAt;
  return {
    ...session,
    bookedAt: now,
    startsAt: session.startsAt + shift,
    endsAt: session.endsAt + shift,
    endedAt: session.endedAt === null ? null : session.endedAt + shift,
  };
}
