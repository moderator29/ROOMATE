/**
 * A passenger lift as a small, pure state machine on sim time.
 *
 * Idle, doors opening, open, doors closing, moving. Calls from the landings
 * and from the car join one list; the car serves the calls ahead of it in
 * the direction it is going, then turns round. It accelerates, runs at its
 * rated speed and brakes to stop level with the floor, so it never jumps:
 * a step moves the car at most `speed * dt`. Doors open only at a floor.
 *
 * `docs/design/MALL.md` §4, and the founder's lift sequence in
 * `docs/refs/chat-prompts/2026-12-14-world-expansion-camera-admin-copilot.md` §10.
 */

export type LiftPhase = 'idle' | 'opening' | 'open' | 'closing' | 'moving';

export interface LiftTuning {
  readonly speed: number;
  readonly acceleration: number;
  readonly doorSeconds: number;
  readonly dwellSeconds: number;
}

export interface LiftState {
  /** Floor of the car, in metres. */
  readonly y: number;
  /** Metres a second, signed: up is positive. */
  readonly velocity: number;
  readonly phase: LiftPhase;
  /** How open the doors are, 0 shut to 1 open. */
  readonly doors: number;
  /** Seconds left with the doors open. */
  readonly dwell: number;
  /** The stop the car is at or travelling to, as an index into the stops. */
  readonly stop: number;
  /** Stops called and not yet served. */
  readonly calls: readonly number[];
  /** Which way the car last went: 1 up, -1 down. */
  readonly heading: 1 | -1;
}

/** Closer than this to a floor counts as level with it. */
const LEVEL = 1e-3;

export function liftAt(stops: readonly number[], stop: number): LiftState {
  const y = stops[stop] ?? 0;
  return { y, velocity: 0, phase: 'idle', doors: 0, dwell: 0, stop, calls: [], heading: 1 };
}

function isLevelWith(state: LiftState, stops: readonly number[], stop: number): boolean {
  const y = stops[stop];
  return y !== undefined && Math.abs(state.y - y) < LEVEL;
}

/** A call from a landing or from the car's own panel. Pressing it again changes nothing. */
export function callLift(state: LiftState, stops: readonly number[], stop: number): LiftState {
  if (stop < 0 || stop >= stops.length) return state;
  const here = isLevelWith(state, stops, stop) && state.phase !== 'moving';
  if (here) {
    /* Already here: hold or reopen the doors rather than queue a trip to nowhere. */
    if (state.phase === 'closing' || state.phase === 'idle') return { ...state, phase: 'opening' };
    return state;
  }
  if (state.calls.includes(stop)) return state;
  return { ...state, calls: [...state.calls, stop] };
}

/** The next stop to serve: the nearest ahead in the heading, else the nearest behind. */
function nextStop(state: LiftState, stops: readonly number[]): number | null {
  if (state.calls.length === 0) return null;
  const ahead = state.calls
    .filter((call) => ((stops[call] ?? 0) - state.y) * state.heading > 0)
    .sort((a, b) => Math.abs((stops[a] ?? 0) - state.y) - Math.abs((stops[b] ?? 0) - state.y));
  const first = ahead[0];
  if (first !== undefined) return first;
  const behind = [...state.calls].sort(
    (a, b) => Math.abs((stops[a] ?? 0) - state.y) - Math.abs((stops[b] ?? 0) - state.y),
  );
  return behind[0] ?? null;
}

function move(
  state: LiftState,
  stops: readonly number[],
  dt: number,
  tuning: LiftTuning,
): LiftState {
  /* A nearer call ahead that the car can still brake for becomes the target. */
  let target = state.stop;
  const nearer = nextStop(state, stops);
  if (nearer !== null && nearer !== target) {
    const toNearer = Math.abs((stops[nearer] ?? 0) - state.y);
    const toTarget = Math.abs((stops[target] ?? 0) - state.y);
    const braking = (state.velocity * state.velocity) / (2 * tuning.acceleration);
    const sameWay =
      Math.sign((stops[nearer] ?? 0) - state.y) === Math.sign((stops[target] ?? 0) - state.y);
    if (sameWay && toNearer < toTarget && toNearer >= braking) target = nearer;
  }
  const goal = stops[target] ?? state.y;
  const gap = goal - state.y;
  const distance = Math.abs(gap);
  const direction = gap >= 0 ? 1 : -1;
  const speed = Math.abs(state.velocity);
  /* The fastest the car may go and still stop level: v = sqrt(2 a d). */
  const ceiling = Math.min(tuning.speed, Math.sqrt(2 * tuning.acceleration * distance));
  const nextSpeed =
    speed < ceiling
      ? Math.min(ceiling, speed + tuning.acceleration * dt)
      : Math.max(ceiling, speed - tuning.acceleration * dt);
  const stepLength = Math.min(distance, nextSpeed * dt);
  const y = state.y + direction * stepLength;
  const arrived = distance - stepLength < LEVEL || (nextSpeed < 1e-4 && distance < 0.01);
  if (arrived) {
    return {
      ...state,
      y: goal,
      velocity: 0,
      phase: 'opening',
      stop: target,
      calls: state.calls.filter((call) => call !== target),
    };
  }
  return { ...state, y, velocity: direction * nextSpeed, stop: target, heading: direction };
}

/** Advance the lift by `dt` seconds of sim time. */
export function stepLift(
  state: LiftState,
  stops: readonly number[],
  dt: number,
  tuning: LiftTuning,
): LiftState {
  if (dt <= 0) return state;
  switch (state.phase) {
    case 'opening': {
      const doors = Math.min(1, state.doors + dt / tuning.doorSeconds);
      return doors >= 1
        ? { ...state, doors: 1, phase: 'open', dwell: tuning.dwellSeconds }
        : { ...state, doors };
    }
    case 'open': {
      const dwell = state.dwell - dt;
      return dwell <= 0 ? { ...state, dwell: 0, phase: 'closing' } : { ...state, dwell };
    }
    case 'closing': {
      const doors = Math.max(0, state.doors - dt / tuning.doorSeconds);
      return doors <= 0 ? { ...state, doors: 0, phase: 'idle' } : { ...state, doors };
    }
    case 'moving':
      return move(state, stops, dt, tuning);
    case 'idle': {
      const target = nextStop(state, stops);
      if (target === null) return state;
      const heading: 1 | -1 = (stops[target] ?? 0) >= state.y ? 1 : -1;
      return move({ ...state, phase: 'moving', stop: target, heading }, stops, dt, tuning);
    }
  }
}

/** The floor the indicator shows: the one the car is nearest. */
export function liftIndicator(state: LiftState, stops: readonly number[]): number {
  let best = 0;
  stops.forEach((y, index) => {
    if (Math.abs(y - state.y) < Math.abs((stops[best] ?? 0) - state.y)) best = index;
  });
  return best;
}
