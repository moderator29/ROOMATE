/**
 * The pick-up, as a pure function of time: what the films shoot and the
 * studio plays. No React and no three.js: seconds in, the car's state and
 * each passenger's place out, all in the car's own frame.
 *
 * The beats (`HERO_CAR.ride`): the crew wait at their doors; the doors
 * open; in they get one at a time (the rig eases each onto his seat, the
 * same settle that sits him on a sofa); the doors shut; the car pulls away
 * and runs up to a cruise. The car's road position is returned as metres
 * along its nose, so a caller lays the ride on any street.
 */

import {
  HERO_CAR,
  HERO_SEATS,
  REST,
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
  /** The seat, once he is getting in; null while he waits outside. */
  readonly rest: RestFrame | null;
  readonly clip: CharacterClip | null;
  readonly expression: Expression | null;
}

export interface RideFrame {
  readonly car: HeroCarState;
  /** Metres the car has driven along its nose. */
  readonly along: number;
  readonly speedMps: number;
  readonly passengers: readonly PassengerPose[];
}

/** The seat's rest frame in the car's frame: facing the nose. */
export function seatRest(seat: HeroSeat): RestFrame {
  const s = HERO_CAR.seats[seat];
  const f = HERO_CAR.fit;
  return {
    origin: { x: s.x * f, y: Math.max(0, s.y * f - REST.sitSink), z: s.z * f },
    head: { x: s.x * f, z: s.z * f },
    facing: 0,
    pose: 'sit',
  };
}

/** Where a raccoon stands to get in at a seat: beside its door, facing the car. */
export function waitSpot(seat: HeroSeat): { x: number; z: number; facing: number } {
  const s = HERO_CAR.seats[seat];
  const left = HERO_CAR.seats[seat].door.endsWith('l');
  const side = left ? 1 : -1;
  const out = 0.85 * HERO_CAR.fit + HERO_CAR.ride.waitOutM;
  /* The middle seat is got into from the left door, behind the one who sits by it. */
  const z = (seat === 'rearMiddle' ? s.z - 0.35 : s.z - 0.05) * HERO_CAR.fit;
  return { x: side * out, z, facing: left ? -Math.PI / 2 : Math.PI / 2 };
}

/** The clip each seat plays once seated. */
function seatedClip(seat: HeroSeat, crowdedBack: boolean): CharacterClip {
  if (seat === 'driver') return 'drive';
  if (crowdedBack && seat !== 'front') return 'squeeze';
  return 'seated';
}

function clamp01(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Seconds at which each beat happens, for a crew of this size. */
export function rideBeats(crew: number): {
  readonly open: number;
  readonly lastIn: number;
  readonly shut: number;
  readonly away: number;
} {
  const r = HERO_CAR.ride;
  const lastIn = r.doorsOpenAt + HERO_CAR.door.seconds + r.boardEvery * Math.max(0, crew - 1);
  const shut = lastIn + r.doorsShutAfterLast;
  return {
    open: r.doorsOpenAt,
    lastIn,
    shut,
    away: shut + HERO_CAR.door.seconds + r.pullAwayAfterShut,
  };
}

/** The whole ride at `seconds`. */
export function rideAt(seconds: number, crew: readonly Passenger[]): RideFrame {
  const r = HERO_CAR.ride;
  const beats = rideBeats(crew.length);
  const used = new Set<HeroDoor>(crew.map((p) => HERO_CAR.seats[p.seat].door));
  const opening = clamp01((seconds - beats.open) / HERO_CAR.door.seconds);
  const closing = clamp01((seconds - beats.shut) / HERO_CAR.door.seconds);
  const open = opening * (1 - closing);
  const doors: Record<HeroDoor, number> = { fl: 0, fr: 0, rl: 0, rr: 0 };
  for (const door of used) doors[door] = open;

  /* The drive: up to cruise at a steady pull, then cruise. */
  const driving = Math.max(0, seconds - beats.away);
  const toCruise = r.cruiseMps / r.accel;
  const along =
    driving < toCruise
      ? 0.5 * r.accel * driving * driving
      : 0.5 * r.accel * toCruise * toCruise + (driving - toCruise) * r.cruiseMps;
  const speedMps = Math.min(r.cruiseMps, r.accel * driving);
  /* The nose lifts as it pulls away, and settles at cruise. */
  const pull = driving > 0 && driving < toCruise ? 1 - driving / toCruise : 0;

  const crowdedBack = crew.filter((p) => p.seat.startsWith('rear')).length >= 3;
  const ordered = [...crew].sort((a, b) => a.order - b.order);
  const passengers = crew.map((p): PassengerPose => {
    const turn = ordered.indexOf(p);
    const steps = beats.open + HERO_CAR.door.seconds * 0.6 + turn * r.boardEvery;
    const wait = waitSpot(p.seat);
    const inside = seconds >= steps;
    const seated = seconds >= steps + REST.settleSeconds;
    return {
      x: wait.x,
      z: wait.z,
      facing: wait.facing,
      rest: inside ? seatRest(p.seat) : null,
      clip: seated
        ? seatedClip(p.seat, crowdedBack)
        : inside && p.seat === 'driver'
          ? 'car-enter'
          : null,
      expression: seated && driving > 0 && p.seat === 'driver' ? 'happy' : null,
    };
  });

  return {
    car: {
      ...PARKED,
      doors,
      rolledM: along,
      pitch: -0.025 * pull,
      bounce: 0,
      headlamps: 0,
      braking: false,
    },
    along,
    speedMps,
    passengers,
  };
}

/** Every seat, for a caller that wants a full car. */
export const FULL_CAR: readonly Passenger[] = HERO_SEATS.map((seat, order) => ({ seat, order }));
