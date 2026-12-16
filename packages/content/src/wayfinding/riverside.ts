/**
 * Riverside Central, signed the way a real metro hall is signed: numbered
 * exits with where each comes out and how far, platform numbers with their
 * line and where the trains go, a directory at the gate line, tactile guide
 * lines from every entrance, half-height platform gates with a numbered
 * boarding position at every door, and the queue marks either side of it.
 *
 * Everything is worked out from the station's own measurements
 * (`../rail/station.ts`), its tracks, and the network (`../rail/network.ts`),
 * so a sign can never point at an exit that is not there: exit numbers are
 * the entrances west to east, platform numbers and next stops are the
 * network's, a boarding position is a door the train really stops at.
 */

import { RIVERSIDE_CENTRAL, STATION_CITY } from '../rail/station.js';
import { RAIL_CAR_DOOR_X, RAIL_STOP_X } from '../rail/film.js';
import { TAILWAY_DISTRICTS, tailwayLine, tailwayStop } from '../rail/network.js';
import type { PlacedSign, SignFace, SignRow } from './kit.js';
import { signDistance } from './kit.js';

const H = RIVERSIDE_CENTRAL.hall;
const E = RIVERSIDE_CENTRAL.entrances;
const Q = RIVERSIDE_CENTRAL.concourse;
const P = RIVERSIDE_CENTRAL.platforms;
const T = RIVERSIDE_CENTRAL.train;
const F = RIVERSIDE_CENTRAL.forecourt;
const STATION_ID = 'central';

/** Each track at the station: its line, direction of running, platform and which way the island is. */
export const RIVERSIDE_TRACKS = [
  { z: P.tracks[0], line: 'moss', direction: 0, platform: '3', heading: 1, side: -1 },
  { z: P.tracks[1], line: 'moss', direction: 1, platform: '4', heading: -1, side: 1 },
  { z: P.tracks[2], line: 'copper', direction: 1, platform: '1', heading: 1, side: -1 },
  { z: P.tracks[3], line: 'copper', direction: 0, platform: '2', heading: -1, side: 1 },
] as const;
export type RiversideTrack = (typeof RIVERSIDE_TRACKS)[number];

/* ------------------------------------------------------------------ exits */

export interface RiversideExit {
  /** On the signs: the entrances numbered west to east. */
  readonly number: string;
  /** The entrance's middle on the street face, station metres. */
  readonly x: number;
  /** Where it comes out, nearest first, with the walk in metres. */
  readonly to: readonly { readonly name: string; readonly metres: number }[];
}

const here = tailwayStop(STATION_ID)?.at ?? { x: 0, z: 0 };
/** Station metres to city metres: the hall's street face is the stop's own point. */
function city(x: number, z: number): { x: number; z: number } {
  return { x: here.x + x, z: here.z + z };
}
function walk(from: { x: number; z: number }, to: { x: number; z: number }): number {
  return Math.hypot(to.x - from.x, to.z - from.z);
}
function district(id: string): { x: number; z: number } {
  return TAILWAY_DISTRICTS.find((d) => d.id === id)?.centre ?? here;
}
const BUS = tailwayStop('central-bus')?.at ?? here;
const TAXI_X = STATION_CITY.taxis.reduce((a, b) => a + b, 0) / STATION_CITY.taxis.length;
const TAXIS = city(TAXI_X, F.depth + 2.6);

/** The three exits, west to east, and where each comes out. */
export const RIVERSIDE_EXITS: readonly RiversideExit[] = E.at.map((x, i) => {
  const door = city(x, 0);
  const to =
    i === 0
      ? [{ name: 'Market Row', metres: walk(door, district('market-row')) }]
      : i === 1
        ? [{ name: 'Ring Road', metres: walk(door, district('ring-road')) }]
        : [
            { name: 'Taxis', metres: walk(door, TAXIS) },
            { name: 'Bus station', metres: walk(door, BUS) },
          ];
  return { number: String(i + 1), x, to };
});

/* -------------------------------------------------------------- platforms */

/** Where the trains from a track go: the next two stops, or that it ends here. */
export function trackDestinations(track: RiversideTrack): {
  readonly lineName: string;
  readonly colour: string;
  readonly towards: readonly string[];
} {
  const line = tailwayLine(track.line);
  if (line === undefined) return { lineName: track.line, colour: '#888888', towards: [] };
  const at = line.stops.indexOf(STATION_ID);
  const ahead =
    track.direction === 0 ? line.stops.slice(at + 1) : line.stops.slice(0, at).reverse();
  return {
    lineName: line.name,
    colour: line.colour,
    towards: ahead.map((id) => tailwayStop(id)?.name ?? id),
  };
}

function towardsLine(track: RiversideTrack): string {
  const { towards } = trackDestinations(track);
  if (towards.length === 0) return 'Arrivals only';
  const last = towards[towards.length - 1] ?? '';
  return towards.length === 1 ? `To ${last}` : `To ${towards[0] ?? ''} and ${last}`;
}

/* ----------------------------------------------------- doors and queueing */

/** One doorway a train stops at, at its platform: the gate opening and its position number. */
export interface BoardingPosition {
  readonly platform: string;
  /** Car and door, from the front of the train, 1-based: painted "car-door". */
  readonly code: string;
  readonly x: number;
  /** The platform edge, and a unit step from the edge into the platform. */
  readonly edgeZ: number;
  readonly inward: 1 | -1;
}

/** The island beside a track (each track has one). */
function islandsBeside(z: number): number[] {
  return P.islands.filter((island) => Math.abs(island - z) < P.width / 2 + T.carWidth);
}

/** The platform edge of a track, and which way is into the platform from it. */
export function trackEdge(track: RiversideTrack): { edgeZ: number; inward: 1 | -1 } {
  const island = islandsBeside(track.z)[0] ?? track.z;
  const inward = island < track.z ? -1 : 1;
  return { edgeZ: island - inward * (P.width / 2), inward };
}

/** Every doorway every train stops at, platform by platform, front car first. */
export const RIVERSIDE_BOARDING: readonly BoardingPosition[] = RIVERSIDE_TRACKS.flatMap((track) => {
  const cars = tailwayLine(track.line)?.cars ?? 4;
  const { edgeZ, inward } = trackEdge(track);
  return Array.from({ length: cars }, (_, car) => {
    const centre =
      track.heading * RAIL_STOP_X - track.heading * (T.carLength / 2 + car * (T.carLength + T.gap));
    /* Doors numbered from the front of the car, the way the train runs. */
    const doors = [...RAIL_CAR_DOOR_X].sort((a, b) => track.heading * (b - a));
    return doors.map((dx, door): BoardingPosition => ({
      platform: track.platform,
      code: `${car + 1}-${door + 1}`,
      x: centre + dx,
      edgeZ,
      inward,
    }));
  }).flat();
});

/** The half-height platform gates: how far in from the edge, their height, the opening. */
export const PLATFORM_GATES = {
  inset: 0.28,
  height: 1.35,
  /** The clear opening at each door, wider than the train's door. */
  opening: T.doorWidth + 0.6,
  /** Gates run the platform's length less this at each end. */
  endClear: 2.5,
  panel: '#d7dde0',
} as const;

/** One place to stand and wait at a door: beside it, never in front of it. */
export interface QueueMark {
  readonly platform: string;
  readonly code: string;
  readonly lane: 'left' | 'right';
  /** 0 is the front of the queue. */
  readonly place: number;
  readonly at: readonly [number, number, number];
  /** Facing the train (radians about y, 0 = +z). */
  readonly facing: number;
}

const QUEUE_LANE_X = 1.0;
const QUEUE_FIRST_M = 1.3;
const QUEUE_STEP_M = 0.8;
export const QUEUE_PLACES = 3;

/**
 * Where people queue at every door, both sides of it, three deep: the data
 * the crowd fills (city life owns the people; these are the marks).
 */
export const RIVERSIDE_QUEUE_MARKS: readonly QueueMark[] = RIVERSIDE_BOARDING.flatMap((door) =>
  (['left', 'right'] as const).flatMap((lane) =>
    Array.from({ length: QUEUE_PLACES }, (_, place): QueueMark => {
      const z = door.edgeZ + door.inward * (QUEUE_FIRST_M + place * QUEUE_STEP_M);
      return {
        platform: door.platform,
        code: door.code,
        lane,
        place,
        at: [door.x + (lane === 'left' ? -QUEUE_LANE_X : QUEUE_LANE_X), 0, z],
        facing: door.inward > 0 ? Math.PI : 0,
      };
    }),
  ),
);

/* -------------------------------------------------------------- the signs */

const EXIT_ROWS: readonly SignRow[] = RIVERSIDE_EXITS.flatMap((exit) =>
  exit.to.map((to) => ({ badge: exit.number, label: to.name, value: signDistance(to.metres) })),
);

function exitFace(exit: RiversideExit): SignFace {
  const first = exit.to[0];
  const rest = exit.to.slice(1).map((to) => to.name);
  return {
    tone: 'exit',
    badge: exit.number,
    pictos: ['exit'],
    label: first?.name ?? 'Exit',
    ...(rest.length > 0 ? { sub: rest.join(' · ') } : { sub: 'Way out' }),
    arrow: 'ahead',
  };
}

const WAY_OUT: SignFace = {
  tone: 'exit',
  pictos: ['exit'],
  label: 'Way out',
  sub: `Exits ${RIVERSIDE_EXITS.map((e) => e.number).join(' ')}`,
  arrow: 'ahead',
};

const ALL_PLATFORMS = [...RIVERSIDE_TRACKS].map((t) => t.platform).sort();
const TRAINS: SignFace = {
  tone: 'platform',
  pictos: ['train'],
  label: 'Trains',
  sub: `Platforms ${ALL_PLATFORMS.join(' ')}`,
  arrow: 'ahead',
};

/** The two stairwells down from the hall: which island each reaches. */
export const RIVERSIDE_STAIRWELLS = [
  { x: -10, island: P.islands[0] },
  { x: 10, island: P.islands[1] },
] as const;

function tracksOf(island: number): RiversideTrack[] {
  return RIVERSIDE_TRACKS.filter((t) => islandsBeside(t.z).includes(island));
}

function stairFace(island: number): SignFace {
  const tracks = tracksOf(island);
  const first = tracks[0];
  const dest = first === undefined ? undefined : trackDestinations(first);
  return {
    tone: 'platform',
    badge: tracks
      .map((t) => t.platform)
      .sort()
      .join(' '),
    ...(dest === undefined ? {} : { badgeColour: dest.colour, stripe: dest.colour }),
    pictos: ['stairsDown'],
    label: dest?.lineName ?? 'Platforms',
    sub: tracks
      .map((t) => trackDestinations(t).towards.at(-1))
      .filter((name): name is string => name !== undefined)
      .join(' · '),
  };
}

function platformFace(track: RiversideTrack): SignFace {
  const dest = trackDestinations(track);
  return {
    tone: 'platform',
    badge: track.platform,
    badgeColour: dest.colour,
    stripe: dest.colour,
    label: dest.lineName,
    sub: towardsLine(track),
  };
}

const HALL_SIGN_Y = 3.7;
const GATE_X = (() => {
  const first = -((Q.gates - 1) * Q.gateSpacing) / 2;
  return (first - Q.gateSpacing / 2 + first + Q.gates * Q.gateSpacing + 2.1) / 2;
})();

/** The hall's signs: exits, the gate line, the stairwells, facilities and the directory. */
export function riversideHallSigns(): PlacedSign[] {
  const out: PlacedSign[] = [];
  for (const exit of RIVERSIDE_EXITS) {
    /* Over each entrance: trains for those coming in, the exit for those going out. */
    out.push({
      kind: 'hanging',
      at: [exit.x, HALL_SIGN_Y, -1.6],
      size: [2.8, 0.62],
      face: TRAINS,
      back: exitFace(exit),
    });
    /* The exit's number painted on the floor inside the door, read walking out. */
    out.push({
      kind: 'floor',
      at: [exit.x, 0, -2.9],
      turn: Math.PI,
      size: [1.6, 0.8],
      face: { tone: 'paintWarn', badge: exit.number, pictos: ['exit'], arrow: 'ahead' },
    });
  }
  out.push({
    kind: 'hanging',
    at: [GATE_X, HALL_SIGN_Y - 0.2, -17.6],
    size: [4.4, 0.7],
    face: {
      tone: 'platform',
      pictos: ['train', 'ticket'],
      label: `Platforms ${ALL_PLATFORMS.join(' ')}`,
      sub: 'Tap in at the gates',
      arrow: 'ahead',
    },
    back: WAY_OUT,
  });
  for (const well of RIVERSIDE_STAIRWELLS) {
    out.push({
      kind: 'hanging',
      at: [well.x, HALL_SIGN_Y - 0.2, -20.1],
      size: [2.9, 0.66],
      face: stairFace(well.island),
      back: WAY_OUT,
    });
  }
  /* The lift, between the stairwells. */
  out.push({
    kind: 'wall',
    at: [0, 2.85, -21.88],
    size: [1.9, 0.42],
    face: {
      tone: 'service',
      pictos: ['lift', 'accessible'],
      label: 'Lift',
      sub: `Platforms ${ALL_PLATFORMS.join(' ')}`,
    },
  });
  /* Tickets over the machines on the west wall, read along the hall. */
  out.push({
    kind: 'blade',
    at: [-H.length / 2 + 0.12 + 0.75, 3.1, -3.2],
    size: [1.5, 0.46],
    face: { tone: 'service', pictos: ['ticket'], label: 'Tickets', arrow: 'ahead' },
    back: { tone: 'service', pictos: ['ticket'], label: 'Tickets' },
  });
  /* The ticket office on the east wall. */
  out.push({
    kind: 'wall',
    at: [H.length / 2 - 0.66, 2.7, -8],
    turn: -Math.PI / 2,
    size: [4.6, 0.5],
    face: { tone: 'service', pictos: ['ticket', 'info'], label: 'Tickets and help' },
  });
  /* Toilets past the gates, on the east wall. */
  out.push({
    kind: 'blade',
    at: [H.length / 2 - 0.12 - 0.7, 2.9, -22.4],
    size: [1.4, 0.44],
    face: { tone: 'service', pictos: ['toilets', 'accessible'], label: 'Toilets' },
  });
  /* The shop and the coffee kiosk, signed like a facility, not a brand. */
  out.push({
    kind: 'wall',
    at: [-21, 2.12, -7.6],
    size: [2.6, 0.42],
    face: { tone: 'service', pictos: ['shop', 'phone'], label: 'Snacks', sub: 'Drinks · Papers' },
  });
  /* The directory by the gates: platforms one side, ways out the other. */
  out.push({
    kind: 'totem',
    at: [-7.2, 1.15, -15.2],
    size: [1.05, 1.9],
    face: {
      tone: 'platform',
      label: 'Platforms',
      rows: [...RIVERSIDE_TRACKS]
        .sort((a, b) => a.platform.localeCompare(b.platform))
        .map((track) => {
          const dest = trackDestinations(track);
          return {
            badge: track.platform,
            label: dest.towards.at(-1) ?? 'Arrivals',
            value: dest.lineName.replace(' Line', ''),
          };
        }),
    },
    back: {
      tone: 'exit',
      label: 'Way out',
      rows: [
        ...EXIT_ROWS,
        { picto: 'lift', label: 'Lift', arrow: 'ahead' },
        { picto: 'toilets', label: 'Toilets', arrow: 'right' },
      ],
    },
  });
  return out;
}

/** The platforms' signs: line and destination along each edge, the way out, boarding positions. */
export function riversidePlatformSigns(): PlacedSign[] {
  const out: PlacedSign[] = [];
  for (const track of RIVERSIDE_TRACKS) {
    const { edgeZ, inward } = trackEdge(track);
    /* Under the canopy over the edge, read along the platform. */
    for (const x of [-34, -4, 26]) {
      out.push({
        kind: 'hanging',
        at: [x * track.heading, 3.55, edgeZ + inward * 1.6],
        turn: Math.PI / 2,
        size: [2.5, 0.56],
        face: platformFace(track),
        hangTo: P.canopyHeight - 0.13,
      });
    }
  }
  for (const well of RIVERSIDE_STAIRWELLS) {
    /* The stair heads open to the east: the way out is signed over the opening. */
    out.push({
      kind: 'hanging',
      at: [well.x + 3.4, 3.4, well.island],
      turn: Math.PI / 2,
      size: [2.4, 0.56],
      face: { ...WAY_OUT, pictos: ['exit', 'stairsDown'] },
      hangTo: P.canopyHeight - 0.13,
    });
  }
  for (const door of RIVERSIDE_BOARDING) {
    const facingTrain = door.inward > 0 ? Math.PI : 0;
    /* The position number, read standing at the gate facing the train. */
    out.push({
      kind: 'floor',
      at: [door.x, 0, door.edgeZ + door.inward * 0.95],
      turn: facingTrain,
      size: [0.9, 0.42],
      face: { tone: 'paint', badge: door.code },
    });
    /* Board at the sides, let people off down the middle. */
    out.push({
      kind: 'floor',
      at: [door.x, 0, door.edgeZ + door.inward * 1.7],
      turn: facingTrain,
      size: [0.5, 0.7],
      face: { tone: 'paint', arrow: 'back' },
    });
    for (const lane of [-1, 1]) {
      out.push({
        kind: 'floor',
        at: [door.x + lane * QUEUE_LANE_X, 0, door.edgeZ + door.inward * 1.7],
        turn: facingTrain,
        size: [0.5, 0.7],
        face: { tone: 'paintWarn', arrow: 'ahead' },
      });
    }
  }
  return out;
}

/* ------------------------------------------------------- tactile guidance */

/** A tactile guide line (raised bars along the walk) or a warning pad (dots). */
export interface TactileRun {
  readonly kind: 'guide' | 'warning';
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  /** Width across the walk, metres. */
  readonly width: number;
}

const GUIDE_W = 0.3;
const TURN_Z = Q.gateLineZ + 1.9;
const WIDE_GATE_X = -((Q.gates - 1) * Q.gateSpacing) / 2 + Q.gates * Q.gateSpacing + 1;

/**
 * The hall's tactile lines: from each entrance straight in, across to the
 * wide gate, and warning dots at the top of each stair, the lift and every
 * decision point. The middle entrance's line steps round the clock column.
 */
export function riversideTactile(): TactileRun[] {
  const out: TactileRun[] = [];
  const xs = RIVERSIDE_EXITS.map((e) => (e.x === 0 ? 1.2 : e.x));
  for (const x of xs) {
    out.push({ kind: 'guide', from: [x, -0.8], to: [x, TURN_Z], width: GUIDE_W });
    out.push({ kind: 'warning', from: [x, -0.4], to: [x, -0.8], width: 0.6 });
  }
  const west = Math.min(...xs);
  const east = Math.max(...xs);
  out.push({ kind: 'guide', from: [west, TURN_Z], to: [east, TURN_Z], width: GUIDE_W });
  out.push({
    kind: 'guide',
    from: [WIDE_GATE_X, TURN_Z],
    to: [WIDE_GATE_X, Q.gateLineZ + 0.9],
    width: GUIDE_W,
  });
  for (const x of [...xs, WIDE_GATE_X]) {
    out.push({ kind: 'warning', from: [x, TURN_Z + 0.3], to: [x, TURN_Z - 0.3], width: 0.6 });
  }
  for (const well of RIVERSIDE_STAIRWELLS) {
    out.push({ kind: 'warning', from: [well.x, -20.0], to: [well.x, -20.36], width: 3 });
  }
  out.push({ kind: 'warning', from: [0, -21.5], to: [0, -21.86], width: 1.6 });
  return out;
}
