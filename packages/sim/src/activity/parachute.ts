/**
 * The jump, from the briefing bench to the grass: a phase machine with real
 * falling in it.
 *
 * The founder: "an actual experience with a proper start, animation, camera,
 * descent and landing, not a button that plays a random animation." So the
 * jump is state, stepped by real seconds the caller measures, and everything
 * the scene shows is read off it: which phase, how high, how fast, where over
 * the field, which way the canopy faces, whether the flare came in time.
 *
 * Briefing, kit-up, boarding and the climb run on their own. At the door a
 * tandem goes on the instructor's count and a solo jumper presses Jump.
 * Freefall settles toward terminal speed. The instructor pulls on a tandem;
 * a solo jumper pulls, and the automatic opener fires if they do not, so
 * nobody is ever hurt. Under canopy the stick steers against a seeded wind.
 * A flare in the low window lands soft; a flare too high is wasted, and
 * no flare at all lands a roll on the grass. Distance from the target grades the jump.
 *
 * Pure: no timers and no `Math.random`. Metres, metres per second, radians
 * about Y with 0 facing +Z, the same angle the mover uses.
 */

import { PARACHUTE, type ActivityGrade } from '@roomate/content';
import { nextRandom, type RngState } from '../core/rng.js';

export type JumpKind = 'tandem' | 'solo';

export type JumpPhase =
  'briefing' | 'kit-up' | 'board' | 'climb' | 'door' | 'freefall' | 'canopy' | 'landed';

/** The phases in the order a jump runs them. */
export const JUMP_PHASES: readonly JumpPhase[] = [
  'briefing',
  'kit-up',
  'board',
  'climb',
  'door',
  'freefall',
  'canopy',
  'landed',
];

/** Who pulled: the player, the instructor on a tandem, or the automatic opener. */
export type PulledBy = 'player' | 'instructor' | 'auto';

export interface JumpLanding {
  /** Metres from the centre of the target. */
  readonly distance: number;
  /** Touched down slowly enough to stay on the feet. */
  readonly soft: boolean;
  readonly grade: ActivityGrade;
}

export interface JumpState {
  readonly kind: JumpKind;
  readonly phase: JumpPhase;
  /** Seconds spent in the current phase. */
  readonly phaseSeconds: number;
  /** Metres above the field. */
  readonly altitude: number;
  /** Falling speed, metres per second, downward positive. */
  readonly sink: number;
  /** Position over the field; the target is at the origin. */
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  /** The wind on the day, metres per second, as a vector. */
  readonly windX: number;
  readonly windZ: number;
  readonly pulledBy: PulledBy | null;
  /** Seconds left until the canopy flies, after the pull. */
  readonly inflating: number;
  readonly flared: boolean;
  /** The flare was pulled too high and is gone. */
  readonly flareSpent: boolean;
  readonly landing: JumpLanding | null;
  /** Real seconds handed in but not yet simulated: less than one tick. */
  readonly carry: number;
}

/** What the player does this step. Every field is optional in spirit: false and 0 do nothing. */
export interface JumpInput {
  readonly jump: boolean;
  readonly pull: boolean;
  readonly flare: boolean;
  /** -1 hard left to 1 hard right. */
  readonly steer: number;
}

export const NO_INPUT: JumpInput = { jump: false, pull: false, flare: false, steer: 0 };

/**
 * The physics runs in fixed ticks of this many seconds, whatever the frame
 * rate, and keeps the remainder for the next call. So the same inputs land
 * in the same place on a fast phone and a slow one.
 */
const TICK = 0.05;
/** Slack for the float sum of many small frames landing a hair under a tick. */
const TICK_SLACK = 1e-9;

/**
 * A jump on the bench, ready for the briefing. The wind is rolled from the
 * seed, and the pilot puts the load out upwind of the target by the spot
 * distance, so the wind carries a jumper toward it, as a real pilot would.
 */
export function createJump(kind: JumpKind, rng: RngState): { state: JumpState; rng: RngState } {
  const speedRoll = nextRandom(rng);
  const angleRoll = nextRandom(speedRoll.state);
  const speed = PARACHUTE.wind.min + speedRoll.value * (PARACHUTE.wind.max - PARACHUTE.wind.min);
  const angle = angleRoll.value * Math.PI * 2;
  const dirX = Math.sin(angle);
  const dirZ = Math.cos(angle);
  return {
    rng: angleRoll.state,
    state: {
      kind,
      phase: 'briefing',
      phaseSeconds: 0,
      altitude: 0,
      sink: 0,
      x: -dirX * PARACHUTE.spotDistance,
      z: -dirZ * PARACHUTE.spotDistance,
      heading: angle,
      windX: dirX * speed,
      windZ: dirZ * speed,
      pulledBy: null,
      inflating: 0,
      flared: false,
      flareSpent: false,
      landing: null,
      carry: 0,
    },
  };
}

/** Once the plane is up, there is no walking away. */
export function isAirborne(state: JumpState): boolean {
  return (
    state.phase === 'climb' ||
    state.phase === 'door' ||
    state.phase === 'freefall' ||
    state.phase === 'canopy'
  );
}

/** The one button the screen should offer now, if any. */
export function jumpPrompt(state: JumpState): 'jump' | 'pull' | 'flare' | null {
  if (state.kind === 'solo' && state.phase === 'door') return 'jump';
  if (state.kind === 'solo' && state.phase === 'freefall' && state.pulledBy === null) return 'pull';
  if (
    state.phase === 'canopy' &&
    state.inflating <= 0 &&
    !state.flared &&
    !state.flareSpent &&
    state.altitude <= PARACHUTE.flareWindow.from * 2
  ) {
    return 'flare';
  }
  return null;
}

function gradeLanding(distance: number, soft: boolean): ActivityGrade {
  const byDistance: ActivityGrade =
    distance <= PARACHUTE.grade.great
      ? 'great'
      : distance <= PARACHUTE.grade.decent
        ? 'decent'
        : 'rough';
  if (soft) return byDistance;
  return byDistance === 'great' ? 'decent' : 'rough';
}

/** The phases that run on their own: how long each lasts, and what follows it. */
const GROUND_PHASES: Partial<
  Record<JumpPhase, { readonly next: JumpPhase; readonly seconds: number }>
> = {
  briefing: { next: 'kit-up', seconds: PARACHUTE.phaseSeconds.briefing },
  'kit-up': { next: 'board', seconds: PARACHUTE.phaseSeconds['kit-up'] },
  board: { next: 'climb', seconds: PARACHUTE.phaseSeconds.board },
  climb: { next: 'door', seconds: PARACHUTE.phaseSeconds.climb },
};

function enter(state: JumpState, phase: JumpPhase): JumpState {
  return { ...state, phase, phaseSeconds: 0 };
}

function deploy(state: JumpState, by: PulledBy): JumpState {
  return { ...enter(state, 'canopy'), pulledBy: by, inflating: PARACHUTE.inflateSeconds };
}

function clampSteer(steer: number): number {
  if (!Number.isFinite(steer)) return 0;
  return Math.max(-1, Math.min(1, steer));
}

/**
 * The presses, which are moments rather than durations: they act at once,
 * before any time passes, so a press is never lost between two ticks.
 */
function applyPresses(s: JumpState, input: JumpInput): JumpState {
  if (s.kind === 'solo' && s.phase === 'door' && input.jump) return enter(s, 'freefall');
  if (s.kind === 'solo' && s.phase === 'freefall' && input.pull && s.pulledBy === null) {
    return deploy(s, 'player');
  }
  if (s.phase === 'canopy' && input.flare && s.inflating <= 0 && !s.flared && !s.flareSpent) {
    const inWindow =
      s.altitude <= PARACHUTE.flareWindow.from && s.altitude >= PARACHUTE.flareWindow.to;
    return inWindow ? { ...s, flared: true } : { ...s, flareSpent: true };
  }
  return s;
}

/** One fixed tick: the phases that run on their own, and the falling. */
function tick(state: JumpState, steer: number, dt: number): JumpState {
  const s = { ...state, phaseSeconds: state.phaseSeconds + dt };

  const ground = GROUND_PHASES[s.phase];
  if (ground !== undefined) {
    if (s.phaseSeconds < ground.seconds) {
      /* The climb takes the plane from the field to exit height. */
      if (s.phase === 'climb') {
        return { ...s, altitude: PARACHUTE.exitAltitude * (s.phaseSeconds / ground.seconds) };
      }
      return s;
    }
    const entered = enter(s, ground.next);
    return ground.next === 'door' ? { ...entered, altitude: PARACHUTE.exitAltitude } : entered;
  }

  if (s.phase === 'door') {
    const go = s.kind === 'tandem' && s.phaseSeconds >= PARACHUTE.tandemCountSeconds;
    return go ? enter(s, 'freefall') : s;
  }

  if (s.phase === 'freefall') {
    const speedFrac = s.sink / PARACHUTE.terminal;
    const sink = Math.min(
      PARACHUTE.terminal,
      s.sink + PARACHUTE.gravity * (1 - speedFrac * speedFrac) * dt,
    );
    const heading = s.heading + steer * PARACHUTE.turnRate * dt;
    const track = PARACHUTE.trackSpeed * Math.abs(steer);
    const moved: JumpState = {
      ...s,
      sink,
      heading,
      altitude: s.altitude - sink * dt,
      x: s.x + (Math.sin(heading) * track + s.windX) * dt,
      z: s.z + (Math.cos(heading) * track + s.windZ) * dt,
    };
    if (moved.kind === 'tandem' && moved.altitude <= PARACHUTE.tandemDeployAltitude) {
      return deploy(moved, 'instructor');
    }
    if (moved.altitude <= PARACHUTE.autoDeployAltitude) return deploy(moved, 'auto');
    return moved;
  }

  if (s.phase === 'canopy') {
    const flying = s.inflating <= 0;
    const inflating = Math.max(0, s.inflating - dt);
    let sink: number;
    let forward: number;
    if (!flying) {
      /* The canopy opening: the fall bleeds off over the inflation. */
      const t = 1 - inflating / PARACHUTE.inflateSeconds;
      sink = s.sink + (PARACHUTE.canopySink - s.sink) * t;
      forward = PARACHUTE.canopyForward * t;
    } else if (s.flared) {
      sink = PARACHUTE.flareSink;
      forward = PARACHUTE.flareForward;
    } else {
      sink = PARACHUTE.canopySink;
      forward = PARACHUTE.canopyForward;
    }
    const heading = flying ? s.heading + steer * PARACHUTE.turnRate * dt : s.heading;
    const altitude = s.altitude - sink * dt;
    const x = s.x + (Math.sin(heading) * forward + s.windX) * dt;
    const z = s.z + (Math.cos(heading) * forward + s.windZ) * dt;
    const moved: JumpState = {
      ...s,
      sink,
      heading,
      altitude,
      x,
      z,
      inflating,
    };
    if (altitude > 0) return moved;
    const distance = Math.hypot(x, z);
    const soft = sink <= PARACHUTE.softLanding;
    return {
      ...enter(moved, 'landed'),
      altitude: 0,
      landing: { distance, soft, grade: gradeLanding(distance, soft) },
    };
  }

  return s;
}

/**
 * Advance the jump by `dtSeconds` of real time. Presses act at once; the
 * rest runs in fixed ticks, with any remainder carried to the next call.
 */
export function stepJump(state: JumpState, input: JumpInput, dtSeconds: number): JumpState {
  if (state.phase === 'landed') return state;
  const steer = clampSteer(input.steer);
  let s = applyPresses(state, input);
  if (!(dtSeconds > 0)) return s;
  let carry = s.carry + dtSeconds;
  while (carry >= TICK - TICK_SLACK && s.phase !== 'landed') {
    s = tick(s, steer, TICK);
    carry -= TICK;
  }
  return { ...s, carry: s.phase === 'landed' ? 0 : Math.max(0, carry) };
}

/**
 * On a tandem the instructor flies. Whatever the student does not do, the
 * instructor does: steers the canopy for the ring when nobody is steering,
 * and flares at the bottom of the window when nobody flared. A student who
 * steers or flares is listened to. Solo jumpers get no help.
 */
export function tandemAssist(state: JumpState, input: JumpInput): JumpInput {
  if (state.kind !== 'tandem' || state.phase !== 'canopy') return input;
  let steer = input.steer;
  if (steer === 0 && state.inflating <= 0) {
    const wanted = Math.atan2(-state.x, -state.z);
    const diff = Math.atan2(Math.sin(wanted - state.heading), Math.cos(wanted - state.heading));
    steer = clampSteer(diff * 2);
  }
  const lowInWindow =
    state.altitude <= PARACHUTE.flareWindow.to + 3 && state.altitude >= PARACHUTE.flareWindow.to;
  const flare = input.flare || (lowInWindow && !state.flared && !state.flareSpent);
  return { ...input, steer, flare };
}
