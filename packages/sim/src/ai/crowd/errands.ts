/**
 * What happens on the way: how a walk is actually walked.
 *
 * A routine says a person leaves one door at this minute and is at the next
 * one by that minute. Until now the walk between them was a straight
 * division — distance over time — so everybody covered their route at one
 * unchanging speed from door to door. Measured over the whole district at
 * one in the afternoon: of 259 people walking, **227 never changed speed
 * once**. That is the founder's word, *stiff*, as a number.
 *
 * This file is the walk itself, as a short list of legs: move this far, hold
 * here for this long and for this reason, move on. A hold is why somebody is
 * standing still, because `docs/FEEL.md` is clear that stillness with a
 * reason reads as alive and stillness without one reads as broken.
 *
 * Two properties matter more than any of the behaviour:
 *
 * - **It is built once.** The plan is a function of who you are and which
 *   leg of your day this is, and it is built in `buildDayPlan` and kept on
 *   the span. At the tick it costs a walk down a list of at most about
 *   twenty legs, which is what the middle tier could already afford.
 * - **It is a position, not a step.** `walkAt` answers in metres along the
 *   path from the minute alone, so a person a hundred metres off still
 *   costs nothing, two machines on the same seed still agree, and the speed
 *   handed to the renderer is the real derivative of the position rather
 *   than a number alongside it. A walk cycle that does not match the ground
 *   it covers is a skate, and this is how it is avoided.
 *
 * The same person stops at the same corner on the way to work every day, and
 * that is deliberate: it keeps the plan free of the clock, and it is true of
 * people.
 *
 * Pure: seeded RNG, no clock, no `Math.random`, no timer.
 */

import { CLOCK, CROWD_MOTION, PAUSE_REASONS, type PauseReason } from '@roomate/content';
import {
  createRng,
  nextRandom,
  pickWeighted,
  seedFromString,
  type RngState,
} from '../../core/rng.js';
import { distanceBetween } from './ground.js';
import type { Point } from '../navigate.js';

/** Sim minutes a walk of this many metres takes at this pace in metres a second. */
function minutesFor(metres: number, metresPerSecond: number): number {
  return (metres / metresPerSecond) * (60 / CLOCK.secondsPerSimHour);
}

/** Metres a second, from metres covered over a number of sim minutes. */
function paceOver(metres: number, minutes: number): number {
  if (minutes <= 0) return 0;
  return (metres / minutes) * (60 / CLOCK.secondsPerSimHour);
}

/**
 * One leg of a walk: a stretch covered, or a stretch of standing.
 *
 * `toMetres` below `fromMetres` is somebody who has changed their mind and
 * is walking back the way they came.
 */
export interface WalkLeg {
  readonly minutes: number;
  readonly fromMetres: number;
  readonly toMetres: number;
  /** Null while moving; why they are standing when they are not. */
  readonly reason: PauseReason | null;
}

export interface WalkPlan {
  readonly legs: readonly WalkLeg[];
  /** Sim minutes the legs add up to: the span's own walking window. */
  readonly minutes: number;
}

/** A walk with nothing on it: used where there is no route to walk. */
export function emptyWalkPlan(): WalkPlan {
  return { legs: [], minutes: 0 };
}

export interface WalkAt {
  /** Metres along the path. */
  readonly metres: number;
  /** Metres a second, as really covered. Zero while standing. */
  readonly speedMetresPerSecond: number;
  /** Why they are standing, or null because they are not. */
  readonly reason: PauseReason | null;
  /** True while walking back the way they came. */
  readonly backwards: boolean;
}

/**
 * Where a walk has got to, this many sim minutes into it.
 *
 * A walk down the legs rather than a search, because a plan holds about
 * twenty of them and a loop with no allocation beats a binary search with
 * one at this size. Past the end of the plan they are at the end of the
 * path, standing.
 */
export function walkAt(plan: WalkPlan, intoMinutes: number): WalkAt {
  const last = plan.legs[plan.legs.length - 1];
  if (last === undefined) {
    return { metres: 0, speedMetresPerSecond: 0, reason: null, backwards: false };
  }
  let left = Math.max(0, intoMinutes);
  for (const leg of plan.legs) {
    if (left > leg.minutes) {
      left -= leg.minutes;
      continue;
    }
    if (leg.reason !== null || leg.minutes <= 0) {
      return {
        metres: leg.fromMetres,
        speedMetresPerSecond: 0,
        reason: leg.reason,
        backwards: false,
      };
    }
    const through = left / leg.minutes;
    const span = leg.toMetres - leg.fromMetres;
    return {
      metres: leg.fromMetres + span * through,
      speedMetresPerSecond: paceOver(Math.abs(span), leg.minutes),
      reason: null,
      backwards: span < 0,
    };
  }
  return {
    metres: last.toMetres,
    speedMetresPerSecond: 0,
    /* Arrived, with time to spare: standing at the door, waiting. */
    reason: 'waiting',
    backwards: false,
  };
}

/** The metre marks of a path's own corners: where a person has reason to stop. */
function cornersOf(path: readonly Point[], length: number): readonly number[] {
  const out: number[] = [];
  let walked = 0;
  for (let i = 1; i < path.length - 1; i += 1) {
    const from = path[i - 1];
    const to = path[i];
    if (from === undefined || to === undefined) continue;
    walked += distanceBetween(from, to);
    /* Not on the doorstep at either end: a stop there is an arrival. */
    if (walked > length * 0.12 && walked < length * 0.88) out.push(walked);
  }
  return out;
}

interface Hold {
  readonly metres: number;
  readonly reason: PauseReason;
  minutes: number;
}

/** Which of a path's corners this person stops at, in order along the path. */
function holdsFor(
  rngIn: RngState,
  corners: readonly number[],
  count: number,
  length: number,
): { holds: Hold[]; rng: RngState } {
  let rng = rngIn;
  /*
   * A corner first, because that is where somebody has something to look
   * at; a share of the way along when the path has no corners to offer.
   * Choosing from the corners rather than from the whole length is what
   * makes two people stop in the same place, which is what makes a knot of
   * two or three on an empty pavement rather than two people stopped
   * fifteen metres apart.
   */
  const places: number[] = [...corners];
  for (let i = 1; places.length < count && i <= count; i += 1) {
    places.push((length * i) / (count + 1));
  }
  const taken: number[] = [];
  for (let i = 0; i < count && places.length > 0; i += 1) {
    const roll = nextRandom(rng);
    rng = roll.state;
    const at = Math.min(places.length - 1, Math.floor(roll.value * places.length));
    const place = places[at];
    places.splice(at, 1);
    if (place !== undefined) taken.push(place);
  }
  taken.sort((a, b) => a - b);

  const holds: Hold[] = [];
  for (const metres of taken) {
    const pick = pickWeighted(rng, PAUSE_REASONS, (reason) => CROWD_MOTION.pause.weights[reason]);
    rng = pick.state;
    const roll = nextRandom(rng);
    rng = roll.state;
    const { minMinutes, maxMinutes } = CROWD_MOTION.pause;
    holds.push({
      metres,
      reason: pick.value ?? 'checking',
      minutes: minMinutes + (maxMinutes - minMinutes) * roll.value,
    });
  }
  return { holds, rng };
}

/** A move from one metre mark to another, before it is cut into tempo legs. */
interface Move {
  readonly from: number;
  readonly to: number;
}

/**
 * The moves and holds of a walk, in order, before any time is put on them.
 *
 * The turn-back is an excursion inside a move: forward to the mark, back a
 * few paces, forward again. It is the one piece of this that reads as a
 * fault when it is common and as a person when it is rare.
 */
function shapeOf(
  holds: readonly Hold[],
  length: number,
  turnBackAt: number | null,
): readonly (Move | Hold)[] {
  const out: (Move | Hold)[] = [];
  let at = 0;
  for (const hold of holds) {
    out.push({ from: at, to: hold.metres });
    out.push(hold);
    at = hold.metres;
  }
  if (turnBackAt !== null && turnBackAt > at && turnBackAt < length) {
    const back = Math.max(0, turnBackAt - CROWD_MOTION.turnBack.metres);
    out.push({ from: at, to: turnBackAt });
    out.push({ from: turnBackAt, to: back });
    out.push({ from: back, to: turnBackAt });
    at = turnBackAt;
  }
  out.push({ from: at, to: length });
  return out;
}

function isHold(step: Move | Hold): step is Hold {
  return 'reason' in step;
}

/**
 * A walk, planned.
 *
 * `windowMinutes` is what the routine allows between setting off and
 * arriving, and the plan always fills exactly that: a stop is paid for out
 * of the same window, which is why somebody who stopped to look in a window
 * then gets on with it. Stops are shortened — and dropped — until the
 * walking that is left stays under `CROWD_MOTION.maxPaceMetresPerSecond`,
 * because a catch-up faster than that is a run, and nobody on this street is
 * running.
 */
export function planWalk(
  citizenId: string,
  spanIndex: number,
  path: readonly Point[],
  length: number,
  windowMinutes: number,
): WalkPlan {
  const plain: WalkPlan = {
    legs: [{ minutes: windowMinutes, fromMetres: 0, toMetres: length, reason: null }],
    minutes: windowMinutes,
  };
  if (length <= 0 || windowMinutes <= 0) return plain;

  let rng: RngState = createRng(seedFromString(`${citizenId}:walk:${spanIndex}`));
  const counts = CROWD_MOTION.pauseCountWeights;
  const countPick = pickWeighted(
    rng,
    counts.map((_, index) => index),
    (index) => counts[index] ?? 0,
  );
  rng = countPick.state;

  const corners = cornersOf(path, length);
  const chosen = holdsFor(rng, corners, countPick.value ?? 0, length);
  rng = chosen.rng;
  const holds = chosen.holds;

  const turnRoll = nextRandom(rng);
  rng = turnRoll.state;
  const whereRoll = nextRandom(rng);
  rng = whereRoll.state;
  const canTurnBack =
    turnRoll.value < CROWD_MOTION.turnBack.chance && length >= CROWD_MOTION.turnBack.minRouteMetres;
  const turnBackAt = canTurnBack ? length * (0.35 + 0.3 * whereRoll.value) : null;

  const earlyRoll = nextRandom(rng);
  rng = earlyRoll.state;
  const earlyShareRoll = nextRandom(rng);
  rng = earlyShareRoll.state;
  const earlyShare =
    earlyRoll.value < CROWD_MOTION.early.chance
      ? CROWD_MOTION.early.maxShare * earlyShareRoll.value
      : 0;

  const phaseRoll = nextRandom(rng);
  const tempoPhase = phaseRoll.value * Math.PI * 2;

  const shape = shapeOf(holds, length, turnBackAt);
  const covered = shape.reduce(
    (total, step) => (isHold(step) ? total : total + Math.abs(step.to - step.from)),
    0,
  );

  /*
   * The time budget, in one place.
   *
   * `moving` is what is left of the window after the stops and the early
   * arrival; it can never fall below what the route needs at the fastest
   * anybody walks, so the stops give way to the walking rather than the
   * other way round. A route whose own window is already tighter than that
   * keeps every minute of it: the routine is the authority on when somebody
   * is due.
   */
  const leastMoving = Math.min(
    windowMinutes,
    minutesFor(covered, CROWD_MOTION.maxPaceMetresPerSecond),
  );
  const wantedHolds = holds.reduce((total, hold) => total + hold.minutes, 0);
  const cappedHolds = Math.min(wantedHolds, windowMinutes * CROWD_MOTION.maxPauseShare);
  let earlyMinutes = windowMinutes * earlyShare;
  const holdMinutes = Math.min(
    cappedHolds,
    Math.max(0, windowMinutes - leastMoving - earlyMinutes),
  );
  if (windowMinutes - holdMinutes - earlyMinutes < leastMoving) {
    earlyMinutes = Math.max(0, windowMinutes - leastMoving - holdMinutes);
  }
  const scale = wantedHolds > 0 ? holdMinutes / wantedHolds : 0;
  for (const hold of holds) hold.minutes *= scale;
  const moving = Math.max(0, windowMinutes - holdMinutes - earlyMinutes);
  if (moving <= 0) return plain;

  /*
   * Tempo: every move is cut into legs of its own and the time spread over
   * them by a sine of this person's own phase, so a walk speeds up and
   * slows down over its length instead of holding one number. The weight is
   * a weight on *time*, so a heavier leg is a slower one.
   */
  /*
   * The swing has to leave the brisk leg of the walk under the cap, so it
   * is as much as the leg's own pace can afford and no more. Which is also
   * the truth of it: somebody with time in hand varies their pace over a
   * walk, and somebody who is late walks flat out and evenly.
   */
  const swing = Math.max(
    0,
    Math.min(
      CROWD_MOTION.tempo.swing,
      CROWD_MOTION.maxPaceMetresPerSecond / paceOver(covered, moving) - 1,
    ),
  );
  const legsPerMove = Math.max(1, CROWD_MOTION.tempo.legs);
  const pieces: { from: number; to: number; weight: number }[] = [];
  const legs: WalkLeg[] = [];
  let piece = 0;
  for (const step of shape) {
    if (isHold(step)) continue;
    for (let k = 0; k < legsPerMove; k += 1) {
      const a = step.from + ((step.to - step.from) * k) / legsPerMove;
      const b = step.from + ((step.to - step.from) * (k + 1)) / legsPerMove;
      const turn = (piece / legsPerMove) * Math.PI * 2 + tempoPhase;
      pieces.push({
        from: a,
        to: b,
        weight: Math.abs(b - a) * (1 + swing * Math.sin(turn)),
      });
      piece += 1;
    }
  }
  const totalWeight = pieces.reduce((total, p) => total + p.weight, 0);
  if (totalWeight <= 0) return plain;

  let cursor = 0;
  for (const step of shape) {
    if (isHold(step)) {
      if (step.minutes > 0) {
        legs.push({
          minutes: step.minutes,
          fromMetres: step.metres,
          toMetres: step.metres,
          reason: step.reason,
        });
      }
      continue;
    }
    for (let k = 0; k < legsPerMove; k += 1) {
      const p = pieces[cursor];
      cursor += 1;
      if (p === undefined) continue;
      legs.push({
        minutes: (moving * p.weight) / totalWeight,
        fromMetres: p.from,
        toMetres: p.to,
        reason: null,
      });
    }
  }
  if (earlyMinutes > 0) {
    legs.push({
      minutes: earlyMinutes,
      fromMetres: length,
      toMetres: length,
      reason: 'waiting',
    });
  }
  return { legs, minutes: windowMinutes };
}
