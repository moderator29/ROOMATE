/**
 * What every small game shares, pure: one shape of rules, one shape of hand,
 * and a run that steps the first with the second.
 *
 * A game is a start from a seed and a step a tick, sixty a second. The hand
 * is read for its place once in three ticks and for its taps on every one,
 * and each three ticks are written down as one whole number. The same seed
 * and the same numbers give the same run on every machine (`replayGame`),
 * so long as a game's rules use nothing but plain arithmetic.
 */

import { GAME_KIT } from '@roomate/content';

const { ticksPerSecond, readEvery, handSteps } = GAME_KIT;

/** The hand on one tick, as a game's rules read it. */
export interface GameInput {
  /** Across and up, whole steps from minus `handSteps` to `handSteps`. */
  readonly x: number;
  readonly y: number;
  /** A tap landed on this tick. */
  readonly tap: boolean;
  /** The game's one gold button was pressed on this tick. */
  readonly act: boolean;
}

export interface GameRules<State, Event> {
  readonly create: (seed: number) => State;
  readonly step: (state: State, input: GameInput) => State;
  /** What happened on the tick that made this state. */
  readonly events: (state: State) => readonly Event[];
  readonly done: (state: State) => boolean;
  /** No run is longer than this many ticks. */
  readonly mostTicks: number;
}

/** Where the hand is between ticks: written by the screen, read by the run. */
export interface GameHand {
  /** Minus one to one. */
  x: number;
  y: number;
  /** Taps and presses waiting for the next tick to take them, one a tick. */
  taps: number;
  acts: number;
}

export interface GameRun<State, Event> {
  readonly rules: GameRules<State, Event>;
  readonly seed: number;
  state: State;
  tick: number;
  /** Every reading so far, for a server to play again. */
  readonly readings: number[];
  /** The reading being written: three ticks go into each. */
  open: { x: number; y: number; taps: number; acts: number };
  /** Seconds the run is behind the clock. */
  owed: number;
}

const SPAN = handSteps * 2 + 1;
const MASKS = 1 << readEvery;

/** The hand as the rules read it: a whole number of steps, so a list of them is exact. */
export function handStep(share: number): number {
  const whole = Math.round(Math.max(-1, Math.min(1, share)) * handSteps);
  return whole === 0 ? 0 : whole;
}

/** Three ticks of hand as one whole number. */
function packReading(open: GameRun<unknown, unknown>['open']): number {
  return open.x + handSteps + SPAN * (open.y + handSteps + SPAN * (open.taps + MASKS * open.acts));
}

/** The most a reading can be, and what is in one. */
const MOST_READING = SPAN * SPAN * MASKS * MASKS - 1;

function unpackReading(reading: number): GameRun<unknown, unknown>['open'] {
  const rest = Math.floor(reading / SPAN);
  const masks = Math.floor(rest / SPAN);
  return {
    x: (reading % SPAN) - handSteps,
    y: (rest % SPAN) - handSteps,
    taps: masks % MASKS,
    acts: Math.floor(masks / MASKS),
  };
}

export function newHand(): GameHand {
  return { x: 0, y: 0, taps: 0, acts: 0 };
}

export function startRun<State, Event>(
  rules: GameRules<State, Event>,
  seed: number,
): GameRun<State, Event> {
  return {
    rules,
    seed,
    state: rules.create(seed),
    tick: 0,
    readings: [],
    open: { x: 0, y: 0, taps: 0, acts: 0 },
    owed: 0,
  };
}

/** One tick of a run, taking what the hand has for it. */
export function tickRun<State, Event>(run: GameRun<State, Event>, hand: GameHand): void {
  const part = run.tick % readEvery;
  if (part === 0) run.open = { x: handStep(hand.x), y: handStep(hand.y), taps: 0, acts: 0 };
  const tap = hand.taps > 0;
  const act = hand.acts > 0;
  if (tap) {
    hand.taps -= 1;
    run.open.taps |= 1 << part;
  }
  if (act) {
    hand.acts -= 1;
    run.open.acts |= 1 << part;
  }
  run.state = run.rules.step(run.state, { x: run.open.x, y: run.open.y, tap, act });
  run.tick += 1;
  if (part === readEvery - 1 || run.rules.done(run.state)) run.readings.push(packReading(run.open));
}

/**
 * Bring a run up to the clock. `before` is told ahead of every tick that
 * reads the hand, `after` of everything that happened. Stops at the end.
 */
export function advanceRun<State, Event>(
  run: GameRun<State, Event>,
  hand: GameHand,
  seconds: number,
  heard: { readonly before?: (state: State) => void; readonly after: (event: Event) => void },
): void {
  run.owed += seconds;
  while (run.owed >= 1 / ticksPerSecond && !run.rules.done(run.state)) {
    run.owed -= 1 / ticksPerSecond;
    if (run.tick % readEvery === 0) heard.before?.(run.state);
    tickRun(run, hand);
    for (const event of run.rules.events(run.state)) heard.after(event);
  }
}

/**
 * Plays a run again from its seed and its readings. Null when the list is
 * not one a run could have made: too long, a number out of range, or it
 * stops before the game was over or goes on after.
 */
export function replayGame<State, Event>(
  rules: GameRules<State, Event>,
  seed: number,
  readings: readonly number[],
): State | null {
  if (readings.length > Math.ceil(rules.mostTicks / readEvery)) return null;
  if (readings.some((one) => !Number.isInteger(one) || one < 0 || one > MOST_READING)) return null;
  let state = rules.create(seed);
  for (const reading of readings) {
    if (rules.done(state)) return null;
    const { x, y, taps, acts } = unpackReading(reading);
    for (let part = 0; part < readEvery && !rules.done(state); part += 1) {
      const bit = 1 << part;
      state = rules.step(state, { x, y, tap: (taps & bit) !== 0, act: (acts & bit) !== 0 });
    }
  }
  return rules.done(state) ? state : null;
}
