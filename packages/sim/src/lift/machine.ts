/**
 * The one lift machine: a car in a shaft, its doors, and the calls it owes.
 *
 * Every lift in the game runs on this, the mall's included (docs/LANES.md,
 * "Every building works": one shared lift system, never a second copy).
 * Pure and deterministic: the state is a value, `liftStep` is the only way
 * time passes, and it takes the step length rather than reading a clock, so
 * the server and every client agree where the car is.
 *
 * Collective control, the way real passenger lifts behave: a moving car
 * keeps its direction while anyone ahead of it wants that way, stops for
 * hall calls going its way and for every car call, then turns round. The
 * car's motion is a trapezoid (accelerate, cruise, brake) so it never
 * teleports and never overshoots a floor.
 */

export type LiftDirection = -1 | 0 | 1;

/** Where the doors are. `openness` runs 0 shut to 1 fully open. */
export type LiftDoorPhase = 'shut' | 'opening' | 'open' | 'closing';

/** A button pressed on a landing: this floor, going this way. */
export interface HallCall {
  readonly stop: number;
  readonly direction: -1 | 1;
}

export interface LiftSpec {
  /** Floor height of each stop above the shaft's base, metres, bottom first. */
  readonly heights: readonly number[];
  readonly speed: number;
  readonly accel: number;
  readonly doorTime: number;
  readonly dwell: number;
  readonly chimeLead: number;
}

export interface LiftState {
  /** Car floor height, metres. */
  readonly y: number;
  /** Signed speed, m/s. */
  readonly v: number;
  /** The stop the car is at or last passed. */
  readonly stop: number;
  /** The way it is committed to, 0 when idle. */
  readonly direction: LiftDirection;
  /** The stop it is braking for, or null. */
  readonly target: number | null;
  readonly doors: LiftDoorPhase;
  readonly openness: number;
  /** Seconds left with the doors open before they start to shut. */
  readonly hold: number;
  /** Buttons pressed inside the car. */
  readonly carCalls: readonly number[];
  readonly hallCalls: readonly HallCall[];
  /** True once the chime has sounded for the current approach. */
  readonly chimed: boolean;
}

/** What happened during a step, for sound and for the people waiting. */
export type LiftEvent =
  | { readonly kind: 'chime'; readonly stop: number }
  | { readonly kind: 'arrived'; readonly stop: number; readonly direction: LiftDirection }
  | { readonly kind: 'doors-open'; readonly stop: number }
  | { readonly kind: 'doors-shut'; readonly stop: number }
  | { readonly kind: 'departed'; readonly stop: number; readonly direction: -1 | 1 };

export interface LiftStepResult {
  readonly state: LiftState;
  readonly events: readonly LiftEvent[];
}

/** Closer than this to a floor, at walking speed or less, the car is level. */
const LEVEL = 0.004;

/** The numbers a lift runs on: the kit's `LIFT`, the mall's lift, any building's. */
export interface LiftTuning {
  readonly speed: number;
  readonly accel: number;
  readonly doorTime: number;
  readonly dwell: number;
  readonly chimeLead: number;
}

/** A shaft's spec from its stops' floor heights, bottom first, and a tuning. */
export function liftSpec(heights: readonly number[], tuning: LiftTuning): LiftSpec {
  return { heights, ...tuning };
}

export function liftInit(spec: LiftSpec, stop = 0): LiftState {
  const at = clampStop(spec, stop);
  return {
    y: spec.heights[at] ?? 0,
    v: 0,
    stop: at,
    direction: 0,
    target: null,
    doors: 'shut',
    openness: 0,
    hold: 0,
    carCalls: [],
    hallCalls: [],
    chimed: false,
  };
}

function clampStop(spec: LiftSpec, stop: number): number {
  return Math.max(0, Math.min(spec.heights.length - 1, Math.round(stop)));
}

/** True when `stop` is one of the shaft's stops. A button the car does not have does nothing. */
function hasStop(spec: LiftSpec, stop: number): boolean {
  return Number.isInteger(stop) && stop >= 0 && stop < spec.heights.length;
}

/** The car is level at `stop` with nowhere to go: a button there opens, or holds, its doors. */
function answerHere(spec: LiftSpec, state: LiftState): LiftState {
  return state.doors === 'open'
    ? { ...state, hold: spec.dwell }
    : { ...state, doors: 'opening', hold: spec.dwell };
}

/** A landing button. Pressing it where the car stands opens or holds its doors. */
export function liftHallCall(
  spec: LiftSpec,
  state: LiftState,
  stop: number,
  direction: -1 | 1,
): LiftState {
  if (!hasStop(spec, stop)) return state;
  if (standingAt(state, stop)) return answerHere(spec, state);
  if (state.hallCalls.some((call) => call.stop === stop && call.direction === direction)) {
    return state;
  }
  return { ...state, hallCalls: [...state.hallCalls, { stop, direction }] };
}

/** A button inside the car. Its own floor opens the doors again. */
export function liftCarCall(spec: LiftSpec, state: LiftState, stop: number): LiftState {
  if (!hasStop(spec, stop)) return state;
  if (standingAt(state, stop)) return answerHere(spec, state);
  if (state.carCalls.includes(stop)) return state;
  return { ...state, carCalls: [...state.carCalls, stop] };
}

/** The door-open button, or a body in the doorway. */
export function liftHoldDoors(spec: LiftSpec, state: LiftState): LiftState {
  if (state.v !== 0 || state.target !== null) return state;
  return answerHere(spec, state);
}

/** The close-doors button: open doors start to shut now instead of waiting out the dwell. */
export function liftCloseDoors(state: LiftState): LiftState {
  return state.doors === 'open' ? { ...state, hold: 0, doors: 'closing' } : state;
}

function standingAt(state: LiftState, stop: number): boolean {
  return state.v === 0 && state.target === null && state.stop === stop;
}

/** Stops above or below `from` that someone wants. */
function wantedAhead(state: LiftState, from: number, direction: -1 | 1): boolean {
  const ahead = (stop: number): boolean => (direction > 0 ? stop > from : stop < from);
  return state.carCalls.some(ahead) || state.hallCalls.some((call) => ahead(call.stop));
}

/** The next stop the car owes, going `direction` from height `y`. */
function nextStop(
  spec: LiftSpec,
  state: LiftState,
  direction: -1 | 1,
  from: number,
): number | null {
  const n = spec.heights.length;
  const order: number[] = [];
  for (let i = 0; i < n; i += 1) order.push(direction > 0 ? i : n - 1 - i);
  const beyond = (stop: number): boolean => (direction > 0 ? stop > from : stop < from);
  /* First: a car call, or a hall call going our way, ahead of us. */
  for (const stop of order) {
    if (!beyond(stop)) continue;
    if (state.carCalls.includes(stop)) return stop;
    if (state.hallCalls.some((call) => call.stop === stop && call.direction === direction)) {
      return stop;
    }
  }
  /* Then the furthest hall call ahead going the other way: we turn round there. */
  for (let i = order.length - 1; i >= 0; i -= 1) {
    const stop = order[i];
    if (stop === undefined || !beyond(stop)) continue;
    if (state.hallCalls.some((call) => call.stop === stop)) return stop;
  }
  return null;
}

/** Which way an idle car should go: towards the nearest call. */
function pickDirection(state: LiftState): LiftDirection {
  const all = [...state.carCalls, ...state.hallCalls.map((call) => call.stop)];
  let best: number | null = null;
  for (const stop of all) {
    if (best === null || Math.abs(stop - state.stop) < Math.abs(best - state.stop)) best = stop;
  }
  if (best === null || best === state.stop) return 0;
  return best > state.stop ? 1 : -1;
}

/** Calls answered by stopping at `stop` going `direction`. */
function clearCalls(state: LiftState, stop: number, direction: LiftDirection): LiftState {
  const keepsGoing = direction !== 0 && wantedAhead(state, stop, direction);
  return {
    ...state,
    carCalls: state.carCalls.filter((s) => s !== stop),
    hallCalls: state.hallCalls.filter(
      (call) =>
        call.stop !== stop ||
        /* Going on the same way: the other way's caller keeps waiting. */
        (keepsGoing && call.direction !== direction),
    ),
  };
}

/** Advance the lift by `dt` seconds. */
export function liftStep(spec: LiftSpec, state: LiftState, dt: number): LiftStepResult {
  const events: LiftEvent[] = [];
  let s = state;
  let left = Math.max(0, dt);
  /* Small sub-steps keep braking exact at any frame rate; a few per frame at most. */
  while (left > 1e-9) {
    const h = Math.min(left, 1 / 30);
    s = advance(spec, s, h, events);
    left -= h;
  }
  return { state: s, events };
}

function advance(spec: LiftSpec, state: LiftState, h: number, events: LiftEvent[]): LiftState {
  let s = state;

  /* Doors first: a car never moves with its doors anything but shut. */
  if (s.doors === 'opening') {
    const openness = Math.min(1, s.openness + h / spec.doorTime);
    if (openness >= 1) events.push({ kind: 'doors-open', stop: s.stop });
    return { ...s, openness, doors: openness >= 1 ? 'open' : 'opening' };
  }
  if (s.doors === 'open') {
    /* Someone pressed this floor while the doors were open: answer it and hold. */
    if (s.carCalls.includes(s.stop) || s.hallCalls.some((call) => call.stop === s.stop)) {
      s = clearCalls(s, s.stop, s.direction);
      return { ...s, hold: spec.dwell };
    }
    const hold = s.hold - h;
    return hold > 0 ? { ...s, hold } : { ...s, hold: 0, doors: 'closing' };
  }
  if (s.doors === 'closing') {
    const openness = Math.max(0, s.openness - h / spec.doorTime);
    if (openness > 0) return { ...s, openness };
    events.push({ kind: 'doors-shut', stop: s.stop });
    const direction =
      s.direction !== 0 && wantedAhead(s, s.stop, s.direction) ? s.direction : pickDirection(s);
    return { ...s, openness: 0, doors: 'shut', direction };
  }

  /* Doors shut. Idle: answer a call here by opening, or choose a way to go. */
  if (s.target === null && s.v === 0) {
    if (s.carCalls.includes(s.stop) || s.hallCalls.some((call) => call.stop === s.stop)) {
      const direction = s.hallCalls.find((call) => call.stop === s.stop)?.direction ?? s.direction;
      s = clearCalls({ ...s, direction }, s.stop, direction);
      events.push({ kind: 'arrived', stop: s.stop, direction: s.direction });
      return { ...s, doors: 'opening', hold: spec.dwell };
    }
    const direction = s.direction !== 0 ? s.direction : pickDirection(s);
    if (direction === 0) return { ...s, direction: 0 };
    const target = nextStop(spec, s, direction, s.stop);
    if (target === null) return { ...s, direction: pickDirection({ ...s, direction: 0 }) };
    events.push({ kind: 'departed', stop: s.stop, direction });
    return { ...s, direction, target, chimed: false };
  }

  /* Moving: re-aim at the nearest owed stop ahead (a call may have come in on the way). */
  const direction: -1 | 1 = s.direction === 0 ? (s.v >= 0 ? 1 : -1) : s.direction;
  const braking = (s.v * s.v) / (2 * spec.accel);
  const reachable = (stop: number): boolean => {
    const y = spec.heights[stop] ?? 0;
    return direction > 0 ? y - s.y >= braking - LEVEL : s.y - y >= braking - LEVEL;
  };
  const from = passedStop(spec, s.y, direction);
  let target = s.target ?? from;
  const nearer = nextStop(spec, s, direction, from);
  if (nearer !== null && reachable(nearer) && (direction > 0 ? nearer < target : nearer > target)) {
    target = nearer;
  }
  const goal = spec.heights[target] ?? s.y;
  const distance = (goal - s.y) * direction;

  if (!s.chimed && distance <= Math.abs(s.v) * spec.chimeLead + LEVEL) {
    events.push({ kind: 'chime', stop: target });
    s = { ...s, chimed: true };
  }

  const speed = Math.abs(s.v);
  const stopping = (speed * speed) / (2 * spec.accel);
  let next = speed;
  if (distance <= stopping + speed * h) {
    /* Brake so the car comes to rest exactly at the floor. */
    next = Math.min(
      spec.speed,
      Math.sqrt(Math.max(0, 2 * spec.accel * Math.max(0, distance - speed * h * 0.5))),
    );
  } else {
    next = Math.min(spec.speed, speed + spec.accel * h);
  }
  const move = Math.min(distance, ((speed + next) / 2) * h);
  const y = s.y + move * direction;

  if (distance - move <= LEVEL) {
    const arrived = clearCalls(
      { ...s, y: goal, v: 0, target: null, stop: target, direction },
      target,
      direction,
    );
    const keeps = wantedAhead(arrived, target, direction) ? direction : pickDirection(arrived);
    if (!arrived.chimed) events.push({ kind: 'chime', stop: target });
    events.push({ kind: 'arrived', stop: target, direction: keeps });
    return { ...arrived, direction: keeps, doors: 'opening', hold: spec.dwell, chimed: false };
  }
  return { ...s, y, v: next * direction, target, direction, stop: from };
}

/** The last stop at or behind the car, travelling `direction`. */
function passedStop(spec: LiftSpec, y: number, direction: -1 | 1): number {
  const n = spec.heights.length;
  if (direction > 0) {
    let at = 0;
    for (let i = 0; i < n; i += 1) if ((spec.heights[i] ?? 0) <= y + LEVEL) at = i;
    return at;
  }
  let at = n - 1;
  for (let i = n - 1; i >= 0; i -= 1) if ((spec.heights[i] ?? 0) >= y - LEVEL) at = i;
  return at;
}

/** The stop the floor display shows: the nearest floor to the car. */
export function liftDisplayStop(spec: LiftSpec, state: LiftState): number {
  let best = 0;
  spec.heights.forEach((h, i) => {
    if (Math.abs(h - state.y) < Math.abs((spec.heights[best] ?? 0) - state.y)) best = i;
  });
  return best;
}

/**
 * Which car of a bank should answer a landing call: the one that will get
 * there first, counting a car going the wrong way as having to come back.
 */
export function liftBankAssign(
  spec: LiftSpec,
  cars: readonly LiftState[],
  stop: number,
  direction: -1 | 1,
): number {
  const goal = spec.heights[stop] ?? 0;
  let best = 0;
  let bestCost = Number.POSITIVE_INFINITY;
  cars.forEach((car, index) => {
    const gap = goal - car.y;
    const towards = car.direction === 0 || Math.sign(gap) === car.direction;
    const sameWay = car.direction === 0 || car.direction === direction;
    const top = spec.heights[spec.heights.length - 1] ?? 0;
    const turn = car.direction > 0 ? top - car.y + (top - goal) : car.y + goal;
    const travel = towards ? Math.abs(gap) : turn;
    const waits = (car.carCalls.length + car.hallCalls.length) * (spec.doorTime * 2 + spec.dwell);
    const cost = travel / spec.speed + waits + (sameWay ? 0 : spec.dwell);
    if (cost < bestCost) {
      bestCost = cost;
      best = index;
    }
  });
  return best;
}
