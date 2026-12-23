/**
 * The flight as he lives it (the founder, 16 December): along the jet
 * bridge, through the door, down the aisle to his row, past the knees into
 * his seat, sat with knees bent and feet on the floor, the belt across his
 * lap with a click, the seatbelt sign on with its chime, the take-off, the
 * sign off, the cruise with the trolley out, the sign on for the descent,
 * the landing, the sign off at the gate, the belt undone, up, and out.
 *
 * Lengths are metres in the cabin's own frame (`AIRLINER_CABIN`: x across,
 * +x to the left looking forward, y up, z along with the nose at +z);
 * times are seconds. The sim times it (`flightRideAt`), the client draws it.
 */

import type { AuthoredClip } from '../clips/authored.js';
import { AIRLINER_CABIN as C, cabinRowZ, cabinSeatX } from './cabin.js';

type Point = readonly [number, number];

/** The forward bulkhead, just ahead of the first row (the kit draws it here). */
export const CABIN_FORWARD_Z = cabinRowZ(0) + 1.1;

/** The boarding door and the space inside it, ahead of the forward bulkhead. */
export const CABIN_ENTRY = {
  /** The entry's floor runs from the bulkhead forward this far. */
  lengthM: 2.2,
  /** The door's middle along the cabin, its width and height; it is on the left (+x). */
  doorZ: CABIN_FORWARD_Z + 1.05,
  doorWidthM: 0.86,
  doorHeightM: 1.86,
  /** The jet bridge out of the door: its length, inside width and height. */
  bridgeLengthM: 4.6,
  bridgeWidthM: 1.7,
  bridgeHeightM: 2.25,
  /** The galley wall across the front of the entry. */
  galleyColour: '#dcdad5',
  bridgeColour: '#e4e6e8',
  bridgeFloor: '#5a6270',
} as const;

export const FLIGHT_RIDE = {
  /** Walking: along the bridge, and down the aisle (half side-on, careful). */
  walkMps: 1.15,
  aisleMps: 0.9,
  /** Past the knees into the row, side-on. */
  sideMps: 0.55,
  /** A long aisle is walked a little quicker, so the back row is never a trek. */
  aisleMaxSeconds: 9.5,
  /** Turning on the spot. */
  turnSeconds: 0.35,
  /** From standing in front of the seat to sat on it: the `seat-slide` clip's own length. */
  sitSeconds: 2.2,
  /** Within the sit, when he starts and stops moving back onto the cushion. */
  sitBackFrom: 0.3,
  sitBackTo: 1.8,
  /** In the seat before he reaches for the belt. */
  settleSeconds: 0.5,
  /** The belt: the `seat-belt` clip's length, and when it clicks home. */
  beltSeconds: 2.6,
  beltClickAt: 1.85,
  /**
   * When his paws find the belt halves (the clip's reach), the share of the
   * way round his front they are already held, and how long after the
   * unclick he lets them fall back.
   */
  beltReachAt: 0.5,
  beltHeldShare: 0.4,
  beltLetGoSeconds: 0.6,
  /** From the click to the sign coming on with its chime. */
  signOnAfter: 0.8,
  /** Taxi out, the take-off roll, the climb, the cruise, the descent. */
  taxiSeconds: 3,
  rollSeconds: 4,
  climbSeconds: 6,
  cruiseSeconds: 14,
  descentSeconds: 6,
  /** The last of the descent, the flare, then the wheels on the runway. */
  flareSeconds: 1.2,
  rolloutSeconds: 4,
  taxiInSeconds: 3,
  /** At the gate the sign goes off; he waits this long, then undoes the belt. */
  unbeltAfter: 0.6,
  /** The `seat-unbelt` clip's length, and when the clasp lets go. */
  unbeltSeconds: 1.6,
  unbeltClickAt: 0.7,
  /** Up off the cushion to standing in front of it. */
  riseSeconds: 1.0,
  /** Nose up in the climb, nose down in the descent, degrees. */
  climbPitchDeg: 8,
  descentPitchDeg: -2.5,
  /** The rumble: the runway on the roll and the rollout, and the bump on touchdown. */
  rollRumble: 1,
  touchdownJolt: 1,
  /** The service is out in the cruise from this long after the sign goes off. */
  serviceAfter: 1.5,
  /** Where he stands in the row, in front of the cushion, from the row's seat back. */
  legroomZ: 0.58,
  /** The bridge, the door and the entry he walks through, by z along the entry. */
  bridgeX: CABIN_ENTRY.bridgeLengthM - 0.6,
  doorX: 1.55,
} as const;

/** The belt across a seated lap, from the seat origin: where it is anchored and how it runs. */
export const LAP_BELT = {
  /** The anchors: in from the seat's sides, just over the cushion, beside his hips. */
  anchorInM: 0.06,
  anchorY: C.cushionY + 0.03,
  /** How far the strap stands off his fur, so it is on him and not in him. */
  clearM: 0.014,
  /** Segments in each quarter of the strap round his front. */
  arcSteps: 6,
  /** The strap's width (upright, round him) and thickness. */
  strapWidthM: 0.045,
  strapThickM: 0.008,
  buckle: [0.075, 0.05, 0.014] as const,
  colour: '#3a3f46',
  metal: '#b9bec4',
} as const;

/** The seatbelt sign: on the service panel over every row and above the bulkhead door. */
export const SEATBELT_SIGN = {
  /** Lit and unlit glow. */
  litGlow: 1.6,
  offGlow: 0.05,
  /** Seconds the glow takes to come on or go off. */
  fadeSeconds: 0.25,
  colour: '#ffd98a',
  /** The bulkhead sign over the doorway: its size. */
  bulkheadSize: [0.34, 0.12] as const,
  /** Each row's sign, set into the service panel. */
  rowSize: [0.1, 0.05] as const,
} as const;

/** What the passengers already aboard are doing in their seats. */
export interface CabinActing {
  readonly row: number;
  readonly seat: number;
  readonly clip: AuthoredClip;
  /** A catalogue item in the right paw. */
  readonly holding?: string;
}

export const CABIN_ACTING: readonly CabinActing[] = [
  { row: 0, seat: 1, clip: 'seated-doze' },
  { row: 1, seat: 4, clip: 'seated-phone', holding: 'phone-handset' },
  { row: 2, seat: 0, clip: 'seated-listen' },
  { row: 2, seat: 5, clip: 'seated-talk' },
  { row: 3, seat: 2, clip: 'seated-sip', holding: 'fizz-can' },
  { row: 5, seat: 3, clip: 'seated-doze' },
  { row: 7, seat: 4, clip: 'seated-phone', holding: 'phone-handset' },
  { row: 10, seat: 1, clip: 'seated-doze' },
  { row: 12, seat: 3, clip: 'seated-sip', holding: 'fizz-can' },
];

/** The places on his way to one seat and back: bridge, door, entry, aisle, row, seat. */
export interface FlightSeatPlaces {
  readonly bridge: Point;
  readonly door: Point;
  readonly entry: Point;
  readonly bulkhead: Point;
  readonly aisle: Point;
  readonly stand: Point;
  readonly seat: Point;
}

/**
 * Where he walks to for a seat. `sitAhead` is how far ahead of the seat back
 * his origin goes once sat, which depends on his build (`cabinSitForward`).
 */
export function flightSeatPlaces(
  row: number,
  seat: number,
  sitAhead: number = C.sitForward,
): FlightSeatPlaces {
  const rowZ = cabinRowZ(row);
  const x = cabinSeatX(seat);
  const z = CABIN_ENTRY.doorZ;
  return {
    bridge: [FLIGHT_RIDE.bridgeX, z],
    door: [FLIGHT_RIDE.doorX, z],
    entry: [0, z],
    bulkhead: [0, CABIN_FORWARD_Z - 0.3],
    aisle: [0, rowZ + FLIGHT_RIDE.legroomZ],
    stand: [x, rowZ + FLIGHT_RIDE.legroomZ],
    seat: [x, rowZ + sitAhead],
  };
}

/** What the screen says on the flight, phase by phase. */
export const FLIGHT_RIDE_COPY = {
  boarding: 'Find your seat.',
  belting: 'Belt on. Click.',
  taxi: 'Seatbelt sign on.',
  takeoff: 'Here we go.',
  cruise: 'Cruising. Snacks inbound.',
  descent: 'Seatbelt sign on. Going down.',
  landing: 'Wheels down.',
  gate: 'At the gate. Belt off.',
  leaving: 'Mind the bins on the way out.',
} as const;

/** The framings the flight cuts between (the client places them on him and his seat). */
export const FLIGHT_RIDE_SHOTS = [
  'bridge',
  'aisle',
  'seat',
  'face',
  'belt',
  'window',
  'cabin',
  'leave',
] as const;
export type FlightRideShotId = (typeof FLIGHT_RIDE_SHOTS)[number];

/** Where each framing stands, metres, relative to him or his seat (see `FlightRideScene`). */
export const FLIGHT_RIDE_LENS = {
  /** In the entry by the galley, turned to the door. */
  bridge: { x: -0.95, y: 1.5, dz: -0.45, aimY: 1.0, fov: 58 },
  /** Down the aisle behind him (boarding) or ahead of him (leaving), turned to his face. */
  aisle: { y: 1.55, back: 2.1, aimY: 1.05, fov: 54 },
  /**
   * Over the seat back ahead, down at his face. The backs stand higher than
   * a seated raccoon's head and a hand off his nose, so from anywhere further
   * ahead he is behind one: the lens is over the back ahead, or just short of
   * the wall where a class begins (`shortOf`), under the bins and low enough
   * to see in under the peak of a cap. `seat` stands to the aisle's side
   * of him, `face` nearer the middle or to the other side: `across` is metres
   * towards the aisle for the window, middle and aisle seat. It opens until
   * `frameM` of him across fits, up to `maxFov`.
   */
  over: {
    ahead: 0.5,
    shortOf: 0.35,
    y: 1.35,
    across: {
      seat: { window: 0.8, middle: 0.8, aisle: 0.8 },
      face: { window: 0.3, middle: -0.4, aisle: 0.3 },
    },
    /** By the window on a wide screen: nearer in front of him, or the wall fills it. */
    wideByWindow: 0.4,
    aimY: 0.86,
    aimAhead: 0.05,
    frameM: 0.95,
    maxFov: 80,
  },
  /**
   * From the aisle beside his row, over the seat backs, down at him doing
   * up the belt: his face and the buckle both in shot. `aisleX` is metres
   * out from the aisle's middle toward his side; for the seat beside the
   * aisle the lens stands across it instead, `across` of the aisle's half
   * from the middle, lower (`acrossY`) so his head is not over his lap from
   * there, and aimed a little higher (`acrossAimY`) for the taller bodies, and
   * `acrossAhead` of his origin: in his legroom, behind the shell of the
   * seat ahead and clear of it, so no edge of it crosses his face; `clearM` the least
   * sideways distance kept to his seat's middle, so the lens is never in his
   * head. `ahead` keeps it behind the shell of the seat in front (his origin
   * already stands his back's depth ahead of his own seat back), which
   * otherwise hid his lap. The lens closes in with distance to hold `frameM` metres of him
   * top to bottom, from his lap to over his ears.
   */
  belt: {
    aisleX: 0.08,
    across: 0.9,
    acrossY: 1.05,
    acrossAimY: 0.56,
    acrossAhead: 0.2,
    clearM: 1.0,
    y: 1.4,
    ahead: 0.3,
    aimY: 0.47,
    aimAhead: 0.12,
    fov: 60,
    frameM: 1.35,
    wideFrameM: 0.98,
    minFov: 24,
  },
  /**
   * Out of the window of his row, whole and full of sky, past him where he
   * sits by it: `x` metres out from the middle of the cabin, `ahead` of the
   * row's seat backs, aimed `towardsHim` of the way from the pane to him. A
   * screen wider than it is high has places of its own; beside the aisle it
   * has none (the wall fills it). With more of the pane under its blind than
   * `mostBlind` there is nothing to look out at.
   */
  window: {
    upright: {
      window: { x: 1.9, y: 1.5, ahead: 0.7, towardsHim: 0, fov: 42 },
      middle: { x: 1, y: 1.35, ahead: 0.4, towardsHim: 0.5, fov: 34 },
      aisle: { x: 1.6, y: 1.15, ahead: 0.3, towardsHim: 0, fov: 34 },
    },
    wide: {
      window: { x: 2.2, y: 1.35, ahead: 0, towardsHim: 0.5, fov: 46 },
      middle: { x: 2, y: 1.45, ahead: 0.8, towardsHim: 0.5, fov: 60 },
      aisle: null,
    },
    mostBlind: 0.3,
  },
  /** From aft of the trolley, the whole cabin at work. */
  cabin: { behind: 1.3, y: 1.6, ahead: 0.6, aimY: 0.7, fov: 44 },
  /** Seconds the window and the trolley are looked at, away from him: never long. */
  windowSeconds: 2.4,
  landingSeconds: 1.8,
  cabinSeconds: 2.4,
  /** Seconds a framing of him is held in the cruise before the other one. */
  cruiseHold: 4.5,
  /** The sign comes on or goes off and he looks up at it for this long, seconds. */
  signGlance: 1.4,
  /**
   * Where he looks from his seat, metres from his middle, towards the aisle,
   * up from the floor and ahead: at the sign, and round at the cabin; the
   * other way he looks round by `otherShare` of it.
   */
  look: { up: [0.25, 1.75, 0.9], aisle: [0.75, 1.05, 1.3], otherShare: 0.4 },
  /** How much of the pitch the lens takes: less than the cabin, so the floor is seen to tilt. */
  pitchShare: 0.7,
  /** Metres of shake at full rumble. */
  shakeM: 0.012,
} as const;
