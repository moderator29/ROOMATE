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
    origin: { x: s.x * f, y: HERO_CAR.floorY * f, z: s.z * f + 0.04 },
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
  readonly atDoor: number;
  readonly climb: number;
  readonly sat: number;
  readonly belt: number;
  readonly clicked: number;
  readonly unbelt: number;
  readonly unclicked: number;
  readonly out: number;
  readonly offSeat: number;
  readonly stood: number;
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

const WALK_S = R.walkFromM / R.walkMps;
const TO_CRUISE_S = R.cruiseMps / R.accel;
const TO_STOP_S = R.cruiseMps / R.brake;

/** Seconds at which each beat happens, for a crew of this size. */
export function tripBeats(crew: number): TripBeats {
  const n = Math.max(1, crew);
  const boarding = Array.from({ length: n }, (_, i) => {
    const setOff = i * R.boardEvery;
    const atDoor = setOff + WALK_S;
    const climb = atDoor + R.climbAfter;
    return { setOff, atDoor, climb, sat: climb + R.climbSeconds };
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
  const riders = boarding.map((b, i): RiderBeats => {
    const belt = beltsFrom + i * R.beltEvery;
    const unbelt = engineOff + R.unbeltAfterOff + i * R.beltEvery;
    const out = unbelt + R.unbeltSeconds + R.outAfterUnbelt + i * R.boardEvery;
    const stood = out + R.exitSeconds;
    return {
      ...b,
      belt,
      clicked: belt + R.beltClickAt,
      unbelt,
      unclicked: unbelt + R.unbeltClickAt,
      out,
      offSeat: out + R.offSeatAt,
      stood,
      gone: stood + R.shutAfterOut + R.walkAwayM / R.walkMps,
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
  const away = awaySpot(p.seat);
  const clips = seatClips(p.seat);
  const belted = t >= r.clicked && t < r.unclicked;
  const still = { x: wait.x, z: wait.z, facing: wait.facing, speed: 0, expression: null, belted };
  if (t < r.setOff) {
    const toCar = walkBetween(away, wait, 0);
    return { ...still, ...toCar, rest: null, clip: null };
  }
  if (t < r.atDoor) {
    const at = walkBetween(away, wait, (t - r.setOff) / WALK_S);
    return { ...at, speed: R.walkMps, rest: null, clip: null, expression: null, belted };
  }
  if (t < r.climb) return { ...still, rest: null, clip: null };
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
  const walked = t - r.stood - R.shutAfterOut;
  if (walked <= 0) return { ...still, facing: -wait.facing, rest: null, clip: null };
  const at = walkBetween(wait, away, walked / (R.walkAwayM / R.walkMps));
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
  const b = tripBeats(ordered.length);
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
      Math.max(...by.map((r) => r.stood)) + R.shutAfterOut,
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
