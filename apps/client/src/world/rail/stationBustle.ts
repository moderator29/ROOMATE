/**
 * Riverside Central, busy: the commuters who move (the founder, 16
 * December: "city vibes busy people around"). `stationPeople.ts` seats and
 * stands the calm few; these walk.
 *
 * - **The hall.** People walk the forecourt pavement, turn in at a door,
 *   some stop at a ticket machine, pass the gates and go down a stairwell
 *   to the subway; a while later they come back up, out through the gates
 *   and a door, and walk on along the pavement. Every walk is one closed
 *   loop, so nobody appears or vanishes in sight: below, they are under the
 *   flight they went down.
 * - **The platforms.** For every train on every face, people come up the
 *   island stair and wait beside a door, step in when it opens and ride out
 *   with the train; the people it brings stand at the doors as it pulls in,
 *   step off, and go down the stair. Each train uses every other door, so
 *   the next train's people never wait where the last train's are boarding.
 *
 * A pure function of the station's clock (`minuteRef`) and the hour, with
 * looks and paces seeded by id: the same minute is the same picture on
 * every device and every frame of a film. Tuning is `STATION_BUSTLE`.
 */

import {
  PLATFORM_SHOW,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  RIVERSIDE_CENTRAL,
  STATION_BUSTLE,
  stationBusyAt,
  tailwayLine,
  type TailwayLine,
} from '@roomate/content';
import {
  createRng,
  makeCitizens,
  nextRandom,
  seedFromString,
  tailwayCalls,
  tailwayDayOf,
  tailwayTripsOf,
  type CitizenLook,
  type CrowdPerson,
  type TailwayDirection,
} from '@roomate/sim';
import { CARRIAGE_DOOR_X } from './carriage/carriageKit.ts';
import { STAIRWELLS } from './Concourse.tsx';
import { PLATFORM_STAIR, STOP_X, TRACKS } from './Platforms.tsx';
import { FLOOR, carCentres } from './Train.tsx';

const Q = RIVERSIDE_CENTRAL.concourse;
const P = RIVERSIDE_CENTRAL.platforms;
const T = RIVERSIDE_CENTRAL.train;
const B = STATION_BUSTLE;
const RS = RAIL_REAL_SECONDS_PER_SIM_MINUTE;
/** The foot of a flight: fourteen treads of 0.17 m, the hall's and the islands' alike. */
const FOOT = -PLATFORM_STAIR.rise * PLATFORM_STAIR.treads;

interface Point3 {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

interface Pose {
  x: number;
  y: number;
  z: number;
  facing: number;
  speed: number;
}

/** A plain hash in [0, 1), seeded by a string: a person's own pace, gate, door. */
function unitOf(key: string): number {
  return nextRandom(createRng(seedFromString(key))).value;
}

function lengthOf(points: readonly Point3[]): number {
  let total = 0;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a === undefined || b === undefined) continue;
    total += Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
  }
  return total;
}

/**
 * Where somebody walking `points` at `pace` is, `t` seconds after setting
 * off, into `out`; false before they set off or once they have arrived.
 */
function walkAlong(points: readonly Point3[], pace: number, t: number, out: Pose): boolean {
  if (t < 0) return false;
  let left = t * pace;
  for (let i = 1; i < points.length; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    if (a === undefined || b === undefined) continue;
    const leg = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
    if (left <= leg) {
      const k = leg > 0 ? left / leg : 1;
      out.x = a.x + (b.x - a.x) * k;
      out.y = a.y + (b.y - a.y) * k;
      out.z = a.z + (b.z - a.z) * k;
      if (Math.hypot(b.x - a.x, b.z - a.z) > 1e-3) out.facing = Math.atan2(b.x - a.x, b.z - a.z);
      out.speed = pace;
      return true;
    }
    left -= leg;
  }
  return false;
}

/* ------------------------------------------------------------------ */
/* The hall                                                             */
/* ------------------------------------------------------------------ */

/** The forecourt pavement the hall walkers come and go along, and its two ends. */
const PAVEMENT_Z = 23;
const PAVEMENT_END = 46;
const DOORS = RIVERSIDE_CENTRAL.entrances.at;
const FIRST_GATE = -((Q.gates - 1) * Q.gateSpacing) / 2;
/** Just past the gate line on the platform side, and in front of the hall side. */
const PAST_GATES = Q.gateLineZ - 1.15;
const BEFORE_GATES = Q.gateLineZ + 2.4;

function gateX(index: number): number {
  return FIRST_GATE + (index % Q.gates) * Q.gateSpacing;
}

/** Into the hall from a door, clear of the bins and the benches: down the middle. */
function aisleFrom(doorX: number): Point3 {
  return { x: Math.sign(doorX) * 4.5, y: 0, z: -4.5 };
}

/** Down a hall stairwell and back under its own flight, out of sight. */
function downWell(wellX: number, lane: number): Point3[] {
  const x = wellX + lane;
  return [
    { x, y: 0, z: -20.5 },
    { x, y: FOOT, z: -20.6 - PLATFORM_STAIR.going * PLATFORM_STAIR.treads },
    { x, y: FOOT, z: -21.4 },
  ];
}

interface HallWalker {
  readonly id: string;
  readonly points: readonly Point3[];
  readonly pace: number;
  /** Seconds round the whole loop, the time below included. */
  readonly loop: number;
  /** Where in the loop they are at second nought. */
  readonly offset: number;
  /** Seconds out of sight, below, between going down and coming back. */
  readonly below: number;
  /** Seconds into the loop that the time below starts. */
  readonly belowAt: number;
  /** The ticket machine they stop at: seconds into the loop, and for how long. */
  readonly machine: { readonly at: number; readonly seconds: number } | null;
}

/** One hall walker's loop, laid out once. */
function hallWalker(index: number): HallWalker {
  const id = `central-hall-${String(index)}`;
  const r = (salt: string): number => unitOf(`${id}:${salt}`);
  const side = index % 2 === 0 ? -1 : 1;
  const inDoor = DOORS[index % DOORS.length] ?? 0;
  const outDoor = DOORS[(index + 1) % DOORS.length] ?? 0;
  const well = STAIRWELLS[Math.floor(index / 2) % STAIRWELLS.length]?.x ?? 0;
  const inGate = gateX(Math.floor(r('gate-in') * Q.gates));
  const outGate = gateX(Math.floor(r('gate-out') * Q.gates));
  const pace = B.pace.min + (B.pace.max - B.pace.min) * r('pace');
  const jitter = (r('lane') - 0.5) * 0.8;
  const machineAt = r('machine') < B.machineShare ? (r('which') < 0.5 ? -5 : -8) : null;

  const walkIn: Point3[] = [
    { x: side * PAVEMENT_END, y: 0, z: PAVEMENT_Z + jitter },
    { x: inDoor + jitter, y: 0, z: PAVEMENT_Z + jitter },
    { x: inDoor + jitter, y: 0, z: 1.5 },
  ];
  if (machineAt !== null) {
    walkIn.push({ x: -28.5, y: 0, z: -3.5 }, { x: -30.2, y: 0, z: machineAt });
  }
  walkIn.push(
    aisleFrom(machineAt === null ? inDoor : -1),
    { x: inGate, y: 0, z: BEFORE_GATES },
    { x: inGate, y: 0, z: PAST_GATES },
    { x: well - 0.6, y: 0, z: PAST_GATES },
    ...downWell(well, -0.6),
  );
  const walkOut: Point3[] = [
    ...downWell(well, 0.6).reverse(),
    { x: well + 0.6, y: 0, z: PAST_GATES },
    { x: outGate, y: 0, z: PAST_GATES },
    { x: outGate, y: 0, z: BEFORE_GATES },
    aisleFrom(outDoor),
    { x: outDoor - jitter, y: 0, z: 1.5 },
    { x: outDoor - jitter, y: 0, z: PAVEMENT_Z + 0.9 - jitter },
    { x: -side * PAVEMENT_END, y: 0, z: PAVEMENT_Z + 0.9 - jitter },
    /* On along the far side of the pavement, round to where they started. */
    { x: -side * PAVEMENT_END, y: 0, z: PAVEMENT_Z + 1.6 },
    { x: side * PAVEMENT_END, y: 0, z: PAVEMENT_Z + 1.6 },
    { x: side * PAVEMENT_END, y: 0, z: PAVEMENT_Z + jitter },
  ];
  const below = B.belowSeconds.min + (B.belowSeconds.max - B.belowSeconds.min) * r('below');
  const machine = machineAt === null ? null : { seconds: B.machineSeconds };
  /* The time at the machine sits after the walk to it. */
  const toMachine =
    machineAt === null
      ? 0
      : lengthOf(walkIn.slice(0, walkIn.findIndex((p) => p.z === machineAt) + 1)) / pace;
  const points = [...walkIn, ...walkOut];
  const inSeconds = lengthOf(walkIn) / pace + (machine?.seconds ?? 0);
  const loop = lengthOf(points) / pace + (machine?.seconds ?? 0) + below;
  return {
    id,
    points,
    pace,
    loop,
    offset: r('offset') * loop,
    below,
    belowAt: inSeconds,
    machine: machine === null ? null : { at: toMachine, seconds: machine.seconds },
  };
}

/** Where a hall walker is at `seconds` on the station clock; false while they are below. */
function hallPose(walker: HallWalker, seconds: number, out: Pose): boolean {
  let t = (((seconds + walker.offset) % walker.loop) + walker.loop) % walker.loop;
  const stop = walker.machine;
  if (stop !== null) {
    if (t >= stop.at && t < stop.at + stop.seconds) {
      walkAlong(walker.points, walker.pace, stop.at, out);
      out.facing = -Math.PI / 2;
      out.speed = 0;
      return true;
    }
    if (t >= stop.at + stop.seconds) t -= stop.seconds;
  }
  const belowFrom = walker.belowAt - (stop?.seconds ?? 0);
  if (t >= belowFrom && t < belowFrom + walker.below) return false;
  if (t >= belowFrom + walker.below) t -= walker.below;
  return walkAlong(walker.points, walker.pace, t, out);
}

/* ------------------------------------------------------------------ */
/* The platforms                                                        */
/* ------------------------------------------------------------------ */

interface Face {
  readonly key: string;
  readonly line: TailwayLine;
  readonly direction: TailwayDirection;
  readonly heading: 1 | -1;
  readonly side: 1 | -1;
  readonly trackZ: number;
  readonly islandZ: number;
  readonly island: number;
  /** Door centres along the train at its stop, metres from the cab's mark. */
  readonly doors: readonly number[];
}

function faces(): Face[] {
  return TRACKS.flatMap((track): Face[] => {
    const line = tailwayLine(track.line);
    if (line === undefined) return [];
    const island =
      Math.abs(track.z - (P.islands[0] ?? 0)) < Math.abs(track.z - (P.islands[1] ?? 0)) ? 0 : 1;
    const heading = track.heading;
    const centres = carCentres(0, heading, line.cars);
    const doors = centres
      .flatMap((cx) => CARRIAGE_DOOR_X.map((dx) => heading * STOP_X + cx + dx))
      .filter((x) => Math.abs(x) < P.length / 2 - 8)
      .sort((a, b) => a - b);
    return [
      {
        key: track.platform,
        line,
        direction: track.direction,
        heading,
        side: track.side,
        trackZ: track.z,
        islandZ: P.islands[island] ?? 0,
        island,
        doors,
      },
    ];
  });
}

const FACES = faces();

/**
 * The absolute sim minutes the doors close at this stop, from `from` to
 * `to`. At the end of a line the train only sets down, so the doors close
 * once everybody is off (`tailwayShowOf`), and nobody boards; at the start
 * of one it comes in empty, and nobody gets off.
 */
function closesBetween(face: Face, from: number, to: number): Close[] {
  const calls = tailwayCalls(face.line, face.direction);
  const index = calls.findIndex((call) => call.stopId === 'central');
  const call = calls[index];
  if (call === undefined) return [];
  const terminus = index === calls.length - 1;
  const show = PLATFORM_SHOW[face.line.mode];
  const after = terminus
    ? call.arrive + (show.doorsOpenSeconds + show.boardSeconds + show.doorsCloseSeconds) / RS
    : call.depart;
  const out: Close[] = [];
  for (let day = tailwayDayOf(from) - 1; day <= tailwayDayOf(to); day += 1) {
    for (const starts of tripStarts(face, day)) {
      const minute = starts + after;
      if (minute >= from && minute <= to) out.push({ minute, terminus, origin: index === 0 });
    }
  }
  return out;
}

interface Close {
  readonly minute: number;
  /** The end of the line: everybody gets off, nobody on. */
  readonly terminus: boolean;
  /** The start of it: it comes in empty. */
  readonly origin: boolean;
}

/** Each face's trips, by service day, worked out once: asked every frame. */
const STARTS = new Map<string, readonly number[]>();

function tripStarts(face: Face, day: number): readonly number[] {
  const key = `${face.key}:${String(day)}`;
  const known = STARTS.get(key);
  if (known !== undefined) return known;
  const starts = tailwayTripsOf(face.line, face.direction, day).map((trip) => trip.starts);
  if (STARTS.size > 64) STARTS.clear();
  STARTS.set(key, starts);
  return starts;
}

/** Where the train's front stands from its mark, `t` real seconds from its doors closing. */
function trainOffset(face: Face, t: number): number | null {
  const show = PLATFORM_SHOW[face.line.mode];
  const opening = -show.doorsCloseSeconds - show.boardSeconds - show.doorsOpenSeconds;
  const approach = opening - show.approachSeconds;
  if (t < approach || t >= show.departSeconds) return null;
  if (t < opening) {
    const left = 1 - (t - approach) / show.approachSeconds;
    return -show.approachMetres * left * left;
  }
  if (t < 0) return 0;
  const gone = t / show.departSeconds;
  return show.departMetres * gone * gone;
}

/** The z of things on this face: the door, where people wait, where they walk, inside the car. */
function zs(face: Face): { door: number; wait: number; lane: number; inside: number } {
  const inward = face.side;
  const edge = face.islandZ - inward * (P.width / 2);
  return {
    door: face.trackZ + face.side * (T.carWidth / 2),
    wait: edge + inward * (P.safetyLine + B.waitBackM),
    lane: face.islandZ - inward * 2.15,
    inside: face.trackZ + face.side * (T.carWidth / 2 - B.insideM),
  };
}

/** Up out of the island stair, or down it, on this face's lane of it. */
function stairWay(face: Face, up: boolean): Point3[] {
  const sx = PLATFORM_STAIR.x[face.island] ?? 0;
  const top = sx + PLATFORM_STAIR.halfX;
  const lane = face.islandZ - face.side * (up ? 0.9 : 0.3);
  const way: Point3[] = [
    { x: sx + 1.6, y: FOOT, z: lane },
    { x: sx - PLATFORM_STAIR.halfX + 0.5, y: FOOT, z: lane },
    { x: top - PLATFORM_STAIR.going * PLATFORM_STAIR.treads, y: FOOT, z: lane },
    { x: top + 0.2, y: 0, z: lane },
    { x: top + 1.4, y: 0, z: zs(face).lane },
  ];
  return up ? way : way.reverse();
}

interface Rider {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
}

/** Everybody on and off one train at one face, `t` real seconds from its doors closing. */
function riders(face: Face, at: Close, t: number, busy: number, into: Rider[]): void {
  const close = at.minute;
  const show = PLATFORM_SHOW[face.line.mode];
  const z = zs(face);
  const offset = trainOffset(face, t);
  const boardFrom = -show.doorsCloseSeconds - show.boardSeconds;
  /* Every other door, by train, so one train's people never wait where the last's board. */
  const parity = Math.round(close / face.line.headwayMinutes) % 2;
  const doors = face.doors.filter((_, i) => i % 2 === parity);
  const pose: Pose = { x: 0, y: 0, z: 0, facing: 0, speed: 0 };
  const shift = (x: number): number => x + face.heading * (offset ?? 0);
  const facingIn = face.side > 0 ? 0 : Math.PI;
  const base = `central-${face.key}-${String(Math.round(close))}`;

  const boarders = at.terminus ? 0 : Math.round(B.boarders * busy);
  for (let j = 0; j < boarders; j += 1) {
    const id = `${base}-on-${String(j)}`;
    const door = doors[(j * 3 + parity) % Math.max(1, doors.length)];
    if (door === undefined) continue;
    const pace = B.pace.min + (B.pace.max - B.pace.min) * unitOf(`${id}:pace`);
    const spot = { x: door + (j % 2 === 0 ? -B.waitAsideM : B.waitAsideM), y: 0, z: z.wait };
    const up = [...stairWay(face, true), { x: spot.x, y: 0, z: z.lane }, spot];
    const walk = lengthOf(up) / pace;
    const step = boardFrom + 2.6 + (j % 3) * 0.7;
    /* They come up somewhere in the last minute and a half before boarding, in time to stand. */
    const arrive = step - walk - 3 - unitOf(`${id}:arrive`) * 60;
    if (t < arrive) continue;
    if (t < arrive + walk) {
      if (walkAlong(up, pace, t - arrive, pose)) {
        into.push({ id, x: pose.x, y: pose.y, z: pose.z, facing: pose.facing, speed: pose.speed });
      }
      continue;
    }
    if (t < step) {
      into.push({ id, x: spot.x, y: 0, z: spot.z, facing: facingIn, speed: 0 });
      continue;
    }
    const aboard = { x: door + (j % 2 === 0 ? -0.35 : 0.35), y: FLOOR, z: z.inside };
    const on = [spot, { x: door, y: FLOOR, z: z.door }, aboard];
    if (walkAlong(on, pace, t - step, pose)) {
      into.push({ id, x: pose.x, y: pose.y, z: pose.z, facing: pose.facing, speed: pose.speed });
      continue;
    }
    if (offset === null) continue;
    into.push({
      id,
      x: shift(aboard.x),
      y: FLOOR,
      z: aboard.z,
      facing: facingIn + Math.PI,
      speed: 0,
    });
  }

  const alighters = at.origin ? 0 : Math.round(B.alighters * busy * (at.terminus ? 1.5 : 1));
  for (let k = 0; k < alighters; k += 1) {
    const id = `${base}-off-${String(k)}`;
    const door = doors[(k * 5 + 1) % Math.max(1, doors.length)];
    if (door === undefined) continue;
    const pace = B.pace.min + (B.pace.max - B.pace.min) * unitOf(`${id}:pace`);
    const inside = { x: door + (k % 2 === 0 ? 0.3 : -0.3), y: FLOOR, z: z.inside };
    const step = boardFrom + Math.floor(k / Math.max(1, doors.length)) * B.alightGapSeconds;
    if (t < step) {
      if (offset === null) continue;
      into.push({
        id,
        x: shift(inside.x),
        y: FLOOR,
        z: inside.z,
        facing: facingIn + Math.PI,
        speed: 0,
      });
      continue;
    }
    const off = [
      inside,
      { x: door, y: FLOOR, z: z.door },
      { x: door, y: 0, z: z.wait },
      { x: door, y: 0, z: z.lane },
      ...stairWay(face, false),
    ];
    if (walkAlong(off, pace, t - step, pose)) {
      into.push({ id, x: pose.x, y: pose.y, z: pose.z, facing: pose.facing, speed: pose.speed });
    }
  }
}

/** How far either side of now a train's people can be on show, in sim minutes. */
const LOOK_BACK = 120 / RS;
const LOOK_AHEAD = 180 / RS;

/** Everybody on the platforms at an absolute sim minute. */
function platformRiders(minute: number, hour: number, into: Rider[]): void {
  const busy = stationBusyAt(hour);
  for (const face of FACES) {
    for (const close of closesBetween(face, minute - LOOK_BACK, minute + LOOK_AHEAD)) {
      riders(face, close, (minute - close.minute) * RS, busy, into);
    }
  }
}

/* ------------------------------------------------------------------ */
/* Everybody, as the crowd renderer draws them                          */
/* ------------------------------------------------------------------ */

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

const LOOKS = 96;
const GROUND = {
  ways: [],
  stations: [{ id: 'home', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};

/**
 * The moving station, kept between frames: one record per person, reused,
 * so a frame allocates only for somebody new.
 */
export interface StationBustle {
  /** Everybody on show now, the calm few first. Rewritten by `step`. */
  readonly people: CrowdPerson[];
  step(minute: number, hour: number): void;
}

export function createStationBustle(still: readonly CrowdPerson[]): StationBustle {
  const looks: readonly CitizenLook[] = makeCitizens('riverside-commuters', GROUND, LOOKS).map(
    (citizen) => citizen.look,
  );
  const walkers = Array.from({ length: B.hallWalkers }, (_, i) => hallWalker(i));
  const known = new Map<string, Live>();
  const people: CrowdPerson[] = [...still];
  const riding: Rider[] = [];
  const pose: Pose = { x: 0, y: 0, z: 0, facing: 0, speed: 0 };
  let nextIndex = still.length;

  const place = (id: string, at: Rider): void => {
    let person = known.get(id);
    if (person === undefined) {
      const look = looks[Math.floor(unitOf(`${id}:look`) * looks.length)] ?? looks[0];
      if (look === undefined) return;
      person = {
        id,
        index: nextIndex,
        tier: 'middle',
        x: at.x,
        z: at.z,
        facing: at.facing,
        speed: at.speed,
        activity: 'walking',
        look,
        workwear: null,
        seatY: null,
        reason: null,
        floorY: at.y,
      };
      nextIndex += 1;
      known.set(id, person);
    }
    person.x = at.x;
    person.z = at.z;
    person.floorY = at.y;
    person.facing = at.facing;
    person.speed = at.speed;
    person.activity = at.speed > 0 ? 'walking' : 'standing';
    people.push(person);
  };

  return {
    people,
    step(minute, hour) {
      people.length = still.length;
      const seconds = minute * RS;
      const out = Math.max(3, Math.round(walkers.length * stationBusyAt(hour)));
      for (let i = 0; i < out; i += 1) {
        const walker = walkers[i];
        if (walker === undefined || !hallPose(walker, seconds, pose)) continue;
        place(walker.id, { id: walker.id, ...pose });
      }
      riding.length = 0;
      platformRiders(minute, hour, riding);
      for (const rider of riding) place(rider.id, rider);
      /* Forget whoever has gone, so the records do not grow all day. */
      if (known.size > people.length * 2 + 64) {
        const here = new Set(people.map((p) => p.id));
        for (const id of known.keys()) if (!here.has(id)) known.delete(id);
      }
    },
  };
}
