/**
 * The rules of a shift: whether you may work it, when, and what it pays.
 *
 * `packages/content/src/work` holds the sites, the hours, the pay and the
 * beats. This file is every rule over them, and it is pure: no clock is
 * read, no random number is drawn outside the seeded generator, and nothing
 * here knows that a screen exists.
 *
 * **Pay is resolved here and nowhere else.** A client sends an intent — "I
 * worked this shift, these were my answers, this is when I arrived" — and
 * these functions say what it was worth, out of the job's own data. A rate
 * or a multiplier never travels on a message from a client, because a client
 * that reports its own earnings is a client that pays itself. That is a
 * standing ruling, written up in `docs/DECISIONS.md`.
 *
 * Money is integers in minor units all the way through. Every share is a
 * whole percentage applied with `Math.round(amount * pct / 100)`, so nothing
 * ever lands on a fraction of a Coin.
 */

import {
  BEATS,
  BEAT_POINTS,
  COIN_MINOR,
  WORK,
  type BeatDef,
  type BeatGrade,
  type HeldDocument,
  type OddJobDef,
  type ShiftDef,
} from '@roomate/content';
import { createRng, nextInt, seedFromString, type RngState } from '../core/rng.js';
import { standingAt, type Standing } from './standing.js';
import { allowed } from '../profile/papers.js';
import type { SimClock } from '../clock/clock.js';

/** Why work was refused. The screen turns each of these into a sentence. */
export type WorkRefusalId =
  'no-paper' | 'no-level' | 'not-here' | 'not-open' | 'gone' | 'already-done' | 'day-full';

/** Where a shift stands right now, against the hour of the day. */
export type ShiftStanding =
  /** Not open yet today. */
  | 'soon'
  /** Open, and you are on time. */
  | 'open'
  /** Open, and you are late: it pays less and says so. */
  | 'late'
  /** This hour's call has gone. The next one is on the hour. */
  | 'gone'
  /** Shut for the day. */
  | 'shut';

/** What the player must be and hold for the offer to stand. */
export interface WorkStanding {
  readonly clock: SimClock;
  /** The place id the player is standing in. */
  readonly place: string;
  readonly papers: readonly HeldDocument[];
  /** The level `levelFor(xp)` gives. One progression curve, not two. */
  readonly level: number;
  /** Job ids already finished on `clock.day`. */
  readonly doneToday: readonly string[];
  /** Proper shifts finished today, across every site. */
  readonly shiftsToday: number;
  /** Odd jobs finished today. */
  readonly oddToday: number;
}

export type WorkOffer =
  { readonly ok: true } | { readonly ok: false; readonly refusal: WorkRefusalId };

const MINUTES_PER_HOUR = 60;

/** The hour of the day, 0 to 23, from a sim clock. */
function hourOf(clock: SimClock): number {
  return Math.floor(clock.minuteOfDay / MINUTES_PER_HOUR) % 24;
}

/** Minutes past the hour. A shift is called on the hour, every hour it runs. */
function minuteOfHour(clock: SimClock): number {
  return Math.floor(clock.minuteOfDay) % MINUTES_PER_HOUR;
}

/**
 * Where a shift stands at a given moment.
 *
 * A shift is called on the hour, every hour between `opensHour` and
 * `closesHour`. Turn up in the first ten minutes and you are on time; up to
 * forty-five and you are late and paid less; after that this hour's call has
 * gone and the next one is on the hour — unless there is no next one today,
 * which is the one way a shift can be missed outright.
 */
export function shiftStanding(shift: ShiftDef, clock: SimClock): ShiftStanding {
  const hour = hourOf(clock);
  if (hour < shift.opensHour) return 'soon';
  if (hour >= shift.closesHour) return 'shut';
  const past = minuteOfHour(clock);
  if (past <= WORK.lateGraceMinutes) return 'open';
  if (past <= WORK.lateCutoffMinutes) return 'late';
  return hour + 1 < shift.closesHour ? 'gone' : 'shut';
}

/** How late the raccoon is, in minutes. Nought when they are on time. */
export function minutesLate(shift: ShiftDef, clock: SimClock): number {
  return shiftStanding(shift, clock) === 'late' ? minuteOfHour(clock) : 0;
}

/**
 * When the next call at this site is, as a minute of the day.
 *
 * The board shows it rather than leaving a player to work out why the button
 * is off. Undefined once the site is shut for the day.
 */
export function nextCallMinute(shift: ShiftDef, clock: SimClock): number | undefined {
  const hour = hourOf(clock);
  if (hour < shift.opensHour) return shift.opensHour * MINUTES_PER_HOUR;
  if (hour >= shift.closesHour) return undefined;
  if (minuteOfHour(clock) <= WORK.lateCutoffMinutes) return hour * MINUTES_PER_HOUR;
  const next = hour + 1;
  return next < shift.closesHour ? next * MINUTES_PER_HOUR : undefined;
}

/** The papers and the level, which are the same question for both kinds. */
function qualified(
  needs: ShiftDef['needs'],
  needsLevel: number | undefined,
  standing: WorkStanding,
): WorkOffer {
  if (needs !== undefined && !allowed(standing.papers, needs, standing.clock.day)) {
    return { ok: false, refusal: 'no-paper' };
  }
  if (needsLevel !== undefined && standing.level < needsLevel) {
    return { ok: false, refusal: 'no-level' };
  }
  return { ok: true };
}

/**
 * Whether this shift may be started.
 *
 * The order of the checks is the order a player would ask them in: have I
 * the paper, am I good enough, am I there, is it open, have I already done
 * it, and have I done enough for one day.
 */
export function canTakeShift(shift: ShiftDef, standing: WorkStanding): WorkOffer {
  const papers = qualified(shift.needs, shift.needsLevel, standing);
  if (!papers.ok) return papers;
  if (standing.place !== shift.placeId) return { ok: false, refusal: 'not-here' };
  const where = shiftStanding(shift, standing.clock);
  if (where === 'soon' || where === 'shut') return { ok: false, refusal: 'not-open' };
  if (where === 'gone') return { ok: false, refusal: 'gone' };
  if (standing.doneToday.includes(shift.id)) return { ok: false, refusal: 'already-done' };
  if (standing.shiftsToday >= WORK.shiftsPerDay) return { ok: false, refusal: 'day-full' };
  return { ok: true };
}

/** Whether this odd job may be taken on. No paperwork, ever. */
export function canTakeOddJob(job: OddJobDef, standing: WorkStanding): WorkOffer {
  if (standing.place !== job.placeId) return { ok: false, refusal: 'not-here' };
  if (standing.doneToday.includes(job.id)) return { ok: false, refusal: 'already-done' };
  if (standing.oddToday >= WORK.oddJobsPerDay) return { ok: false, refusal: 'day-full' };
  return { ok: true };
}

/**
 * What a shift pays someone with this many shifts behind them here, on time
 * and off the Roster: the figure a rank is worth.
 */
export function wageAt(shift: ShiftDef, shiftsHere: number): number {
  return payForShift(shift, {
    minutesLate: 0,
    grades: [],
    rostered: false,
    played: true,
    shiftsHere,
  }).payMinor;
}

/**
 * What a played shift's dice are thrown from: the same shift on the same day
 * is the same three vans. A seed and nothing else. It is not an id to pay on:
 * a player who starts again is on day one twice.
 */
export function shiftSeed(shiftId: string, day: number): string {
  return `${shiftId}:${String(day)}`;
}

/* ------------------------------------------------------------------ beats */

/**
 * The beats of one shift, in the order they come.
 *
 * Every beat of the trade is used; what the seed decides is the order, so
 * the same shift twice does not read as a script. Seeded from the job and
 * the day, which means the server and the client work out the same run from
 * the same two numbers and no order has to travel between them.
 */
export function beatsForShift(shift: ShiftDef, day: number): readonly BeatDef[] {
  const pool = [...(BEATS[shift.kind] ?? [])];
  let rng: RngState = createRng(seedFromString(`${shift.id}:${String(day)}`));
  const order: BeatDef[] = [];
  while (pool.length > 0) {
    const roll = nextInt(rng, pool.length);
    rng = roll.state;
    const [taken] = pool.splice(roll.value, 1);
    if (taken !== undefined) order.push(taken);
  }
  return order;
}

/** What a run of answers scored, and what it could have scored. */
export interface Quality {
  readonly points: number;
  readonly outOf: number;
  /** Nought to one. */
  readonly fraction: number;
  /** The one word the payslip uses for how it went. */
  readonly grade: BeatGrade;
}

/**
 * Score a run of answers.
 *
 * `outOf` comes from the number of beats actually answered rather than from
 * a constant, so a shift that is one beat longer scores out of one beat more
 * without this function changing.
 */
export function qualityOf(grades: readonly BeatGrade[]): Quality {
  const outOf = grades.length * BEAT_POINTS.good;
  const points = grades.reduce((sum, grade) => sum + BEAT_POINTS[grade], 0);
  const fraction = outOf === 0 ? 0 : points / outOf;
  const grade: BeatGrade = fraction >= 0.75 ? 'good' : fraction >= 0.4 ? 'fine' : 'poor';
  return { points, outOf, fraction, grade };
}

/* -------------------------------------------------------------- the money */

/** How a shift actually went, as the server reads it. */
export interface WorkedShift {
  /** Minutes past the call. Nought is on time. */
  readonly minutesLate: number;
  /** One grade per beat answered, or per round played. */
  readonly grades: readonly BeatGrade[];
  /**
   * True when the shift was played as a game rather than answered on the card.
   *
   * The server cannot see a game being played, so nothing it scores may move
   * a coin or a point of experience: a played shift pays its listed wage and
   * its listed experience, however it went. Lateness, the Roster and standing
   * still count, because none of them comes from the play. The grades are
   * kept for the stamp on the slip and nothing else.
   */
  readonly played?: boolean;
  /** True when the player is on the Roster at this site. */
  readonly rostered: boolean;
  /**
   * Shifts already worked **at this site**, for standing.
   *
   * Left out on a first day, and left out by anything that does not keep
   * the tally — a missing count pays a first day's wage rather than
   * refusing, because a wage that cannot be worked out is a bug the player
   * should never see.
   */
  readonly shiftsHere?: number;
}

/**
 * A payslip: every step from the job's own rate to the coins in the Jar.
 *
 * Every line is shown to the player. A deduction the game does not explain
 * is a deduction the player thinks is a bug.
 */
export interface PaySlip {
  readonly baseMinor: number;
  /** The share lateness left, as a whole percentage. 100 when on time. */
  readonly latePct: number;
  /** The share the quality of the work set, 80 to 120. Always 100 for a played shift. */
  readonly qualityPct: number;
  /** The share being on the books added, 100 when not. */
  readonly rosterPct: number;
  /** The share standing at this site added, 100 on a first day. */
  readonly risePct: number;
  /** The rung that share came from, named as the employer says it. */
  readonly standing: Standing;
  readonly payMinor: number;
  readonly xp: number;
  readonly late: boolean;
  readonly minutesLate: number;
  readonly quality: Quality;
  /** Played as a game: how it went is a stamp, never part of the pay. */
  readonly played: boolean;
}

/** One share of an amount of money, in whole minor units. */
function share(amountMinor: number, pct: number): number {
  return Math.round((amountMinor * pct) / 100);
}

/**
 * Round a wage to a whole Coin.
 *
 * Every price in the game is a whole Coin and the Jar only ever shows whole
 * Coins, so a wage of a hundred and seventy-six and a bit would arrive as
 * part of a Coin the player can never see and never spend. Three shares
 * multiplied together land off a whole Coin often enough that this is a rule
 * and not a tidy-up: a payslip adds up to exactly what the Jar gains.
 */
function wholeCoins(amountMinor: number): number {
  return Math.round(amountMinor / COIN_MINOR) * COIN_MINOR;
}

/**
 * What a worked shift is worth.
 *
 * Base rate from the job, then lateness, then how it went, then the Roster.
 * Lateness first on purpose: an hour late is an hour late however well the
 * work was done, and applying it last would have let a perfect run cancel
 * most of the penalty.
 */
export function payForShift(shift: ShiftDef, worked: WorkedShift): PaySlip {
  const late = worked.minutesLate > WORK.lateGraceMinutes;
  const latePct = late ? WORK.latePayPct : 100;
  const quality = qualityOf(worked.grades);
  const span = WORK.qualityCeilingPct - WORK.qualityFloorPct;
  const played = worked.played === true;
  const qualityPct = played ? 100 : WORK.qualityFloorPct + Math.round(span * quality.fraction);
  const rosterPct = worked.rostered ? WORK.rosterBonusPct : 100;
  /* Standing is last, and on top of the Roster rather than inside it: the
     Roster is a promise to turn up, standing is the years you have put in,
     and an employer pays both. */
  const standing = standingAt(worked.shiftsHere ?? 0);

  const afterLate = share(shift.payMinor, latePct);
  const afterQuality = share(afterLate, qualityPct);
  const afterRoster = share(afterQuality, rosterPct);
  const payMinor = wholeCoins(share(afterRoster, standing.risePct));

  return {
    baseMinor: shift.payMinor,
    latePct,
    qualityPct,
    rosterPct,
    risePct: standing.risePct,
    standing,
    payMinor,
    xp: Math.max(1, Math.round((shift.xp * qualityPct) / 100)),
    late,
    minutesLate: worked.minutesLate,
    quality,
    played,
  };
}

/**
 * What an odd job is worth: the rate on the card, and nothing else.
 *
 * No lateness, because an odd job has no hour, and no quality, because it is
 * one errand. It returns a payslip all the same so the screen has one shape
 * of receipt to draw and the Trail one shape of line to write.
 */
export function payForOddJob(job: OddJobDef): PaySlip {
  return {
    baseMinor: job.payMinor,
    latePct: 100,
    qualityPct: 100,
    rosterPct: 100,
    /* An odd job is a stranger handing you a job. There is nobody there to
       know you, so there is no standing to pay. */
    risePct: 100,
    standing: standingAt(0),
    payMinor: job.payMinor,
    xp: job.xp,
    late: false,
    minutesLate: 0,
    quality: { points: 0, outOf: 0, fraction: 0, grade: 'fine' },
    played: false,
  };
}
