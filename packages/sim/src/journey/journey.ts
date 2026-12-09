/**
 * Your Journey: a run, read at a glance.
 *
 * The founder's card carries four things — how far through the lease you
 * are, the three meters, the aspiration you are chasing and how many
 * achievements you have passed. Not one of them is a new number: the clock
 * holds the day, `hudMeters` folds the five needs into the three the HUD
 * draws, and both the aspiration steps and the achievements are read off the
 * same Milepost counters the Den already keeps.
 *
 * That is the whole point of this file. It invents nothing and stores
 * nothing; it is a projection, so the card and the Den can never disagree
 * about what the player has done.
 */

import {
  JOURNEY_ACHIEVEMENT_IDS,
  LEASE,
  MILEPOSTS,
  type AspirationDef,
  type AspirationStepDef,
  type HudMeterKey,
  type MilepostDef,
} from '@roomate/content';
import { road, type RoadStop } from '../profile/progress.js';

/** Where a run has got to in its lease. */
export interface LeaseProgress {
  /** Day one is move-in day. Never past the lease. */
  readonly day: number;
  readonly total: number;
  /** Nought to one, for the bar under the day. */
  readonly fraction: number;
  /** Days left to run, nought on the last day. */
  readonly left: number;
}

export function leaseProgress(day: number, total: number = LEASE.days): LeaseProgress {
  const span = Math.max(1, Math.round(total));
  const at = Math.min(span, Math.max(1, Math.round(day)));
  return { day: at, total: span, fraction: at / span, left: span - at };
}

/** One rung of an aspiration, against the player's own counters. */
export interface AspirationStepProgress {
  readonly step: AspirationStepDef;
  readonly done: boolean;
  readonly have: number;
  /** Nought to one, for the bar under an unfinished rung. */
  readonly fraction: number;
}

export interface AspirationProgress {
  readonly def: AspirationDef;
  /** In the order they are written, not sorted: a ladder reads downwards. */
  readonly steps: readonly AspirationStepProgress[];
  readonly done: number;
  readonly total: number;
  /** Nought to one, over the rungs. */
  readonly fraction: number;
  readonly complete: boolean;
  /** The next rung to fall, or undefined once it is finished. */
  readonly next: AspirationStepProgress | undefined;
}

/**
 * How an aspiration is going.
 *
 * `road()` already matches milestones to counters and is the only place that
 * arithmetic should live, so this calls it and then puts the rungs back in
 * the order they were written — a ladder is read top to bottom, while a road
 * is sorted by how close each stop is.
 */
export function aspirationProgress(
  def: AspirationDef,
  counters: Readonly<Record<string, number>>,
): AspirationProgress {
  const stops = road(def.steps, counters);
  const byId = new Map(stops.map((stop) => [stop.milestone.id, stop]));
  const steps = def.steps.map((step) => {
    const stop = byId.get(step.id);
    return {
      step,
      done: stop?.done ?? false,
      have: stop?.have ?? 0,
      fraction: stop?.fraction ?? 0,
    };
  });
  const done = steps.filter((entry) => entry.done).length;
  const total = steps.length;
  return {
    def,
    steps,
    done,
    total,
    fraction: total === 0 ? 0 : done / total,
    complete: done === total,
    next: steps.find((entry) => !entry.done),
  };
}

/** The star on the card: how many of the ten are passed. */
export interface AchievementTally {
  readonly done: number;
  readonly total: number;
  readonly fraction: number;
  /** The hardest one passed so far, for the line under the count. */
  readonly latest: MilepostDef | undefined;
}

/**
 * The ten the card counts, against the player's counters.
 *
 * `ids` is injectable so a test can count a shorter list, but it defaults to
 * the content table: the card never chooses its own achievements.
 */
export function achievementTally(
  counters: Readonly<Record<string, number>>,
  ids: readonly string[] = JOURNEY_ACHIEVEMENT_IDS,
  all: readonly MilepostDef[] = MILEPOSTS,
): AchievementTally {
  const wanted = all.filter((stop) => ids.includes(stop.id));
  const stops: readonly RoadStop[] = road(wanted, counters);
  const passed = stops.filter((stop) => stop.done);
  /*
   * `road()` sorts the passed ones hardest first, so the head is the latest
   * thing worth boasting about. It is looked up again in the table rather
   * than taken off the stop, because `road()` works in its own looser
   * `Milestone` shape and the card wants the Milepost itself.
   */
  const latestId = passed[0]?.milestone.id;
  const latest =
    latestId === undefined ? undefined : all.find((stop) => stop.id === latestId);
  const total = ids.length;
  return {
    done: passed.length,
    total,
    fraction: total === 0 ? 0 : passed.length / total,
    latest,
  };
}

/** Everything the Your Journey card draws, in one pure answer. */
export interface JourneySummary {
  readonly lease: LeaseProgress;
  readonly meters: Readonly<Record<HudMeterKey, number>>;
  readonly aspiration: AspirationProgress;
  readonly achievements: AchievementTally;
}

export interface JourneyInput {
  readonly day: number;
  readonly meters: Readonly<Record<HudMeterKey, number>>;
  readonly aspiration: AspirationDef;
  readonly counters: Readonly<Record<string, number>>;
  /** Defaults to the lease in content. */
  readonly leaseDays?: number;
}

export function journeySummary(input: JourneyInput): JourneySummary {
  return {
    lease: leaseProgress(input.day, input.leaseDays ?? LEASE.days),
    meters: input.meters,
    aspiration: aspirationProgress(input.aspiration, input.counters),
    achievements: achievementTally(input.counters),
  };
}
