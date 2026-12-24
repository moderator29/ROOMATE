/**
 * Riverside Central for the films (Lane D, 15 December 2026): where film 2's
 * station and train shots stand, and where the raccoons in them stand and sit.
 *
 * One source for the film, the game and the studio harness. Every number is
 * in the station's own frame (`RIVERSIDE_CENTRAL`: metres, x along the
 * platforms with east +x, z from the tracks (negative) to the street face at
 * z = 0, y up, hall floor and platform tops both at y = 0), and every one is
 * worked out from `RIVERSIDE_CENTRAL` and the network, not typed twice. Put
 * the station frame at `RIVERSIDE_CENTRAL_SITE` in the city (no rotation)
 * for world coordinates.
 *
 * The hero train is the Moss Line calling at platform 3: it runs in from the
 * west (-x) and stops with its cab at `RAIL_STOP_X`. Its doors and seats are
 * listed per car, so a shot of "the door gag" or "the seat-hog" asks for car
 * 2, door 1 and gets a place, not a guess.
 */

import { SEAT_CUSHION_M } from '../clips/kit.js';
import { RIVERSIDE_CENTRAL } from './station.js';
import { PLATFORM_SHOW } from './show.js';

type V3 = readonly [number, number, number];

const T = RIVERSIDE_CENTRAL.train;
const P = RIVERSIDE_CENTRAL.platforms;
const Q = RIVERSIDE_CENTRAL.concourse;
const H = RIVERSIDE_CENTRAL.hall;

/** Where a train's cab stops: the marker near the platform's east end. */
export const RAIL_STOP_X = 50;

/** Door centres along a car, from its middle (three a side). */
export const RAIL_CAR_DOOR_X = [-6.2, 0, 6.2] as const;

/** The hero track: platform 3, Moss Line, eastbound, platform on the -z side. */
export const HERO_RAIL_TRACK = {
  platform: '3',
  lineId: 'moss',
  direction: 0,
  trackZ: P.tracks[0],
  heading: 1,
  /** The platform is toward -z of the train. */
  side: -1,
  cars: 4,
} as const;

/** The middle of car `i` (0 is the leading car) standing at the stop. */
export function heroCarCentreX(i: number): number {
  return RAIL_STOP_X - HERO_RAIL_TRACK.heading * (T.carLength / 2 + i * (T.carLength + T.gap));
}

/** The platform edge face of the hero train, and the platform's own edge. */
const TRAIN_SIDE_Z = HERO_RAIL_TRACK.trackZ + HERO_RAIL_TRACK.side * (T.carWidth / 2);
const PLATFORM_EDGE_Z = P.islands[0] + (P.width / 2) * -HERO_RAIL_TRACK.side;

/** Facing (radians about Y, 0 = +z) from the platform toward the train. */
const TO_TRAIN = 0;

export interface RailDoorAnchor {
  readonly car: number;
  readonly door: number;
  /** The doorway's middle on the train's side, at floor height. */
  readonly at: V3;
  /** Where a raccoon waits for it, behind the tactile strip, facing the train. */
  readonly wait: V3;
  /** One step inside, in the vestibule, facing the platform. */
  readonly inside: V3;
  /** The doorway's middle over the gap, halfway from the platform edge to the car's side. */
  readonly sill: V3;
}

export interface RailSeatAnchor {
  readonly car: number;
  /** Which bench, west to east, and which side of the aisle. */
  readonly bench: number;
  readonly side: 'platform' | 'far';
  /** The cushion surface under the hips. */
  readonly at: V3;
  /** Facing across the aisle. */
  readonly facing: number;
}

/** Every platform-side door of the hero train, car by car. */
export const HERO_TRAIN_DOORS: readonly RailDoorAnchor[] = Array.from(
  { length: HERO_RAIL_TRACK.cars },
  (_, car) =>
    RAIL_CAR_DOOR_X.map((dx, door): RailDoorAnchor => {
      const x = heroCarCentreX(car) + dx;
      return {
        car,
        door,
        at: [x, 0, TRAIN_SIDE_Z],
        wait: [x + 1.1, 0, PLATFORM_EDGE_Z - P.tactileWidth - 1.1],
        inside: [x, 0, TRAIN_SIDE_Z + 0.9],
        sill: [x, 0, (TRAIN_SIDE_Z + PLATFORM_EDGE_Z) / 2],
      };
    }),
).flat();

/**
 * Where a rider lines up on the platform to board straight to `to`: on the
 * line from `to` through the doorway's sill, `back` metres short of the sill.
 * Walked from there to `to` in one straight leg, he crosses the gap square
 * through the doorway's middle, never through a leaf or the frame; riders
 * lined up at different `back`s and walked at one pace pass the sill in turn.
 */
export function boardingLineUp(
  door: RailDoorAnchor,
  to: { readonly x: number; readonly z: number },
  back: number,
): { x: number; z: number; facingDeg: number } {
  const dx = to.x - door.sill[0];
  const dz = to.z - door.sill[2];
  const run = Math.hypot(dx, dz) || 1;
  return {
    x: door.sill[0] - (dx / run) * back,
    z: door.sill[2] - (dz / run) * back,
    facingDeg: (Math.atan2(dx, dz) * 180) / Math.PI,
  };
}

/**
 * The carriage's seats: long benches along both sides between the doors
 * (two between each pair of doors, one at each end), cushion 0.15 m above
 * the floor, 0.5 m a place.
 *
 * The cushion is at a raccoon's knee, not a person's (`SEAT_CUSHION_M`):
 * sat in the `seated` clip his soles are flat on the floor (measured on the
 * rig standing, 16 December). Any higher and his feet hang in the air.
 */
export const RAIL_SEAT = {
  heightM: SEAT_CUSHION_M,
  pitchM: 0.5,
  /** Cushion middle in from the car's side wall. */
  inM: 0.42,
  /** The cushion, front to back; its middle to the backrest where that meets it; the back's slope and top over it. */
  depthM: 0.44,
  backM: 0.17,
  backSlope: 0.1,
  backTopM: 0.6,
  /** Bench extents along the car, from its middle: [from, to]. */
  benches: [
    [-9.0, -7.2],
    [-5.2, -1.0],
    [1.0, 5.2],
    [7.2, 9.0],
  ] as const,
} as const;

export const HERO_TRAIN_SEATS: readonly RailSeatAnchor[] = Array.from(
  { length: HERO_RAIL_TRACK.cars },
  (_, car) =>
    RAIL_SEAT.benches.flatMap(([from, to], bench) =>
      (['platform', 'far'] as const).flatMap((side) => {
        const across = side === 'platform' ? HERO_RAIL_TRACK.side : -HERO_RAIL_TRACK.side;
        const z = HERO_RAIL_TRACK.trackZ + across * (T.carWidth / 2 - RAIL_SEAT.inM);
        const places = Math.max(1, Math.floor((to - from) / RAIL_SEAT.pitchM));
        const start = (from + to) / 2 - ((places - 1) * RAIL_SEAT.pitchM) / 2;
        return Array.from({ length: places }, (_, i): RailSeatAnchor => ({
          car,
          bench,
          side,
          at: [heroCarCentreX(car) + start + i * RAIL_SEAT.pitchM, RAIL_SEAT.heightM, z],
          facing: across < 0 ? 0 : Math.PI,
        }));
      }),
    ),
).flat();

/** Gate centres along the gate line, west to east. */
export const RAIL_GATE_X: readonly number[] = Array.from(
  { length: Q.gates },
  (_, i) => -((Q.gates - 1) * Q.gateSpacing) / 2 + i * Q.gateSpacing,
);

/** A place for a raccoon: where, which way, doing what. */
export interface RailSpot {
  readonly at: V3;
  readonly facing: number;
  readonly doing: 'standing' | 'queuing' | 'sitting' | 'staff';
}

/** Standing and sitting spots in the hall and on the platform. */
export const RAIL_FILM_SPOTS = {
  /** In through the middle street doors. */
  hallEntrance: { at: [0, 0, -2], facing: Math.PI, doing: 'standing' },
  /** At the first ticket machine on the west wall, and two behind. */
  machineQueue: [
    { at: [-30.2, 0, -5], facing: -Math.PI / 2, doing: 'queuing' },
    { at: [-29.2, 0, -5.2], facing: -Math.PI / 2, doing: 'queuing' },
    { at: [-28.3, 0, -5.4], facing: -Math.PI / 2, doing: 'queuing' },
  ],
  /** The ticket office windows on the east wall: the clerk behind, the customer in front. */
  officeClerk: { at: [32.2, 0, -8], facing: -Math.PI / 2, doing: 'staff' },
  officeCustomer: { at: [30.2, 0, -8], facing: Math.PI / 2, doing: 'queuing' },
  /** Staff at the gate line, on the hall side of the wide gate. */
  gateStaff: {
    at: [
      -((Q.gates - 1) * Q.gateSpacing) / 2 + Q.gates * Q.gateSpacing + 2.6,
      0,
      Q.gateLineZ + 1.6,
    ],
    facing: Math.PI,
    doing: 'staff',
  },
  /** Walking through gate 4, hall side then platform side. */
  gateIn: { at: [RAIL_GATE_X[3] ?? 0, 0, Q.gateLineZ + 1.2], facing: Math.PI, doing: 'standing' },
  gateOut: { at: [RAIL_GATE_X[3] ?? 0, 0, Q.gateLineZ - 1.2], facing: Math.PI, doing: 'standing' },
  /** The guard on platform 3, near the cab's stop, facing along the train. */
  platformGuard: {
    at: [RAIL_STOP_X - 4, 0, PLATFORM_EDGE_Z - P.tactileWidth - 1.4],
    facing: -Math.PI / 2,
    doing: 'staff',
  },
  /** Waiting on platform 3, behind the tactile strip. */
  platformWaiting: [-14, -6, 2.5, 12, 22, 31].map((x): RailSpot => ({
    at: [x, 0, PLATFORM_EDGE_Z - P.tactileWidth - 1.6],
    facing: TO_TRAIN,
    doing: 'standing',
  })),
} as const satisfies Record<string, RailSpot | readonly RailSpot[]>;

/** One framed camera move: from one framing to another, eased, over `seconds`. */
export interface RailShot {
  readonly from: { readonly eye: V3; readonly at: V3; readonly fov: number };
  readonly to: { readonly eye: V3; readonly at: V3; readonly fov: number };
  readonly seconds: number;
}

const DOOR = HERO_TRAIN_DOORS.find((d) => d.car === 1 && d.door === 1);
const DOOR_X = DOOR === undefined ? heroCarCentreX(1) : DOOR.at[0];
const CAR1 = heroCarCentreX(1);

/** Film 2's station and train shots, in the order the film uses them. */
export const RAIL_FILM_SHOTS = {
  /** From the sky down onto the hall roof and the platforms behind it: 6.5 s. */
  aerial: {
    from: { eye: [70, 150, 150], at: [0, 0, -28], fov: 38 },
    to: { eye: [36, 34, 52], at: [-2, 4, -20], fov: 46 },
    seconds: 6.5,
  },
  /** The street face under the canopy, the crew walking in. */
  forecourt: {
    from: { eye: [-14, 4.4, 64], at: [2, 7, -8], fov: 48 },
    to: { eye: [-6, 2.2, 22], at: [0, 3, -4], fov: 50 },
    seconds: 5,
  },
  /** The hall: departure board, machines, the gate line beyond. */
  hall: {
    from: { eye: [-19, 1.7, -2.6], at: [-3, 2.6, -12.5], fov: 55 },
    to: { eye: [-12, 1.6, -9], at: [0, 1.4, Q.gateLineZ], fov: 50 },
    seconds: 5,
  },
  /** Low at the gates as the crew tap through, the staff beside them. */
  gates: {
    from: { eye: [6, 1.1, Q.gateLineZ - 3.5], at: [0, 1, Q.gateLineZ + 2], fov: 48 },
    to: { eye: [4.5, 1.2, Q.gateLineZ - 3], at: [-1, 1.1, Q.gateLineZ + 1], fov: 44 },
    seconds: 4,
  },
  /** Down the platform as the train runs in and stops. */
  arrival: {
    from: {
      eye: [-28, 1.75, PLATFORM_EDGE_Z - 5.2],
      at: [22, 1.5, HERO_RAIL_TRACK.trackZ - 0.2],
      fov: 55,
    },
    to: { eye: [-20, 1.7, PLATFORM_EDGE_Z - 4.6], at: [30, 1.6, HERO_RAIL_TRACK.trackZ], fov: 50 },
    seconds: PLATFORM_SHOW.metro.approachSeconds,
  },
  /** Square on to car 2's middle door as it slides open: the door gag. */
  door: {
    from: {
      eye: [DOOR_X + 0.4, 1.45, PLATFORM_EDGE_Z - 4.2],
      at: [DOOR_X, 1.2, TRAIN_SIDE_Z],
      fov: 40,
    },
    to: {
      eye: [DOOR_X + 0.2, 1.4, PLATFORM_EDGE_Z - 3.4],
      at: [DOOR_X, 1.15, TRAIN_SIDE_Z],
      fov: 38,
    },
    seconds: 4,
  },
  /** Inside car 2, down the aisle: the seat-hog on the far bench. */
  interior: {
    from: {
      eye: [CAR1 - 8.6, 1.55, HERO_RAIL_TRACK.trackZ + 0.3],
      at: [CAR1 + 4, 1.1, HERO_RAIL_TRACK.trackZ - 0.2],
      fov: 62,
    },
    to: {
      eye: [CAR1 - 6.8, 1.45, HERO_RAIL_TRACK.trackZ + 0.2],
      at: [CAR1 + 2, 0.9, HERO_RAIL_TRACK.trackZ - 0.4],
      fov: 56,
    },
    seconds: 5,
  },
  /** A seated raccoon against the window, the city going by behind him. */
  window: {
    from: {
      eye: [CAR1 + 2.2, 1.2, HERO_RAIL_TRACK.trackZ + 0.35],
      at: [CAR1 + 2.2, 1.1, TRAIN_SIDE_Z],
      fov: 46,
    },
    to: {
      eye: [CAR1 + 2.0, 1.15, HERO_RAIL_TRACK.trackZ + 0.5],
      at: [CAR1 + 2.2, 1.05, TRAIN_SIDE_Z],
      fov: 42,
    },
    seconds: 5,
  },
  /** From the platform's west end as the train pulls away into the portal. */
  departure: {
    from: {
      eye: [-50, 2.2, PLATFORM_EDGE_Z - 2.5],
      at: [10, 1.6, HERO_RAIL_TRACK.trackZ],
      fov: 44,
    },
    to: { eye: [-48, 2.4, PLATFORM_EDGE_Z - 2.5], at: [60, 1.8, HERO_RAIL_TRACK.trackZ], fov: 40 },
    seconds: PLATFORM_SHOW.metro.departSeconds,
  },
} as const satisfies Record<string, RailShot>;

export type RailFilmShotId = keyof typeof RAIL_FILM_SHOTS;

/**
 * When things happen at the platform, seconds from the moment the train is
 * first seen: Lane C's door chime and platform announcement hang off these.
 */
export const RAIL_FILM_BEATS = (() => {
  const s = PLATFORM_SHOW.metro;
  const stopped = s.approachSeconds;
  const doorsOpen = stopped + s.doorsOpenSeconds;
  const closing = doorsOpen + s.boardSeconds;
  const shut = closing + s.doorsCloseSeconds;
  return {
    /** The platform announcement: the train is approaching. */
    announce: 0,
    stopped,
    /** The door chime, as the doors begin to slide. */
    doorsOpening: stopped,
    doorsOpen,
    /** The warning tone and "stand clear of the doors". */
    doorsClosing: closing,
    shut,
    gone: shut + s.departSeconds,
  } as const;
})();

/** The hall's size, for a lens that wants to keep inside it. */
export const RAIL_HALL_BOX = {
  x: [-H.length / 2, H.length / 2],
  z: [-H.depth, 0],
  y: [0, H.eaves],
} as const;
