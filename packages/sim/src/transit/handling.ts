/**
 * The driver's half of a drive: one stick into a throttle and a wheel, how
 * the body leans, and what the traffic sees of the car.
 *
 * Pure, like `driving.ts`: metres, radians and seconds in and out, no clock
 * and no randomness. Tuning is `DRIVE_FEEL` in `packages/content`.
 */

import { DRIVE_FEEL, DRIVING, type VehicleKind } from '@roomate/content';
import type { Bump } from './driveAmong.js';
import type { DriveInput, DriveState, Spot } from './driving.js';

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value));
}

/**
 * The stick, as a car reads it: point where you want to go.
 *
 * The stick arrives in world metres (the camera's bearing is already taken
 * out of it). Any push that is not behind the car is "go": full pull, with
 * the wheel turned by how far off the nose the thumb points, so a car at
 * rest with the stick held sideways pulls away and comes round to that
 * heading rather than sitting still. A push behind the car is "back": the
 * brake while it still rolls forward, reverse once it has stopped, the
 * tail swinging to the side the thumb is on.
 */
export function stickToDrive(
  stick: { readonly x: number; readonly z: number },
  state: Pick<DriveState, 'facing' | 'speedMps'>,
  brake: boolean,
): DriveInput {
  const push = Math.min(1, Math.hypot(stick.x, stick.z));
  if (push < DRIVE_FEEL.stickDeadzone) return { throttle: 0, steer: 0, brake };
  const sin = Math.sin(state.facing);
  const cos = Math.cos(state.facing);
  const along = stick.x * sin + stick.z * cos;
  const across = stick.x * cos - stick.z * sin;
  /* 0 is dead ahead; positive is toward the car's +X side, its left. */
  const angle = Math.atan2(across, along);
  const reversing = state.speedMps < -DRIVING.stoppedMps;
  const cone = reversing ? DRIVE_FEEL.reverseHoldRad : DRIVE_FEEL.reverseConeRad;
  if (Math.abs(angle) <= cone) {
    return { throttle: push, steer: clamp(angle / DRIVE_FEEL.fullLockRad, -1, 1), brake };
  }
  /* Behind. Still rolling forward: that is the brake, in a straight line. */
  if (state.speedMps > DRIVING.stoppedMps) return { throttle: 0, steer: 0, brake: true };
  const offTail = (Math.PI - Math.abs(angle)) * Math.sign(angle);
  return { throttle: -push, steer: clamp(offTail / DRIVE_FEEL.fullLockRad, -1, 1), brake };
}

/** How far the body is over on its springs, in radians. */
export interface Lean {
  /** About the car's length. Positive drops the +X side, the car's left. */
  readonly roll: number;
  /** About the car's width. Positive drops the nose. */
  readonly pitch: number;
}

export const LEVEL: Lean = { roll: 0, pitch: 0 };

/**
 * Where the body wants to lean after one step: out of the turn it is
 * making (into it, on two wheels), nose down when it slows, nose up when it pulls. A picture of the
 * forces, capped small, and never a rule: nothing reads it but the drawing.
 */
export function leanOf(
  before: DriveState,
  after: DriveState,
  seconds: number,
  kind?: Pick<VehicleKind, 'wheels'>,
): Lean {
  if (seconds <= 0) return LEVEL;
  const l = DRIVE_FEEL.lean;
  const pull = (Math.abs(after.speedMps) - Math.abs(before.speedMps)) / seconds;
  const yaw = (after.facing - before.facing) / seconds;
  /* Turning left (facing grows) throws the body to the right: roll negative. */
  const sideways = yaw * Math.abs(after.speedMps);
  const forwards = after.speedMps < 0 ? -1 : 1;
  /* A bicycle or a motorbike is balanced, not sprung: it leans into the turn. */
  const roll =
    kind?.wheels === 2
      ? clamp(sideways * l.twoWheelRollPerMps2, -l.twoWheelRollMaxRad, l.twoWheelRollMaxRad)
      : clamp(-sideways * l.rollPerMps2, -l.rollMaxRad, l.rollMaxRad);
  return {
    roll: roll + 0,
    pitch: clamp(-pull * l.pitchPerMps2 * forwards, -l.pitchMaxRad, l.pitchMaxRad) + 0,
  };
}

/** The body on its springs: where it is, and how fast each part is moving. */
export interface Springs extends Lean {
  /** How far the body is up on its springs, metres. */
  readonly heave: number;
  readonly rollRate: number;
  readonly pitchRate: number;
  readonly heaveRate: number;
}

export const AT_REST_ON_SPRINGS: Springs = {
  roll: 0,
  pitch: 0,
  heave: 0,
  rollRate: 0,
  pitchRate: 0,
  heaveRate: 0,
};

/** No spring is stepped further than this in one go: past it a stiff one runs away. */
const SPRING_STEP_S = 1 / 60;

/** One step of the body on its springs, toward the lean its forces ask for. */
export function stepSprings(
  from: Springs,
  want: Lean,
  seconds: number,
  kind?: Pick<VehicleKind, 'wheels'>,
): Springs {
  const s = DRIVE_FEEL.springs;
  const damping = kind?.wheels === 2 ? s.twoWheelDamping : s.damping;
  const steps = Math.max(1, Math.ceil(seconds / SPRING_STEP_S));
  const dt = Math.max(0, seconds) / steps;
  let { roll, pitch, heave, rollRate, pitchRate, heaveRate } = from;
  const pull = (at: number, rate: number, to: number, slack: number): number =>
    rate + (s.stiffness * s.stiffness * (to - at) - 2 * slack * s.stiffness * rate) * dt;
  for (let k = 0; k < steps; k += 1) {
    rollRate = pull(roll, rollRate, want.roll, damping);
    pitchRate = pull(pitch, pitchRate, want.pitch, s.damping);
    heaveRate = pull(heave, heaveRate, 0, s.damping);
    roll += rollRate * dt;
    pitch += pitchRate * dt;
    heave = clamp(heave + heaveRate * dt, -s.heaveMaxM, s.heaveMaxM);
  }
  return { roll, pitch, heave, rollRate, pitchRate, heaveRate };
}

/** What a bump does to the body: a kerb throws it up, a wall or a bumper nods the nose. */
export function kickSprings(from: Springs, bump: Bump, forwards: boolean): Springs {
  const s = DRIVE_FEEL.springs;
  if (bump.what === 'kerb') {
    const up = Math.min(s.kickMax, bump.speedMps * s.kerbKick);
    return {
      ...from,
      heaveRate: from.heaveRate + up,
      pitchRate: from.pitchRate - up * (forwards ? 1 : -1),
    };
  }
  const nod = Math.min(s.kickMax, bump.speedMps * s.bumpNod);
  return { ...from, pitchRate: from.pitchRate + nod * (forwards ? 1 : -1) };
}

/** The shiver of the road under the wheels, metres, `coveredM` into the drive. */
export function roadShiver(coveredM: number, speedShare: number): number {
  const s = DRIVE_FEEL.springs;
  const [long, short] = s.roadWaveM;
  const wave =
    Math.sin((coveredM / long) * Math.PI * 2) * 0.6 +
    Math.sin((coveredM / short) * Math.PI * 2) * 0.4;
  return wave * s.roadM * clamp(speedShare, 0, 1) + 0;
}

/** A point of a driven car's body, with the way the car points. */
export interface BodySpot extends Spot {
  /** So a vehicle passing alongside in its own lane is not held up by it. */
  readonly facing: number;
  /** So one behind it leaves the player's lens its place. */
  readonly roomM: number;
}

/**
 * The driven car as the traffic sees it: points down both flanks, nose to
 * tail, close enough together that no vehicle's corridor can pass between
 * two of them. A single point at the middle let a van stop with its bonnet
 * in the player's boot.
 */
export function bodySpots(state: DriveState, kind: VehicleKind): readonly BodySpot[] {
  const sin = Math.sin(state.facing);
  const cos = Math.cos(state.facing);
  const rows = Math.max(2, Math.ceil(kind.length / DRIVE_FEEL.bodySpotEveryM) + 1);
  const half = kind.width / 2;
  const spots: BodySpot[] = [];
  for (let row = 0; row < rows; row += 1) {
    const along = -kind.length / 2 + (kind.length * row) / (rows - 1);
    for (const side of half > DRIVE_FEEL.bodySpotEveryM / 2 ? [-half, half] : [0]) {
      spots.push({
        x: state.x + sin * along + cos * side,
        z: state.z + cos * along - sin * side,
        facing: state.facing,
        roomM: DRIVE_FEEL.roomBehindM,
      });
    }
  }
  return spots;
}

/** The speed a player reads, in whole kilometres an hour. */
export function readoutKph(speedMps: number): number {
  const speed = Math.abs(speedMps);
  return speed <= DRIVE_FEEL.readoutZeroMps ? 0 : Math.round(speed * 3.6);
}
