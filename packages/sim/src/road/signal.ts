/**
 * Traffic signals as a pure function of time.
 *
 * The contract between the lights on the poles (Lane 21's road kit) and the
 * cars that obey them (Lane 12's traffic), `docs/design/ROADS.md` §7: both
 * call `signalAt` with the same junction id and the same clock, so the head a
 * player sees and the stop a car makes can never disagree, on any device,
 * after any skip. Nothing is stored and nothing ticks: the state is the time.
 *
 * A junction runs three stages in a loop: group A (one pair of opposite
 * arms) moves, then group B, then everyone walks. Each moving stage is
 * red-and-amber, green, amber, then an all-red so the box clears. Every
 * junction starts its loop at its own offset, hashed from its id, so a
 * district's lights do not change in step. The loop is a minute
 * (`SIGNAL_CYCLE_SECONDS`), which divides the sim day, so the same
 * junction shows the same light at the same minute of every day.
 *
 * Pure: no `Math.random`, no `Date.now`, no timers, no three.js.
 */

import { CLOCK, CROSSING_SIGNAL, SIGNAL_TIMING } from '@roomate/content';
import { seedFromString } from '../core/rng.js';

/**
 * What a traffic head shows to one approach. `redAmber` is red and amber lit
 * together, just before green: it still means stop.
 */
export type Aspect = 'green' | 'amber' | 'red' | 'redAmber';
/** What the pedestrian head shows. */
export type WalkAspect = 'walk' | 'flash' | 'wait';

export interface JunctionSignal {
  /** The head for each approach group. Index 0 is group A, 1 is group B. */
  readonly groups: readonly [Aspect, Aspect];
  readonly walk: WalkAspect;
  /** Seconds until any head changes. Traffic uses it to decide to stop on amber. */
  readonly secondsToChange: number;
  /**
   * While the walking figure flashes, whole seconds left to cross (what the
   * countdown on the pedestrian head shows); 0 otherwise.
   */
  readonly countdown: number;
}

/** Whether an aspect lets a vehicle over the stop line: green, or amber when too close to stop. */
export function isStopAspect(aspect: Aspect): boolean {
  return aspect === 'red' || aspect === 'redAmber';
}

/** Real seconds of signal time at a point on the sim clock. */
export function signalSeconds(day: number, minuteOfDay: number): number {
  const minutes = (day - 1) * CLOCK.minutesPerDay + minuteOfDay;
  return (minutes / 60) * CLOCK.secondsPerSimHour;
}

/** One junction's whole loop, in seconds: `SIGNAL_CYCLE_SECONDS`. */
export function junctionCycle(): number {
  const t = SIGNAL_TIMING;
  return 2 * (t.redAmber + t.green + t.amber + t.allRed) + t.walk + t.walkFlash + t.allRed;
}

/** Where in its own loop a junction stands at a time. */
function phaseOf(junctionId: string, seconds: number, cycle: number): number {
  const offset = seedFromString(junctionId) % cycle;
  const at = (seconds + offset) % cycle;
  return at < 0 ? at + cycle : at;
}

/** The head one moving group shows `at` seconds into its own stage, and when it next changes. */
function movingHead(at: number): { readonly head: Aspect; readonly edge: number } {
  const t = SIGNAL_TIMING;
  const marks: readonly (readonly [Aspect, number])[] = [
    ['redAmber', t.redAmber],
    ['green', t.redAmber + t.green],
    ['amber', t.redAmber + t.green + t.amber],
    ['red', t.redAmber + t.green + t.amber + t.allRed],
  ];
  for (const [head, edge] of marks) if (at < edge) return { head, edge };
  return { head: 'red', edge: t.redAmber + t.green + t.amber + t.allRed };
}

/**
 * The state of a signalled junction at a time.
 *
 * `seconds` is `signalSeconds(...)` of the sim clock, or any steadily rising
 * count of real seconds in a harness.
 */
export function signalAt(junctionId: string, seconds: number): JunctionSignal {
  const t = SIGNAL_TIMING;
  const cycle = junctionCycle();
  let at = phaseOf(junctionId, seconds, cycle);
  const moving = t.redAmber + t.green + t.amber + t.allRed;

  for (const group of [0, 1] as const) {
    if (at < moving) {
      const { head, edge } = movingHead(at);
      const groups: [Aspect, Aspect] = group === 0 ? [head, 'red'] : ['red', head];
      return { groups, walk: 'wait', secondsToChange: edge - at, countdown: 0 };
    }
    at -= moving;
  }
  if (at < t.walk) {
    return { groups: ['red', 'red'], walk: 'walk', secondsToChange: t.walk - at, countdown: 0 };
  }
  if (at < t.walk + t.walkFlash) {
    const left = t.walk + t.walkFlash - at;
    return {
      groups: ['red', 'red'],
      walk: 'flash',
      secondsToChange: left,
      countdown: Math.ceil(left),
    };
  }
  return { groups: ['red', 'red'], walk: 'wait', secondsToChange: cycle - at, countdown: 0 };
}

/**
 * Seconds from `seconds` until this junction's walk phase next begins: 0
 * while it is showing the walking figure (not the flash, which says do not
 * start). What a person at the kerb waits.
 */
export function secondsUntilWalk(junctionId: string, seconds: number): number {
  const t = SIGNAL_TIMING;
  const cycle = junctionCycle();
  const at = phaseOf(junctionId, seconds, cycle);
  const walkFrom = 2 * (t.redAmber + t.green + t.amber + t.allRed);
  if (at >= walkFrom && at < walkFrom + t.walk) return 0;
  return (walkFrom - at + cycle) % cycle;
}

/**
 * Which approach group each arm of a junction belongs to.
 *
 * Arms are given as headings in radians, pointing out of the junction. The
 * pair of arms most nearly opposite one another is group A (the through
 * road); every other arm is group B. A T-junction is then the through road
 * and the side road, and a crossroads is its two streets.
 */
export function approachGroups(headings: readonly number[]): readonly (0 | 1)[] {
  if (headings.length < 3) return headings.map(() => 0);
  let best = { i: 0, j: 1, score: -Infinity };
  for (let i = 0; i < headings.length; i += 1) {
    for (let j = i + 1; j < headings.length; j += 1) {
      const a = headings[i] ?? 0;
      const b = headings[j] ?? 0;
      /* 1 when exactly opposite, -1 when the same way. */
      const score = -Math.cos(a - b);
      if (score > best.score) best = { i, j, score };
    }
  }
  return headings.map((_, index) => (index === best.i || index === best.j ? 0 : 1));
}

/**
 * A mid-block crossing with a push button: green for traffic until somebody
 * asks, then amber, then the walk. `requestedAt` is the signal second the
 * button was pressed, or `null` when nobody is waiting.
 */
export function crossingSignalAt(
  seconds: number,
  requestedAt: number | null,
  lastWalkEndedAt: number,
): { readonly traffic: Aspect; readonly walk: WalkAspect } {
  const c = CROSSING_SIGNAL;
  if (requestedAt === null) return { traffic: 'green', walk: 'wait' };
  const start = Math.max(requestedAt, lastWalkEndedAt + c.minTrafficGreen);
  const since = seconds - start;
  if (since < 0) return { traffic: 'green', walk: 'wait' };
  if (since < c.amber) return { traffic: 'amber', walk: 'wait' };
  if (since < c.amber + c.walk) return { traffic: 'red', walk: 'walk' };
  if (since < c.amber + c.walk + c.walkFlash) return { traffic: 'red', walk: 'flash' };
  return { traffic: 'green', walk: 'wait' };
}
