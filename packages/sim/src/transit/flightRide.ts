/**
 * The flight, as a pure function of time (`FLIGHT_RIDE` in content):
 * seconds in, everything the cabin draws out. No clock, no randomness.
 *
 * He walks the jet bridge, comes through the door, walks the aisle to his
 * row, side-steps in, sits, belts up (click), the seatbelt sign comes on
 * (chime), the aircraft taxis, rolls, climbs, the sign goes off (chime),
 * the trolley comes out, the sign comes on for the descent (chime), the
 * wheels touch, it taxis in, the sign goes off at the gate (chime), he
 * undoes the belt (click), stands, and walks back out the way he came.
 * The client plays a chime when `sign` flips and a click when `belted` does.
 */

import { FLIGHT_RIDE, flightSeatPlaces, type FlightSeatPlaces } from '@roomate/content';
import { alongPath } from './trainRide.js';

export type FlightRidePhase =
  | 'boarding'
  | 'sitting'
  | 'belting'
  | 'taxi'
  | 'takeoff'
  | 'climb'
  | 'cruise'
  | 'descent'
  | 'landing'
  | 'taxi-in'
  | 'unbelting'
  | 'rising'
  | 'leaving'
  | 'done';

/** What his body is doing: the client picks the clip from this. */
export type FlightRidePose = 'walk' | 'stand' | 'sit-down' | 'seated' | 'belt' | 'unbelt' | 'rise';

export interface FlightRidePlayer {
  readonly x: number;
  readonly z: number;
  /** Radians, 0 is the nose (+z). */
  readonly facing: number;
  /** Metres a second, for the walk clip. */
  readonly speed: number;
  readonly pose: FlightRidePose;
  /** Inside the cabin (the aisle walk), not on the bridge. */
  readonly aboard: boolean;
}

export interface FlightRideFrame {
  readonly phase: FlightRidePhase;
  readonly player: FlightRidePlayer;
  /** The belt across his lap is done up. */
  readonly belted: boolean;
  /**
   * How far round his front the belt is drawn, nought to one: pulled across
   * from the anchors as he reaches for it, done up at the click, let go
   * after the unclick. Null while it lies on the seat.
   */
  readonly beltDrawn: number | null;
  /** The seatbelt sign is lit. */
  readonly sign: boolean;
  /** Off the ground: the windows show cloud. */
  readonly airborne: boolean;
  /** Nose up, radians. */
  readonly pitch: number;
  /** 0 to 1: how hard the floor shakes (the runway, the touchdown). */
  readonly rumble: number;
  /** The trolley and the crew are out in the aisle. */
  readonly service: boolean;
  /** 0 to 1: how far through the ride. */
  readonly progress: number;
}

export interface FlightRideBeats {
  readonly inAisle: number;
  readonly atAisle: number;
  readonly inRow: number;
  readonly atStand: number;
  readonly sitDown: number;
  readonly seated: number;
  readonly belt: number;
  readonly clicked: number;
  readonly signOn: number;
  readonly roll: number;
  readonly liftOff: number;
  readonly signOff: number;
  readonly service: number;
  readonly descent: number;
  readonly flare: number;
  readonly touchdown: number;
  readonly taxiIn: number;
  readonly gate: number;
  readonly unbelt: number;
  readonly unclicked: number;
  readonly rise: number;
  readonly risen: number;
  readonly out: number;
  readonly end: number;
}

const R = FLIGHT_RIDE;
type Point = readonly [number, number];

function dist(a: Point, b: Point): number {
  return Math.hypot(b[0] - a[0], b[1] - a[1]);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function ease(u: number): number {
  const c = clamp01(u);
  return c * c * (3 - 2 * c);
}

/** Facing he turns to between two headings, shortest way, by `u`. */
function turnTo(from: number, to: number, u: number): number {
  let d = to - from;
  while (d > Math.PI) d -= 2 * Math.PI;
  while (d < -Math.PI) d += 2 * Math.PI;
  return from + d * ease(u);
}

function heading(a: Point, b: Point): number {
  return Math.atan2(b[0] - a[0], b[1] - a[1]);
}

/** The aisle pace for this row: careful, but never a trek to the back. */
function aislePace(p: FlightSeatPlaces): number {
  const metres = dist(p.entry, p.bulkhead) + dist(p.bulkhead, p.aisle);
  return Math.max(R.aisleMps, metres / R.aisleMaxSeconds);
}

/** Seconds at which each beat happens, for one seat. */
export function flightRideBeats(row: number, seat: number): FlightRideBeats {
  const p = flightSeatPlaces(row, seat);
  const pace = aislePace(p);
  const inAisle = (dist(p.bridge, p.door) + dist(p.door, p.entry)) / R.walkMps;
  const atAisle = inAisle + (dist(p.entry, p.bulkhead) + dist(p.bulkhead, p.aisle)) / pace;
  const inRow = atAisle + R.turnSeconds;
  const atStand = inRow + dist(p.aisle, p.stand) / R.sideMps;
  const sitDown = atStand + R.turnSeconds;
  const seated = sitDown + R.sitSeconds;
  const belt = seated + R.settleSeconds;
  const clicked = belt + R.beltClickAt;
  const signOn = clicked + R.signOnAfter;
  const roll = signOn + R.taxiSeconds;
  const liftOff = roll + R.rollSeconds;
  const signOff = liftOff + R.climbSeconds;
  const service = signOff + R.serviceAfter;
  const descent = signOff + R.cruiseSeconds;
  const flare = descent + R.descentSeconds - R.flareSeconds;
  const touchdown = descent + R.descentSeconds;
  const taxiIn = touchdown + R.rolloutSeconds;
  const gate = taxiIn + R.taxiInSeconds;
  const unbelt = gate + R.unbeltAfter;
  const unclicked = unbelt + R.unbeltClickAt;
  const rise = unbelt + R.unbeltSeconds;
  const risen = rise + R.riseSeconds;
  const out =
    risen +
    R.turnSeconds +
    dist(p.stand, p.aisle) / R.sideMps +
    R.turnSeconds +
    (dist(p.aisle, p.bulkhead) + dist(p.bulkhead, p.entry)) / pace;
  const end = out + (dist(p.entry, p.door) + dist(p.door, p.bridge)) / R.walkMps;
  return {
    inAisle,
    atAisle,
    inRow,
    atStand,
    sitDown,
    seated,
    belt,
    clicked,
    signOn,
    roll,
    liftOff,
    signOff,
    service,
    descent,
    flare,
    touchdown,
    taxiIn,
    gate,
    unbelt,
    unclicked,
    rise,
    risen,
    out,
    end,
  };
}

/** The whole ride, seconds, for one seat. */
export function flightRideSeconds(row: number, seat: number): number {
  return flightRideBeats(row, seat).end;
}

function walk(
  path: readonly Point[],
  metres: number,
  speed: number,
  aboard: boolean,
): FlightRidePlayer {
  return { ...alongPath(path, metres), speed, pose: 'walk', aboard };
}

function player(p: FlightSeatPlaces, b: FlightRideBeats, t: number): FlightRidePlayer {
  const pace = aislePace(p);
  const side = heading(p.aisle, p.stand);
  if (t < b.inAisle) {
    return walk(
      [p.bridge, p.door, p.entry],
      t * R.walkMps,
      R.walkMps,
      t * R.walkMps > dist(p.bridge, p.door),
    );
  }
  if (t < b.atAisle) {
    return walk([p.entry, p.bulkhead, p.aisle], (t - b.inAisle) * pace, pace, true);
  }
  if (t < b.inRow) {
    const [x, z] = p.aisle;
    return {
      x,
      z,
      facing: turnTo(Math.PI, side, (t - b.atAisle) / R.turnSeconds),
      speed: 0,
      pose: 'stand',
      aboard: true,
    };
  }
  if (t < b.atStand) {
    return walk([p.aisle, p.stand], (t - b.inRow) * R.sideMps, R.sideMps, true);
  }
  if (t < b.sitDown) {
    const [x, z] = p.stand;
    return {
      x,
      z,
      facing: turnTo(side, 0, (t - b.atStand) / R.turnSeconds),
      speed: 0,
      pose: 'stand',
      aboard: true,
    };
  }
  if (t < b.rise) {
    const into = t - b.sitDown;
    const back = ease((into - R.sitBackFrom) / (R.sitBackTo - R.sitBackFrom));
    const pose: FlightRidePose =
      t < b.seated
        ? 'sit-down'
        : t >= b.belt && t < b.belt + R.beltSeconds
          ? 'belt'
          : t >= b.unbelt
            ? 'unbelt'
            : 'seated';
    return {
      x: p.stand[0] + (p.seat[0] - p.stand[0]) * back,
      z: p.stand[1] + (p.seat[1] - p.stand[1]) * back,
      facing: 0,
      speed: 0,
      pose,
      aboard: true,
    };
  }
  if (t < b.risen) {
    const up = ease((t - b.rise) / R.riseSeconds);
    return {
      x: p.seat[0] + (p.stand[0] - p.seat[0]) * up,
      z: p.seat[1] + (p.stand[1] - p.seat[1]) * up,
      facing: 0,
      speed: 0,
      pose: 'rise',
      aboard: true,
    };
  }
  const back = heading(p.stand, p.aisle);
  const turned = b.risen + R.turnSeconds;
  if (t < turned) {
    const [x, z] = p.stand;
    return {
      x,
      z,
      facing: turnTo(0, back, (t - b.risen) / R.turnSeconds),
      speed: 0,
      pose: 'stand',
      aboard: true,
    };
  }
  const inAisle = turned + dist(p.stand, p.aisle) / R.sideMps;
  if (t < inAisle) return walk([p.stand, p.aisle], (t - turned) * R.sideMps, R.sideMps, true);
  const facedFront = inAisle + R.turnSeconds;
  if (t < facedFront) {
    const [x, z] = p.aisle;
    return {
      x,
      z,
      facing: turnTo(back, 0, (t - inAisle) / R.turnSeconds),
      speed: 0,
      pose: 'stand',
      aboard: true,
    };
  }
  if (t < b.out) return walk([p.aisle, p.bulkhead, p.entry], (t - facedFront) * pace, pace, true);
  const metres = (t - b.out) * R.walkMps;
  const total = dist(p.entry, p.door) + dist(p.door, p.bridge);
  return walk(
    [p.entry, p.door, p.bridge],
    Math.min(metres, total),
    metres < total ? R.walkMps : 0,
    metres < dist(p.entry, p.door),
  );
}

function phaseAt(b: FlightRideBeats, t: number): FlightRidePhase {
  const order: readonly (readonly [number, FlightRidePhase])[] = [
    [b.sitDown, 'boarding'],
    [b.belt, 'sitting'],
    [b.signOn, 'belting'],
    [b.roll, 'taxi'],
    [b.liftOff, 'takeoff'],
    [b.signOff, 'climb'],
    [b.descent, 'cruise'],
    [b.touchdown, 'descent'],
    [b.taxiIn, 'landing'],
    [b.unbelt, 'taxi-in'],
    [b.rise, 'unbelting'],
    [b.risen, 'rising'],
    [b.end, 'leaving'],
  ];
  for (const [until, phase] of order) if (t < until) return phase;
  return 'done';
}

/** The pitch, radians: up through the climb, level in the cruise, a little down, flared, level. */
function pitchAt(b: FlightRideBeats, t: number): number {
  const up = (R.climbPitchDeg * Math.PI) / 180;
  const down = (R.descentPitchDeg * Math.PI) / 180;
  if (t < b.liftOff - 0.6 || t >= b.touchdown) return 0;
  if (t < b.liftOff + 1.5) return up * ease((t - (b.liftOff - 0.6)) / 2.1);
  if (t < b.signOff - 1.5) return up;
  if (t < b.signOff) return up * (1 - ease((t - (b.signOff - 1.5)) / 1.5));
  if (t < b.descent) return 0;
  if (t < b.flare) return down * ease((t - b.descent) / 1.5);
  return down + (up * 0.4 - down) * ease((t - b.flare) / R.flareSeconds);
}

function rumbleAt(b: FlightRideBeats, t: number): number {
  if (t >= b.roll && t < b.liftOff)
    return R.rollRumble * (0.4 + 0.6 * ((t - b.roll) / R.rollSeconds));
  if (t >= b.touchdown && t < b.taxiIn) {
    const since = t - b.touchdown;
    const jolt = R.touchdownJolt * Math.exp(-since * 4);
    return Math.max(jolt, R.rollRumble * (1 - since / R.rolloutSeconds));
  }
  return 0;
}

/** How far the belt is drawn round him at `t` (`FlightRideFrame.beltDrawn`). */
function beltDrawnAt(b: FlightRideBeats, t: number): number | null {
  const reach = b.belt + R.beltReachAt;
  if (t < reach) return null;
  if (t < b.clicked)
    return R.beltHeldShare + (1 - R.beltHeldShare) * ((t - reach) / (b.clicked - reach));
  if (t < b.unclicked) return 1;
  const since = t - b.unclicked;
  if (since < R.beltLetGoSeconds) {
    return 1 - (1 - R.beltHeldShare) * (since / R.beltLetGoSeconds);
  }
  return null;
}

/**
 * The flight at `seconds`, for the seat (`row` from the front, `seat` 0 to
 * 5). `sitAhead` is where his build puts him on the cushion
 * (`cabinSitForward`); the beats are the same for every build.
 */
export function flightRideAt(
  seconds: number,
  row: number,
  seat: number,
  sitAhead?: number,
): FlightRideFrame {
  const places = flightSeatPlaces(row, seat, sitAhead);
  const b = flightRideBeats(row, seat);
  const t = Math.max(0, seconds);
  return {
    phase: phaseAt(b, t),
    player: player(places, b, t),
    belted: t >= b.clicked && t < b.unclicked,
    beltDrawn: beltDrawnAt(b, t),
    sign: (t >= b.signOn && t < b.signOff) || (t >= b.descent && t < b.gate),
    airborne: t >= b.liftOff && t < b.touchdown,
    pitch: pitchAt(b, t),
    rumble: rumbleAt(b, t),
    service: t >= b.service && t < b.descent,
    progress: clamp01(t / b.end),
  };
}
