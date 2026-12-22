/**
 * The porter game's rules, pure.
 *
 * Runs in whole ticks from a seed and a list of thumb positions, and uses
 * nothing but plain arithmetic, so the same seed and the same list give the
 * same run on every machine. That is what lets a server check a result: it
 * hands out the seed, takes back the list and plays it (`replayPorter`),
 * and never has to believe a score.
 *
 * What a replay cannot tell is whether a thumb or a script made the list.
 */

import { PORTER, PORTER_LOADS, type BeatGrade, type PorterLoad } from '@roomate/content';
import { createRng, nextInt, nextRandom, type RngState } from '../core/rng.js';

export interface PorterThrow {
  readonly load: PorterLoad;
  /** Where it comes down, metres from the middle. */
  readonly landsAt: number;
  /** The van's own tick it leaves the flatmate's paws. */
  readonly tick: number;
}

/** One thing in the tower, bottom first. */
export interface PorterHeld {
  readonly load: PorterLoad;
  /** Metres off the one under it. */
  readonly off: number;
  readonly cracked: boolean;
}

export type PorterEvent =
  | { readonly kind: 'throw'; readonly load: PorterLoad }
  | { readonly kind: 'catch'; readonly load: PorterLoad; readonly run: number }
  | { readonly kind: 'crack' }
  | { readonly kind: 'miss'; readonly load: PorterLoad; readonly x: number }
  | {
      readonly kind: 'topple';
      readonly way: 1 | -1;
      readonly lost: readonly PorterHeld[];
      /** How many stayed in his paws. */
      readonly from: number;
    }
  | { readonly kind: 'van'; readonly van: number; readonly grade: BeatGrade };

export interface PorterVanResult {
  readonly thrown: number;
  readonly carried: number;
  readonly duck: boolean;
  readonly grade: BeatGrade;
}

export interface PorterState {
  readonly phase: 'van' | 'unload' | 'done';
  readonly tick: number;
  readonly van: number;
  /** Ticks into this van, or into putting it down. */
  readonly phaseTick: number;
  readonly throws: readonly PorterThrow[];
  /** The next throw that has not come down yet. */
  readonly next: number;
  readonly x: number;
  readonly speed: number;
  /** Where the thumb last asked for, metres. */
  readonly want: number;
  readonly held: readonly PorterHeld[];
  /** Sideways metres for each metre up, and how fast that is changing. */
  readonly lean: number;
  readonly leanSpeed: number;
  readonly score: number;
  /** Dead-centre catches in a row, and the longest. */
  readonly run: number;
  readonly bestRun: number;
  readonly results: readonly PorterVanResult[];
  readonly rng: RngState;
  /** What happened on this tick. */
  readonly events: readonly PorterEvent[];
}

const DT = 1 / PORTER.ticksPerSecond;

/** A van's throws: the load shuffled, the first one down the middle, the duck last. */
function throwsFor(van: number, rng: RngState): { throws: PorterThrow[]; rng: RngState } {
  const def = PORTER.vans[van];
  if (def === undefined) return { throws: [], rng };
  const loads: PorterLoad[] = [...def.load];
  let state = rng;
  for (let i = loads.length - 1; i > 0; i -= 1) {
    const roll = nextInt(state, i + 1);
    state = roll.state;
    const a = loads[i];
    const b = loads[roll.value];
    if (a !== undefined && b !== undefined) {
      loads[i] = b;
      loads[roll.value] = a;
    }
  }
  loads.push('duck');

  const throws: PorterThrow[] = [];
  let at = 0;
  loads.forEach((load, i) => {
    if (i > 0) {
      const far = nextRandom(state);
      const side = nextRandom(far.state);
      state = side.state;
      const step = def.spread * (0.45 + 0.55 * far.value);
      const way = side.value < 0.5 ? -1 : 1;
      /* Off the end of the bay it comes back the other way instead. */
      at = Math.abs(at + way * step) <= PORTER.reach ? at + way * step : at - way * step;
      at = Math.max(-PORTER.reach, Math.min(PORTER.reach, at));
    }
    throws.push({ load, landsAt: at, tick: PORTER.firstThrowTicks + i * def.every });
  });
  return { throws, rng: state };
}

export function createPorter(seed: number): PorterState {
  const first = throwsFor(0, createRng(seed));
  return {
    phase: 'van',
    tick: 0,
    van: 0,
    phaseTick: 0,
    throws: first.throws,
    next: 0,
    x: 0,
    speed: 0,
    want: 0,
    held: [],
    lean: 0,
    leanSpeed: 0,
    score: 0,
    run: 0,
    bestRun: 0,
    results: [],
    rng: first.rng,
    events: [],
  };
}

/** Metres from the floor to the top of the tower. */
export function porterTop(held: readonly PorterHeld[]): number {
  return held.reduce<number>((sum, one) => sum + PORTER_LOADS[one.load].height, PORTER.trayHeight);
}

/** Where a crate in the tower stands, metres, given how the tower leans. */
export function porterPlace(
  state: Pick<PorterState, 'x' | 'held' | 'lean'>,
  index: number,
): { readonly x: number; readonly y: number } {
  let y = PORTER.trayHeight;
  let off = 0;
  for (let i = 0; i <= index && i < state.held.length; i += 1) {
    const one = state.held[i];
    if (one === undefined) break;
    off += one.off;
    if (i < index) y += PORTER_LOADS[one.load].height;
  }
  return { x: state.x + off + state.lean * (y - PORTER.trayHeight), y };
}

/** Where a throw is, this many ticks after it left the van. */
export function porterFlight(
  one: PorterThrow,
  ticks: number,
): { readonly x: number; readonly y: number; readonly share: number } {
  const total = PORTER.flightTicks * DT;
  const t = Math.max(0, ticks) * DT;
  const up = (0.5 * PORTER.gravity * total * total - PORTER.throwFrom.y) / total;
  const across = Math.min(1, t / (total * PORTER.crossShare));
  const eased = across * (2 - across);
  return {
    x: PORTER.throwFrom.x + (one.landsAt - PORTER.throwFrom.x) * eased,
    y: PORTER.throwFrom.y + up * t - 0.5 * PORTER.gravity * t * t,
    share: t / total,
  };
}

/** The thumb as the rules read it: a whole number of steps, so a list of them is exact. */
export function porterInput(share: number): number {
  const steps = PORTER.inputSteps;
  const whole = Math.round(Math.max(-1, Math.min(1, share)) * steps);
  return whole === 0 ? 0 : whole;
}

/** Whether this tick reads the thumb. */
export function porterReads(state: PorterState): boolean {
  return state.tick % PORTER.inputEvery === 0;
}

function gradeOf(carried: number, thrown: number): BeatGrade {
  const share = thrown === 0 ? 0 : carried / thrown;
  if (share >= PORTER.grades.good) return 'good';
  return share >= PORTER.grades.fine ? 'fine' : 'poor';
}

/** The porter, chasing the thumb. */
function runTo(state: PorterState, want: number): { x: number; speed: number; push: number } {
  const pull = (want - state.x) * PORTER.pull - state.speed * PORTER.drag;
  const speed = Math.max(-PORTER.topSpeed, Math.min(PORTER.topSpeed, state.speed + pull * DT));
  return { x: state.x + speed * DT, speed, push: (speed - state.speed) / DT };
}

/** The tower, leaning under its own load and his running. */
function swayed(state: PorterState, push: number): { lean: number; leanSpeed: number } {
  const count = state.held.length;
  if (count === 0) return { lean: 0, leanSpeed: 0 };
  const { sway } = PORTER;
  let off = 0;
  let moment = 0;
  let weight = 0;
  for (const one of state.held) {
    off += one.off;
    const heavy = PORTER_LOADS[one.load].weight;
    moment += off * heavy;
    weight += heavy;
  }
  const stiff = Math.max(sway.leastStiff, sway.stiff - sway.stiffLostEach * count);
  const pull =
    (moment / weight) * sway.pull * (1 + count * 0.12) -
    push * sway.shove * Math.min(1, count / 4) -
    state.lean * stiff -
    state.leanSpeed * sway.damping;
  const leanSpeed = state.leanSpeed + pull * DT;
  return { lean: state.lean + leanSpeed * DT, leanSpeed };
}

/**
 * One tick. `input` is the thumb (`porterInput`), read only on the ticks
 * `porterReads` says; on the others the last one stands.
 */
export function stepPorter(before: PorterState, input: number): PorterState {
  if (before.phase === 'done') return { ...before, events: [] };
  const events: PorterEvent[] = [];
  const reads = porterReads(before);
  const steps = Math.max(-PORTER.inputSteps, Math.min(PORTER.inputSteps, Math.trunc(input)));
  const want = reads ? (steps / PORTER.inputSteps) * PORTER.reach : before.want;
  const ran = runTo(before, want);
  const state = { ...before, x: ran.x, speed: ran.speed, want };
  const leant = swayed(state, ran.push);

  if (before.phase === 'unload') {
    if (before.phaseTick + 1 < PORTER.unloadTicks) {
      return {
        ...state,
        lean: before.lean * 0.94,
        leanSpeed: 0,
        tick: before.tick + 1,
        phaseTick: before.phaseTick + 1,
        events,
      };
    }
    const van = before.van + 1;
    const loaded = throwsFor(van, before.rng);
    return {
      ...state,
      phase: loaded.throws.length === 0 ? 'done' : 'van',
      tick: before.tick + 1,
      van: loaded.throws.length === 0 ? before.van : van,
      phaseTick: 0,
      throws: loaded.throws,
      next: 0,
      held: [],
      lean: 0,
      leanSpeed: 0,
      rng: loaded.rng,
      events,
    };
  }

  let held = before.held;
  let { lean, leanSpeed } = leant;
  let { score, run, bestRun, next } = before;
  const phaseTick = before.phaseTick + 1;

  for (const one of before.throws) {
    if (one.tick === phaseTick) events.push({ kind: 'throw', load: one.load });
  }

  /* The next one down: on the tower, or past it and on the floor. */
  const falling = before.throws[next];
  if (falling !== undefined) {
    const ticks = phaseTick - falling.tick;
    const at = porterFlight(falling, ticks);
    const was = porterFlight(falling, ticks - 1);
    const top = porterTop(held);
    const over = { x: ran.x, held, lean };
    const topX = held.length === 0 ? ran.x : porterPlace(over, held.length - 1).x;
    if (ticks > 0 && at.y < was.y && at.y <= top && was.y > top) {
      const off = at.x - topX;
      const far = Math.abs(off);
      if (far <= PORTER.halfWidth * PORTER.catchShare) {
        const square = far <= PORTER.centred;
        const cracked = falling.load === 'eggs' && far > PORTER.eggCrack;
        held = [...held, { load: falling.load, off: square ? 0 : off, cracked }];
        run = square ? run + 1 : 0;
        bestRun = Math.max(bestRun, run);
        const { points } = PORTER;
        score +=
          (falling.load === 'duck' ? points.duck : cracked ? 0 : points.crate) +
          points.centred * Math.min(run, points.bestRun);
        events.push({ kind: 'catch', load: falling.load, run });
        if (cracked) events.push({ kind: 'crack' });
        next += 1;
      }
    }
    if (next === before.next && at.y <= 0) {
      events.push({ kind: 'miss', load: falling.load, x: at.x });
      run = 0;
      next += 1;
    }
  }

  if (Math.abs(lean) > PORTER.sway.limit && held.length > PORTER.sway.keeps) {
    const keeps = PORTER.sway.keeps;
    events.push({ kind: 'topple', way: lean > 0 ? 1 : -1, lost: held.slice(keeps), from: keeps });
    /* What is on the floor was never carried: its points go with it. */
    const lost = held.slice(keeps).filter((one) => !one.cracked && one.load !== 'duck').length;
    score -= lost * PORTER.points.crate;
    held = held.slice(0, keeps);
    lean = 0;
    leanSpeed = 0;
    run = 0;
  }

  const moved: PorterState = {
    ...state,
    tick: before.tick + 1,
    phaseTick,
    next,
    held,
    lean,
    leanSpeed,
    score,
    run,
    bestRun,
    events,
  };
  if (next < before.throws.length) return moved;

  const thrown = before.throws.length - 1;
  const carried = held.filter((one) => one.load !== 'duck').length;
  const grade = gradeOf(carried, thrown);
  events.push({ kind: 'van', van: before.van, grade });
  return {
    ...moved,
    phase: 'unload',
    phaseTick: 0,
    results: [
      ...before.results,
      { thrown, carried, duck: held.some((one) => one.load === 'duck'), grade },
    ],
  };
}

/** The most readings a whole run can have: longer than this is not a run. */
export function porterMostInputs(): number {
  const ticks = PORTER.vans.reduce(
    (sum, van) =>
      sum +
      PORTER.firstThrowTicks +
      van.load.length * van.every +
      PORTER.flightTicks +
      PORTER.unloadTicks,
    0,
  );
  return Math.ceil(ticks / PORTER.inputEvery) + 1;
}

/**
 * Plays a run again from its seed and its thumb readings. Null when the list
 * is not one a run could have made: too long, a value out of range, or it
 * stops before the last van is done.
 */
export function replayPorter(seed: number, inputs: readonly number[]): PorterState | null {
  if (inputs.length > porterMostInputs()) return null;
  const steps = PORTER.inputSteps;
  if (inputs.some((one) => !Number.isInteger(one) || one < -steps || one > steps)) return null;
  let state = createPorter(seed);
  for (const input of inputs) {
    for (let i = 0; i < PORTER.inputEvery && state.phase !== 'done'; i += 1) {
      state = stepPorter(state, input);
    }
  }
  return state.phase === 'done' ? state : null;
}
