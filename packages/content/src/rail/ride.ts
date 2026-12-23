/**
 * Riding the train (the founder, 16 December): wait on the platform, the
 * train runs in, the doors open by themselves, step in, walk to a seat and
 * sit, the doors close, the city slides past the window, the train stops at
 * the station he chose, the doors open, he stands and steps out.
 *
 * Every place is in Riverside Central's own frame (`film.ts`): the hero
 * train at platform 3, car 2 (index 1), its middle door. The ride keeps the
 * train still and moves the world, so the same station is where he leaves
 * from and, renamed on its signs, where he arrives.
 *
 * The beats are worked out by `packages/sim/src/transit/trainRide.ts`; this
 * file holds only the numbers and the places.
 */

import type { CharacterId } from '../characters.js';
import type { CharacterClip } from '../clips/authored.js';
import type { Expression } from '../face/expressions.js';
import type { SpeechTone } from '../speech.js';
import {
  HERO_RAIL_TRACK,
  HERO_TRAIN_DOORS,
  HERO_TRAIN_SEATS,
  RAIL_SEAT,
  heroCarCentreX,
} from './film.js';
import { RIVERSIDE_CENTRAL } from './station.js';

type V2 = readonly [number, number];

const P = RIVERSIDE_CENTRAL.platforms;
const T = RIVERSIDE_CENTRAL.train;

/** The car he rides in, and its middle doorway. */
const CAR = 1;
const DOOR = HERO_TRAIN_DOORS.find((d) => d.car === CAR && d.door === 1);
const DOOR_X = DOOR?.at[0] ?? heroCarCentreX(CAR);
const TRACK_Z = HERO_RAIL_TRACK.trackZ;
const TRAIN_SIDE_Z = DOOR?.at[2] ?? TRACK_Z - T.carWidth / 2;
const PLATFORM_EDGE_Z = P.islands[0] + P.width / 2;

/** His seat: the far bench, the first place past the middle door, facing the platform side. */
const SEAT =
  HERO_TRAIN_SEATS.find((s) => s.car === CAR && s.bench === 2 && s.side === 'far') ??
  HERO_TRAIN_SEATS[0];
const SEAT_X = SEAT?.at[0] ?? DOOR_X + 1.25;
const SEAT_Z = SEAT?.at[2] ?? TRACK_Z + 1;

export const TRAIN_RIDE = {
  lineId: HERO_RAIL_TRACK.lineId,
  /** The station every ride leaves from, on its running-in boards. */
  fromStation: 'Riverside Central',
  car: CAR,
  /** Drawn with all of their inside however far off: his own, and the front one that passes him. */
  wholeCars: [0, CAR] as readonly number[],
  /** Seconds on the platform before the train is first seen coming in. */
  waitSeconds: 1.5,
  /** The run in: metres out when first seen, and seconds to stop, braking evenly. */
  approachMetres: 110,
  approachSeconds: 7,
  /** Doors sliding, either way. */
  doorsSeconds: 1.8,
  /** A beat at the open doors before he steps in, and before the doors close once he sits. */
  stepInAfterSeconds: 0.4,
  closeAfterSeatedSeconds: 1.2,
  /** Walking, metres a second: a calm walk on the platform and a careful one in the car. */
  walkMps: 1.25,
  aisleMps: 0.9,
  /** Settling onto the seat, and getting up off it (`REST`, at a train's pace). */
  sitSeconds: 1.0,
  riseSeconds: 0.9,
  /** Pulling away and stopping: an even pull to a cruise, the same back down. */
  accelMps2: 1.6,
  cruiseMps: 19,
  /** The cruise between, in real seconds. The game asks for its own. */
  cruiseSeconds: 16,
  /** The station drawn while it is within this many metres of the train. */
  stationReachM: 420,
  /** The sway of the car at speed: a roll in degrees, a bounce in metres, a period. */
  sway: { rollDeg: 0.55, bounceM: 0.006, seconds: 2.4, jolt: 0.012 },
  /** After he steps out: walking on along the platform until the ride hands back. */
  afterSeconds: 2.2,
  /** Places, in the station's frame. */
  places: {
    /** Waiting behind the tactile strip, square on to the door. */
    wait: [DOOR_X + 0.9, PLATFORM_EDGE_Z - P.tactileWidth - 1.3] as V2,
    doorway: [DOOR_X, TRAIN_SIDE_Z] as V2,
    vestibule: [DOOR_X, TRAIN_SIDE_Z + 0.9] as V2,
    /** The aisle in front of his seat, then the spot he turns his back to it. */
    aisle: [SEAT_X, TRACK_Z] as V2,
    stand: [SEAT_X, SEAT_Z - 0.52] as V2,
    seat: [SEAT_X, SEAT_Z] as V2,
    /** Out on the far platform and on along it, toward the exit. */
    out: [DOOR_X - 0.4, PLATFORM_EDGE_Z - P.tactileWidth - 1.4] as V2,
    onward: [DOOR_X - 4.2, PLATFORM_EDGE_Z - P.tactileWidth - 1.6] as V2,
  },
  /** Facing (radians, 0 is +z) on his seat: across the aisle to the platform side. */
  seatFacing: Math.PI,
  seatHeightM: RAIL_SEAT.heightM,
} as const;

/** One passenger aboard car 2, and what they get up to for the whole ride. */
export interface TrainPassenger {
  readonly id: string;
  readonly who: CharacterId;
  /** Seated on a cushion (`seat` along the car from the door, on a side) or standing. */
  readonly place:
    | { readonly kind: 'seat'; readonly x: number; readonly side: 'platform' | 'far' }
    | { readonly kind: 'stand'; readonly x: number; readonly z: number; readonly facing: number };
  /** Clips played in turn, each for its seconds, looping the whole list. */
  readonly clips: readonly { readonly clip: CharacterClip; readonly seconds: number }[];
  readonly expression?: Expression;
  /** What is in his right paw: a catalogue id (`fizz-can`, `phone-handset`). */
  readonly holding?: string;
  /** The one he turns to: another passenger's id. */
  readonly facesId?: string;
}

/** A line said aboard: who, when in the loop, for how long, how. */
export interface TrainLine {
  readonly by: string;
  readonly at: number;
  readonly seconds: number;
  readonly text: string;
  readonly tone: SpeechTone;
}

/** The cushion surface middle for a seat `dx` metres along the car from its middle door. */
export function trainSeatAt(dx: number, side: 'platform' | 'far'): readonly [number, number] {
  const across = side === 'platform' ? HERO_RAIL_TRACK.side : -HERO_RAIL_TRACK.side;
  return [DOOR_X + dx, TRACK_Z + across * (T.carWidth / 2 - RAIL_SEAT.inM)];
}

/**
 * Who is aboard car 2. Two arguing by the far door, two talking quietly
 * across the aisle from him, one sipping a can beside him, one on the
 * phone, one asleep. Every seat is a real place on a bench (`RAIL_SEAT`).
 */
export const TRAIN_PASSENGERS: readonly TrainPassenger[] = [
  {
    id: 'row-a',
    who: 'techbro',
    place: { kind: 'stand', x: DOOR_X + 6.2 - 0.48, z: TRACK_Z + 0.25, facing: Math.PI / 2 },
    clips: [
      { clip: 'argue', seconds: 2.4 },
      { clip: 'argue-point', seconds: 3.2 },
      { clip: 'hands-hips', seconds: 2.4 },
    ],
    facesId: 'row-b',
  },
  {
    id: 'row-b',
    who: 'influencer',
    place: { kind: 'stand', x: DOOR_X + 6.2 + 0.48, z: TRACK_Z + 0.15, facing: -Math.PI / 2 },
    clips: [
      { clip: 'hands-hips', seconds: 2.4 },
      { clip: 'argue', seconds: 4.8 },
      { clip: 'argue-point', seconds: 1.6 },
    ],
    facesId: 'row-a',
  },
  {
    id: 'calm-a',
    who: 'nurse',
    place: { kind: 'seat', x: 2.25, side: 'platform' },
    clips: [{ clip: 'seated-talk', seconds: 7.2 }],
    facesId: 'calm-b',
  },
  {
    id: 'calm-b',
    who: 'musician',
    place: { kind: 'seat', x: 2.75, side: 'platform' },
    clips: [{ clip: 'seated-listen', seconds: 8 }],
    facesId: 'calm-a',
  },
  {
    id: 'sipper',
    who: 'gymbro',
    place: { kind: 'seat', x: 3.25, side: 'far' },
    clips: [{ clip: 'seated-sip', seconds: 5.2 }],
    holding: 'fizz-can',
  },
  {
    id: 'phone',
    who: 'student',
    place: { kind: 'seat', x: -2.25, side: 'platform' },
    clips: [{ clip: 'seated-phone', seconds: 6.8 }],
    holding: 'phone-handset',
  },
  {
    id: 'dozer',
    who: 'banker',
    place: { kind: 'seat', x: -3.25, side: 'far' },
    clips: [{ clip: 'seated-doze', seconds: 7 }],
  },
];

/** The row by the door and the quiet chat across the aisle, looped every `TRAIN_LINES_LOOP` seconds. */
export const TRAIN_LINES_LOOP = 24;

export const TRAIN_LINES: readonly TrainLine[] = [
  { by: 'row-a', at: 0.5, seconds: 2.6, text: 'You ate my yoghurt.', tone: 'shout' },
  { by: 'row-b', at: 3.4, seconds: 2.6, text: 'It had no name on it.', tone: 'shout' },
  { by: 'row-a', at: 6.3, seconds: 2.8, text: 'It had my FACE on it.', tone: 'shout' },
  { by: 'row-b', at: 9.4, seconds: 2.6, text: 'A face is not a name.', tone: 'shout' },
  { by: 'calm-a', at: 12.4, seconds: 2.8, text: 'Those two share a flat.', tone: 'whisper' },
  { by: 'calm-b', at: 15.5, seconds: 2.6, text: 'Explains a lot.', tone: 'whisper' },
  { by: 'row-a', at: 18.4, seconds: 2.6, text: 'Strawberry. My favourite.', tone: 'shout' },
  { by: 'row-b', at: 21.2, seconds: 2.4, text: 'It was delicious.', tone: 'say' },
];

/** What the screen says on the way. */
export const TRAIN_RIDE_COPY = {
  waiting: 'Train approaching',
  doors: 'Doors opening',
  boarding: 'Find a seat',
  closing: 'Mind the doors',
  moving: 'Next stop',
  arriving: 'Now arriving',
  alight: 'This is',
  skip: 'Skip to stop',
  skipNote: 'Arrive now',
} as const;

type V3 = readonly [number, number, number];

/** A framing: where the lens stands, what it looks at, and its field. Inside the car or out. */
export interface TrainRideShot {
  readonly eye: V3;
  readonly at: V3;
  readonly fov: number;
  readonly inside: boolean;
}

const W = TRAIN_RIDE.places.wait;
const ST = TRAIN_RIDE.places.stand;

/** The ride's framings, in the station's frame (the car's, once it has stopped). */
export const TRAIN_RIDE_SHOTS = {
  /** On the platform edge behind him, the train running in from the west. */
  platform: {
    eye: [DOOR_X + 7.5, 1.6, W[1] - 0.45],
    at: [DOOR_X - 24, 1.1, TRACK_Z - 0.6],
    fov: 50,
    inside: false,
  },
  /** Over his shoulder, square to the door as it slides. */
  door: {
    eye: [DOOR_X + 2.7, 1.5, W[1] - 0.75],
    at: [DOOR_X - 0.2, 1.05, TRAIN_SIDE_Z + 0.5],
    fov: 46,
    inside: false,
  },
  /** Down the aisle from the west end, as he comes in. */
  aisle: {
    eye: [DOOR_X - 6.6, 1.62, TRACK_Z - 0.25],
    at: [DOOR_X + 2.2, 0.95, TRACK_Z + 0.2],
    fov: 56,
    inside: true,
  },
  /** Across the aisle at him in his seat: knees, feet, face, and the window behind. */
  seat: {
    eye: [ST[0] - 1.05, 0.92, TRACK_Z - 0.72],
    at: [ST[0] + 0.1, 0.5, SEAT_Z],
    fov: 52,
    inside: true,
  },
  /** Wide along the car to the row by the far door, the quiet pair and the can on the way. */
  row: {
    eye: [DOOR_X - 1.6, 1.5, TRACK_Z + 0.55],
    at: [DOOR_X + 6.2, 1.05, TRACK_Z - 0.1],
    fov: 54,
    inside: true,
  },
  /** On the can: lift, tilt, sip. */
  sip: {
    eye: [DOOR_X + 1.2, 1.0, TRACK_Z - 0.3],
    at: [DOOR_X + 3.25, 0.62, SEAT_Z],
    fov: 44,
    inside: true,
  },
  /** Past the one asleep to the far window, the city going by. */
  window: {
    eye: [DOOR_X - 0.9, 1.45, TRACK_Z - 0.5],
    at: [DOOR_X - 6, 1.25, TRACK_Z + 3],
    fov: 52,
    inside: true,
  },
  /** From the aisle to the open door and the platform beyond it. */
  arrive: {
    eye: [DOOR_X - 1.4, 1.6, TRACK_Z + 0.55],
    at: [DOOR_X + 0.6, 1.1, TRAIN_SIDE_Z - 2.6],
    fov: 54,
    inside: true,
  },
  /** On the platform as he steps out, the train behind him. */
  out: {
    eye: [DOOR_X - 7.6, 1.5, W[1] - 0.55],
    at: [DOOR_X + 0.4, 0.95, TRAIN_SIDE_Z],
    fov: 48,
    inside: false,
  },
} as const satisfies Record<string, TrainRideShot>;

export type TrainRideShotId = keyof typeof TRAIN_RIDE_SHOTS;

/** The cruise's framings, in turn, each held this long. */
export const TRAIN_RIDE_CRUISE_SHOTS: readonly TrainRideShotId[] = ['seat', 'row', 'sip', 'window'];
export const TRAIN_RIDE_SHOT_SECONDS = 5.5;
