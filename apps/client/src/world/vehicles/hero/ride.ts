/**
 * The trip, as a pure function of time: what the films shoot and the
 * studio plays (`HERO_CAR.ride`). No React and no three.js: seconds in,
 * the car's state and each rider's place out, all in the car's own frame.
 *
 * The crew walk up one after another; each door opens as its rider reaches
 * for it; he climbs in (`car-enter`) onto his seat, legs forward into the
 * footwell, and the door shuts behind him. Once every door is shut the
 * belts go on with a click each, the engine starts and the dash sweeps up,
 * and the car pulls away, cruises, and pulls up at the kerb. The engine
 * goes off, the belts come off, the doors open, out they climb
 * (`car-exit`), the doors shut, and off they walk. The car's road
 * position is metres along its nose, so a caller lays the trip on any
 * street.
 */

import {
  HERO_CAR,
  HERO_DRIVER_FORWARD_M,
  HERO_DRIVER_RAISE_M,
  HERO_DOORS,
  HERO_SEATS,
  carSeatRow,
  type CharacterClip,
  type Expression,
  type HeroDoor,
  type HeroSeat,
} from '@roomate/content';
import type { RestFrame } from '@roomate/sim';
import { PARKED, type HeroCarState } from './heroCar.ts';

export interface Passenger {
  readonly seat: HeroSeat;
  /** Boarding order: lower gets in first. */
  readonly order: number;
}

export interface PassengerPose {
  /** Standing place, in the car's frame. */
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  /** Walking speed, metres a second, for the walk clip. */
  readonly speed: number;
  /** The seat, while he is getting in, sat, or getting out; null on his feet. */
  readonly rest: RestFrame | null;
  readonly clip: CharacterClip | null;
  readonly expression: Expression | null;
  /** His belt is done up. */
  readonly belted: boolean;
}

export interface RideFrame {
  readonly car: HeroCarState;
  /** Metres the car has driven along its nose. */
  readonly along: number;
  readonly speedMps: number;
  /** The engine is running. */
  readonly engine: boolean;
  readonly passengers: readonly PassengerPose[];
}

const R = HERO_CAR.ride;

/**
 * The seat in the car's frame: his soles on the footwell floor, the origin
 * just ahead of the hip point (`carLegs` sets the hips 4 cm back of it),
 * facing the nose. Exact: the rig does not sink it under the cushion.
 */
export function seatRest(seat: HeroSeat): RestFrame {
  const s = HERO_CAR.seats[seat];
  const f = HERO_CAR.fit;
  return {
    origin: {
      x: s.x * f,
      y: HERO_CAR.floorY * f + (seat === 'driver' ? HERO_DRIVER_RAISE_M : 0),
      z: s.z * f + 0.04 + (seat === 'driver' ? HERO_DRIVER_FORWARD_M : 0),
    },
    head: { x: s.x * f, z: s.z * f },
    facing: 0,
    pose: 'sit',
    exact: true,
  };
}

/** Where a raccoon stands to get in at a seat: beside its door, facing the car. */
export function waitSpot(seat: HeroSeat): { x: number; z: number; facing: number } {
  const s = HERO_CAR.seats[seat];
  const left = s.door.endsWith('l');
  const side = left ? 1 : -1;
  const out = 0.85 * HERO_CAR.fit + R.waitOutM;
  /* The middle seat is got into from the left door, behind the one who sits by it. */
  const z = (seat === 'rearMiddle' ? s.z - 0.35 : s.z - 0.05) * HERO_CAR.fit;
  return { x: side * out, z, facing: left ? -Math.PI / 2 : Math.PI / 2 };
}

/** Where he walks up from, and walks off to: out from his door and back along the car. */
function awaySpot(seat: HeroSeat): { x: number; z: number } {
  const w = waitSpot(seat);
  const side = Math.sign(w.x);
  return { x: w.x + side * R.walkFromM * 0.6, z: w.z - R.walkFromM * 0.8 };
}

/** A raccoon's half width at the shoulders and belly, the widest of the cast. */
const BODY_HALF_M = 0.27;
/** Room kept between his fur and a door's leaf as it swings past him. */
const DOOR_CLEAR_M = 0.05;

/**
 * A door's leaf at `open` (0 shut, 1 fully open), in the car's frame in
 * metres: from its hinge to its trailing edge. Shut, it runs back along the
 * car's side; it swings out about the hinge (`HERO_CAR.door.sweep`).
 */
export function doorLeaf(
  door: HeroDoor,
  open: number,
): { readonly hinge: { x: number; z: number }; readonly edge: { x: number; z: number } } {
  const sweep = door.startsWith('f') ? HERO_CAR.door.sweep.front : HERO_CAR.door.sweep.rear;
  const side = door.endsWith('l') ? 1 : -1;
  const f = HERO_CAR.fit;
  const hinge = { x: side * sweep.hinge[0] * f, z: sweep.hinge[1] * f };
  const a = (HERO_CAR.door.openDeg[door] * Math.PI * clamp01(open)) / 180;
  const reach = sweep.reachM * f;
  return {
    hinge,
    edge: { x: hinge.x + side * reach * Math.sin(a), z: hinge.z - reach * Math.cos(a) },
  };
}

/**
 * Metres back from his door's spot, on his walk up, where he stands while
 * the door swings open: just outside the arc its trailing edge sweeps, so
 * the leaf never passes through him. Once it is open he steps up into the
 * space between the open door and the car.
 */
function handleBack(seat: HeroSeat): number {
  const w = waitSpot(seat);
  const a = awaySpot(seat);
  const { hinge } = doorLeaf(HERO_CAR.seats[seat].door, 0);
  const sweep = HERO_CAR.seats[seat].door.startsWith('f')
    ? HERO_CAR.door.sweep.front
    : HERO_CAR.door.sweep.rear;
  const clear = sweep.reachM * HERO_CAR.fit + BODY_HALF_M + DOOR_CLEAR_M;
  const run = Math.hypot(a.x - w.x, a.z - w.z);
  for (let back = 0; back < run; back += 0.01) {
    const k = back / run;
    const x = w.x + (a.x - w.x) * k;
    const z = w.z + (a.z - w.z) * k;
    if (Math.hypot(x - hinge.x, z - hinge.z) >= clear) return back;
  }
  return run;
}

/** Where he waits for his door to swing open, on the line he walks up. */
function handleSpot(seat: HeroSeat): { x: number; z: number } {
  const w = waitSpot(seat);
  const a = awaySpot(seat);
  const k = handleBack(seat) / Math.hypot(a.x - w.x, a.z - w.z);
  return { x: w.x + (a.x - w.x) * k, z: w.z + (a.z - w.z) * k };
}

/** Seconds every rider takes to step between his door's spot and the open door, either way. */
const STEP_S = Math.max(...HERO_SEATS.map(handleBack)) / R.walkMps;

/** The clips each row plays: sat, belting, unbelting. */
function seatClips(seat: HeroSeat): {
  readonly sat: CharacterClip;
  readonly belt: CharacterClip;
  readonly unbelt: CharacterClip;
} {
  if (seat === 'driver') return { sat: 'drive', belt: 'car-belt', unbelt: 'car-unbelt' };
  return carSeatRow(seat) === 'front'
    ? { sat: 'car-seated', belt: 'car-belt', unbelt: 'car-unbelt' }
    : { sat: 'car-seated-rear', belt: 'car-belt-rear', unbelt: 'car-unbelt-rear' };
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Seconds of each rider's own beats, in boarding order. */
interface RiderBeats {
  readonly setOff: number;
  /** At the handle spot, outside the door's swing, as it opens. */
  readonly atDoor: number;
  /** The door open: he steps up into it. */
  readonly stepIn: number;
  readonly climb: number;
  readonly sat: number;
  readonly belt: number;
  readonly clicked: number;
  readonly unbelt: number;
  readonly unclicked: number;
  readonly out: number;
  readonly offSeat: number;
  readonly stood: number;
  /** Stepped back out of the door's swing: it may shut. */
  readonly clear: number;
  readonly gone: number;
}

export interface TripBeats {
  readonly riders: readonly RiderBeats[];
  /** Every door shut behind the last one in. */
  readonly allShut: number;
  readonly start: number;
  readonly away: number;
  readonly brake: number;
  readonly stopped: number;
  readonly engineOff: number;
  readonly end: number;
}

/** The walk up to the door's spot, at his pace (the handle spot is on the way). */
const WALK_S = R.walkFromM / R.walkMps;
const TO_CRUISE_S = R.cruiseMps / R.accel;
const TO_STOP_S = R.cruiseMps / R.brake;

/** Seconds at which each beat happens, for this crew; `riders` in boarding order. */
export function tripBeats(crew: readonly Passenger[]): TripBeats {
  const seats = [...crew].sort((a, b) => a.order - b.order).map((p) => p.seat);
  const n = Math.max(1, seats.length);
  const boarding = Array.from({ length: n }, (_, i) => {
    const setOff = i * R.boardEvery;
    /* At the handle, outside the door's swing; in to the open door, then the climb. */
    const atDoor = setOff + WALK_S - STEP_S;
    const stepIn = atDoor + R.climbAfter;
    const climb = stepIn + STEP_S;
    return { setOff, atDoor, stepIn, climb, sat: climb + R.climbSeconds };
  });
  const lastSat = Math.max(...boarding.map((b) => b.sat));
  const allShut = lastSat + R.shutAfterIn + HERO_CAR.door.seconds;
  const beltsFrom = allShut + R.beltAfterShut;
  const beltsDone = beltsFrom + (n - 1) * R.beltEvery + R.beltSeconds;
  const start = beltsDone + R.startAfterBelts;
  const away = start + R.startSeconds + R.pullAwayAfterStart;
  const brake = away + TO_CRUISE_S + R.cruiseSeconds;
  const stopped = brake + TO_STOP_S;
  const engineOff = stopped + R.engineOffAfterStop;
  /*
   * Out, the back row first: a rear door swung open sweeps the spot a front
   * rider stands in and walks off past, so the front row stays sat until
   * every rear door is shut again.
   */
  const rear = (i: number): boolean => {
    const seat = seats[i];
    return seat !== undefined && carSeatRow(seat) !== 'front';
  };
  const order = [...boarding.keys()].sort((a, b) => Number(rear(b)) - Number(rear(a)) || a - b);
  const rearOut = order.filter(rear).length;
  const firstOut = engineOff + R.unbeltAfterOff + (n - 1) * R.beltEvery + R.unbeltSeconds;
  const rearOutAt = (j: number): number => firstOut + R.outAfterUnbelt + j * R.boardEvery;
  /* The last rear door shut, less the moment a front rider leaves his seat. */
  const rearShut =
    rearOut === 0
      ? -Infinity
      : rearOutAt(rearOut - 1) +
        R.exitSeconds +
        STEP_S +
        R.shutAfterOut +
        HERO_CAR.door.seconds -
        R.offSeatAt;
  const riders = boarding.map((b, i): RiderBeats => {
    const belt = beltsFrom + i * R.beltEvery;
    const unbelt = engineOff + R.unbeltAfterOff + i * R.beltEvery;
    const j = order.indexOf(i);
    const out =
      j < rearOut
        ? rearOutAt(j)
        : Math.max(rearOutAt(j), rearShut + R.outAfterUnbelt + (j - rearOut) * R.boardEvery);
    const stood = out + R.exitSeconds;
    const clear = stood + STEP_S;
    return {
      ...b,
      belt,
      clicked: belt + R.beltClickAt,
      unbelt,
      unclicked: unbelt + R.unbeltClickAt,
      out,
      offSeat: out + R.offSeatAt,
      stood,
      clear,
      gone: clear + R.shutAfterOut + R.walkAwayM / R.walkMps,
    };
  });
  const end = Math.max(...riders.map((r) => r.gone));
  return { riders, allShut, start, away, brake, stopped, engineOff, end };
}

/** Metres along the road and speed at `seconds`: pull away, cruise, brake to the kerb. */
function drive(b: TripBeats, seconds: number): { along: number; speed: number; accel: number } {
  const t = seconds - b.away;
  if (t <= 0) return { along: 0, speed: 0, accel: 0 };
  const upM = 0.5 * R.accel * TO_CRUISE_S * TO_CRUISE_S;
  if (t < TO_CRUISE_S) return { along: 0.5 * R.accel * t * t, speed: R.accel * t, accel: R.accel };
  const cruiseEnd = TO_CRUISE_S + R.cruiseSeconds;
  if (t < cruiseEnd)
    return { along: upM + (t - TO_CRUISE_S) * R.cruiseMps, speed: R.cruiseMps, accel: 0 };
  const into = Math.min(t - cruiseEnd, TO_STOP_S);
  const speed = R.cruiseMps - R.brake * into;
  const along =
    upM + R.cruiseSeconds * R.cruiseMps + R.cruiseMps * into - 0.5 * R.brake * into * into;
  return { along, speed: Math.max(0, speed), accel: into < TO_STOP_S ? -R.brake : 0 };
}

/** 0 shut to 1 open: opening from `from`, shutting from `to`. */
function swing(seconds: number, from: number, to: number): number {
  const open = clamp01((seconds - from) / HERO_CAR.door.seconds);
  const shut = clamp01((seconds - to) / HERO_CAR.door.seconds);
  return open * (1 - shut);
}

/** The dash: dark, swept up past full as the key turns, settled, dark again once off. */
function dashAt(b: TripBeats, seconds: number): number {
  if (seconds < b.start || seconds >= b.engineOff) return 0;
  const into = seconds - b.start;
  const sweep = HERO_CAR.dash.sweepGlow / HERO_CAR.dash.litGlow;
  if (into < 0.4) return sweep * (into / 0.4);
  if (into < R.startSeconds) return sweep + (1 - sweep) * ((into - 0.4) / (R.startSeconds - 0.4));
  return 1;
}

function walkBetween(
  from: { x: number; z: number },
  to: { x: number; z: number },
  u: number,
): { x: number; z: number; facing: number } {
  const k = clamp01(u);
  return {
    x: from.x + (to.x - from.x) * k,
    z: from.z + (to.z - from.z) * k,
    facing: Math.atan2(to.x - from.x, to.z - from.z),
  };
}

function riderAt(p: Passenger, r: RiderBeats, b: TripBeats, t: number): PassengerPose {
  const wait = waitSpot(p.seat);
  const handle = handleSpot(p.seat);
  const away = awaySpot(p.seat);
  const clips = seatClips(p.seat);
  const belted = t >= r.clicked && t < r.unclicked;
  const still = { x: wait.x, z: wait.z, facing: wait.facing, speed: 0, expression: null, belted };
  const atHandle = { ...still, x: handle.x, z: handle.z };
  if (t < r.setOff) {
    const toCar = walkBetween(away, handle, 0);
    return { ...still, ...toCar, rest: null, clip: null };
  }
  if (t < r.atDoor) {
    const at = walkBetween(away, handle, (t - r.setOff) / (r.atDoor - r.setOff));
    return { ...at, speed: R.walkMps, rest: null, clip: null, expression: null, belted };
  }
  if (t < r.stepIn) return { ...atHandle, rest: null, clip: null };
  if (t < r.climb) {
    const at = walkBetween(handle, wait, (t - r.stepIn) / STEP_S);
    return { ...at, speed: R.walkMps, rest: null, clip: null, expression: null, belted };
  }
  if (t < r.offSeat) {
    const seated = seatRest(p.seat);
    let clip: CharacterClip = clips.sat;
    if (t < r.sat) clip = 'car-enter';
    else if (t >= r.belt && t < r.belt + R.beltSeconds) clip = clips.belt;
    else if (t >= r.unbelt && t < r.unbelt + R.unbeltSeconds) clip = clips.unbelt;
    else if (t >= r.out) clip = 'car-exit';
    const smiling = p.seat === 'driver' && t >= b.away && t < b.stopped;
    return { ...still, rest: seated, clip, expression: smiling ? 'happy' : null };
  }
  if (t < r.stood) return { ...still, rest: null, clip: 'car-exit' };
  if (t < r.clear) {
    const at = walkBetween(wait, handle, (t - r.stood) / STEP_S);
    return { ...at, speed: R.walkMps, rest: null, clip: null, expression: null, belted };
  }
  const walked = t - r.clear - R.shutAfterOut;
  if (walked <= 0) return { ...atHandle, facing: -wait.facing, rest: null, clip: null };
  const at = walkBetween(handle, away, walked / (R.walkAwayM / R.walkMps));
  const moving = walked < R.walkAwayM / R.walkMps;
  return {
    ...at,
    speed: moving ? R.walkMps : 0,
    rest: null,
    clip: null,
    expression: null,
    belted: false,
  };
}

/** The whole trip at `seconds`. */
export function tripAt(seconds: number, crew: readonly Passenger[]): RideFrame {
  const ordered = [...crew].sort((a, b) => a.order - b.order);
  const b = tripBeats(ordered);
  const doors: Record<HeroDoor, number> = { fl: 0, fr: 0, rl: 0, rr: 0 };
  const poses = new Map<Passenger, PassengerPose>();
  for (const door of HERO_DOORS) {
    /* Every rider by this door: it opens for the first and shuts after the last. */
    const by = ordered.flatMap((p, i) => {
      const r = b.riders[i];
      return r !== undefined && HERO_CAR.seats[p.seat].door === door ? [r] : [];
    });
    if (by.length === 0) continue;
    const getIn = swing(
      seconds,
      Math.min(...by.map((r) => r.atDoor)) - R.doorAhead,
      Math.max(...by.map((r) => r.sat)) + R.shutAfterIn,
    );
    const getOut = swing(
      seconds,
      Math.min(...by.map((r) => r.out)) - R.doorAhead,
      Math.max(...by.map((r) => r.clear)) + R.shutAfterOut,
    );
    doors[door] = Math.max(getIn, getOut);
  }
  ordered.forEach((p, i) => {
    const r = b.riders[i];
    if (r !== undefined) poses.set(p, riderAt(p, r, b, seconds));
  });
  const passengers = crew.flatMap((p) => {
    const pose = poses.get(p);
    return pose === undefined ? [] : [pose];
  });
  const d = drive(b, seconds);
  return {
    car: {
      ...PARKED,
      doors,
      rolledM: d.along,
      /* The nose lifts as it pulls away and dips as it brakes. */
      pitch: -0.006 * d.accel,
      dash: dashAt(b, seconds),
      speedMps: d.speed,
      gear: d.speed > 0 ? 'D' : 'P',
      braking: d.accel < 0 || (seconds >= b.stopped && seconds < b.engineOff),
    },
    along: d.along,
    speedMps: d.speed,
    engine: seconds >= b.start && seconds < b.engineOff,
    passengers,
  };
}

/** Every seat, for a caller that wants a full car. */
export const FULL_CAR: readonly Passenger[] = HERO_SEATS.map((seat, order) => ({ seat, order }));
