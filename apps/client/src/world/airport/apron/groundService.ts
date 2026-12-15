/**
 * Where the ground vehicles are, from where the aircraft are.
 *
 * Every parked aircraft is turned round by the same crew in the same order:
 * belt loaders at the holds and baggage trains beside them, a fuel truck at
 * the right wing, a catering truck whose box climbs to the right rear door,
 * stairs at a remote stand's door, and a pushback tug that comes to the nose
 * before the push and pushes it out. A follow-me car leads every arrival in.
 *
 * Each vehicle drives in from its own side of the aircraft, works, and
 * drives away again, on shares of the aircraft's time on the stand, so the
 * whole apron is a pure function of the aircraft poses: the same sim minute
 * always draws the same scene.
 */

import { AIRFRAMES, STANDS, type AirframeDef } from '@roomate/content';
import type { AircraftPose } from '@roomate/sim';

export type VehicleKind =
  | 'tug'
  | 'cart'
  | 'belt-loader'
  | 'fuel-truck'
  | 'catering-truck'
  | 'catering-box'
  | 'scissor'
  | 'stair-truck'
  | 'stairs'
  | 'pushback'
  | 'follow-me'
  | 'cone';

export const VEHICLE_KINDS: readonly VehicleKind[] = [
  'tug',
  'cart',
  'belt-loader',
  'fuel-truck',
  'catering-truck',
  'catering-box',
  'scissor',
  'stair-truck',
  'stairs',
  'pushback',
  'follow-me',
  'cone',
];

export interface VehiclePlacement {
  readonly kind: VehicleKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians: 0 faces +z, π/2 faces +x, like the aircraft. */
  readonly yaw: number;
  /** Stretch upward (the scissor lift's height; the stairs' reach). */
  readonly rise: number;
}

/** Seconds a vehicle takes to drive in from its staging point, and the distance it covers. */
export const DRIVE_SECONDS = 14;
const DRIVE_METRES = 34;
/** The pushback tug is at the nose this long before the push. */
const TUG_LEAD_SECONDS = 50;
/** The follow-me car runs this far ahead of the aircraft it leads in. */
const FOLLOW_AHEAD = 44;
/** The standard stairs reach a door this high; taller doors stretch them. */
export const STAIRS_REACH = 3;
/** The catering box's floor at rest, on the truck. */
export const CATERING_REST = 1.3;
/** Cart spacing behind a baggage tug. */
const CART_GAP = 3.7;

/** One job on a turnaround: where, which way, and for what share of the time parked. */
interface Job {
  readonly kinds: readonly VehicleKind[];
  /** Spacing of the chain behind the first vehicle (a tug's carts). */
  readonly chain?: number;
  /** Where it stops, in the aircraft's frame: x to the left (door side), z to the nose. */
  readonly at: (frame: AirframeDef) => readonly [number, number];
  /** Its yaw at work, relative to the nose. */
  readonly yaw: number;
  /** Shares of the parked time it arrives and leaves. */
  readonly from: number;
  readonly to: number;
  readonly remoteOnly?: boolean;
}

const RIGHT = -Math.PI / 2;
const NOSE = 0;

const JOBS: readonly Job[] = [
  /* Belt loaders at the forward and aft holds, the belt rising to the fuselage. */
  {
    kinds: ['belt-loader'],
    at: (f) => [-f.radius - 3.4, f.length * 0.22],
    yaw: -RIGHT,
    from: 0.04,
    to: 0.86,
  },
  {
    kinds: ['belt-loader'],
    at: (f) => [-f.radius - 3.4, -f.length * 0.2],
    yaw: -RIGHT,
    from: 0.06,
    to: 0.84,
  },
  /* A baggage train beside each, the tug toward the nose. */
  {
    kinds: ['tug', 'cart', 'cart', 'cart'],
    chain: CART_GAP,
    at: (f) => [-f.radius - 9, f.length * 0.22 + 4],
    yaw: NOSE,
    from: 0.1,
    to: 0.5,
  },
  {
    kinds: ['tug', 'cart', 'cart'],
    chain: CART_GAP,
    at: (f) => [-f.radius - 9, -f.length * 0.2 + 2],
    yaw: NOSE,
    from: 0.45,
    to: 0.82,
  },
  /* The fuel truck under the right wing, behind the engine. */
  {
    kinds: ['fuel-truck'],
    at: (f) => [-f.radius - f.span * 0.2, f.length * (0.5 - f.wingAt) - f.rootChord * 1.2],
    yaw: NOSE,
    from: 0.2,
    to: 0.62,
  },
  /* The catering truck at the right rear door. */
  {
    kinds: ['catering-truck'],
    at: (f) => [-f.radius - 4.2, -f.length * 0.36],
    yaw: -RIGHT,
    from: 0.16,
    to: 0.58,
  },
  /* Stairs to the front door at a remote stand. */
  {
    kinds: ['stair-truck'],
    at: (f) => [f.radius + 3.2, f.length / 2 - f.doorAt],
    yaw: RIGHT,
    from: 0.02,
    to: 0.92,
    remoteOnly: true,
  },
];

/** A point in an aircraft's frame, on the ground. */
function toWorld(pose: AircraftPose, lx: number, lz: number): [number, number] {
  const c = Math.cos(pose.heading);
  const s = Math.sin(pose.heading);
  return [pose.x + lx * c + lz * s, pose.z - lx * s + lz * c];
}

function smooth(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

/** How far in from the staging point a vehicle is: 0 away, 1 at work. */
function arrival(seconds: number, length: number, from: number, to: number): number {
  const start = length * from;
  const end = length * to;
  if (seconds < start || seconds > end + DRIVE_SECONDS) return -1;
  return Math.min(
    smooth((seconds - start) / DRIVE_SECONDS),
    1 - smooth((seconds - end) / DRIVE_SECONDS),
  );
}

const remoteStands = new Set(STANDS.filter((s) => s.kind === 'remote').map((s) => s.id));

/** The vehicles working one parked aircraft. */
function turnaround(pose: AircraftPose, out: VehiclePlacement[]): void {
  const frame = AIRFRAMES[pose.airframe];
  const staying = !Number.isFinite(pose.phaseLength);
  const remote = remoteStands.has(pose.standId);
  for (const job of JOBS) {
    if (job.remoteOnly === true && !remote) continue;
    /* An aircraft parked all day keeps only its stairs. */
    if (staying && job.remoteOnly !== true) continue;
    const k = staying ? 1 : arrival(pose.phaseSeconds, pose.phaseLength, job.from, job.to);
    if (k < 0) continue;
    const [lx, lz] = job.at(frame);
    /* Driving in from its own side: the work yaw settles over the last part of the drive. */
    const side = lx < 0 ? -1 : 1;
    const driveX = lx + side * (1 - k) * DRIVE_METRES;
    const settle = smooth((k - 0.6) / 0.4);
    const travelling = side < 0 ? -RIGHT : RIGHT;
    const yawLocal = travelling + (job.yaw - travelling) * settle;
    job.kinds.forEach((kind, i) => {
      const back = (job.chain ?? 0) * i;
      const cx = driveX - Math.sin(yawLocal) * back;
      const cz = lz - Math.cos(yawLocal) * back;
      const [x, z] = toWorld(pose, cx, cz);
      const yaw = pose.heading + yawLocal;
      if (kind === 'catering-truck') {
        const lift = settle * smooth((k - 0.85) / 0.15);
        const doorSill = frame.bodyY - frame.radius * 0.35;
        const floor = CATERING_REST + (doorSill - CATERING_REST) * lift;
        out.push({ kind, x, y: 0, z, yaw, rise: 1 });
        out.push({ kind: 'scissor', x, y: 0.9, z, yaw, rise: Math.max(0.15, floor - 0.9) });
        out.push({ kind: 'catering-box', x, y: floor, z, yaw, rise: 1 });
        return;
      }
      if (kind === 'stair-truck') {
        const sill = frame.bodyY - frame.radius * 0.35;
        out.push({ kind, x, y: 0, z, yaw, rise: 1 });
        out.push({
          kind: 'stairs',
          x,
          y: 0,
          z,
          yaw,
          rise: (sill / STAIRS_REACH) * (0.6 + 0.4 * settle),
        });
        return;
      }
      out.push({ kind, x, y: 0, z, yaw, rise: 1 });
    });
  }
  /* Cones at the wing tips and the nose, while it is parked. */
  for (const [lx, lz] of [
    [frame.span / 2 + 1, frame.length * (0.5 - frame.wingAt) - frame.rootChord],
    [-frame.span / 2 - 1, frame.length * (0.5 - frame.wingAt) - frame.rootChord],
    [0, frame.length / 2 + 1.5],
    [0, -frame.length / 2 - 1.5],
  ] as const) {
    const [x, z] = toWorld(pose, lx, lz);
    out.push({ kind: 'cone', x, y: 0, z, yaw: 0, rise: 1 });
  }
}

/** The pushback tug, from before the push until it lets go. */
function pushback(pose: AircraftPose, out: VehiclePlacement[]): void {
  const frame = AIRFRAMES[pose.airframe];
  const nose = frame.length / 2 + 3.6;
  let lx = 0;
  let lz = nose;
  if (pose.phase === 'parked') {
    if (!Number.isFinite(pose.phaseLength)) return;
    const left = pose.phaseLength - pose.phaseSeconds;
    if (left > TUG_LEAD_SECONDS) return;
    /* It drives in from the right and swings round to face the nose gear. */
    const k = smooth((TUG_LEAD_SECONDS - left) / DRIVE_SECONDS);
    lx = -(1 - k) * DRIVE_METRES;
    lz = nose + (1 - k) * 6;
  } else if (pose.phase === 'push-hold') {
    /* Unhitched, it backs off to the right and leaves. */
    const k = smooth(pose.phaseSeconds / DRIVE_SECONDS);
    lx = -k * DRIVE_METRES;
    lz = nose + k * 4;
    if (pose.phaseSeconds > DRIVE_SECONDS * 1.5) return;
  } else if (pose.phase !== 'pushback') {
    return;
  }
  const [x, z] = toWorld(pose, lx, lz);
  out.push({ kind: 'pushback', x, y: 0, z, yaw: pose.heading + Math.PI, rise: 1 });
}

/** The follow-me car leading an arrival to its stand. */
function followMe(pose: AircraftPose, out: VehiclePlacement[]): void {
  if (pose.phase !== 'taxi-in') return;
  /* It pulls away once the aircraft is nearly on the stand. */
  const left = pose.phaseLength - pose.phaseSeconds;
  if (left < 12) return;
  const [x, z] = toWorld(pose, 0, FOLLOW_AHEAD);
  out.push({ kind: 'follow-me', x, y: 0, z, yaw: pose.heading, rise: 1 });
}

/** Every ground vehicle on the apron for these aircraft. */
export function groundVehicles(aircraft: readonly AircraftPose[]): VehiclePlacement[] {
  const out: VehiclePlacement[] = [];
  for (const pose of aircraft) {
    if (pose.phase === 'parked') turnaround(pose, out);
    pushback(pose, out);
    followMe(pose, out);
  }
  return out;
}
