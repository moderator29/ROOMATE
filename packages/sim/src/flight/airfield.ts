/**
 * Every aircraft on Riverside International's airfield, at a sim minute.
 *
 * Each aircraft makes one visit: it lands, taxis to a stand, parks, is
 * pushed back, taxis out and takes off. The timetable's departures leave
 * from gates 1 and 2 at the minute the board says (off blocks), the
 * timetable's arrivals touch down at the minute the board says, and the
 * day's other traffic takes runway slots in turn, so two aircraft never roll
 * down the runway together. Pure: a function of the content, the seed and
 * the absolute sim minute, so every player sees the same aircraft in the
 * same place. Numbers are `packages/content/src/flight/airfield.ts`.
 */

import {
  AIRFIELD,
  AIRFIELD_SHOW,
  AIRFIELD_TURNS,
  AIRFRAMES,
  FLIGHTS,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  STANDS,
  routeById,
  type AirframeId,
  type LiveryId,
  type StandDef,
} from '@roomate/content';
import { createRng, nextInt, seedFromString } from '../core/rng.js';
import {
  along,
  makePath,
  pointAlong,
  profileSeconds,
  roundCorners,
  taxiProfile,
  type Path,
  type Point,
  type SpeedPiece,
} from './path.js';
import { flightsFrom, type FlightDeparture } from './schedule.js';

const SPM = RAIL_REAL_SECONDS_PER_SIM_MINUTE;
const MINUTES_PER_DAY = 1440;
const DEG = Math.PI / 180;
const S = AIRFIELD_SHOW;
const T = AIRFIELD_TURNS;
const R = AIRFIELD.runway;

export type AircraftPhase =
  | 'approach'
  | 'rollout'
  | 'taxi-in'
  | 'parked'
  | 'pushback'
  | 'push-hold'
  | 'taxi-out'
  | 'line-up'
  | 'takeoff'
  | 'climb';

/** Why an aircraft is on the field. */
export type VisitKind = 'departure' | 'arrival' | 'other' | 'stay';

/** One aircraft's whole visit, in absolute real seconds since day one began. */
export interface AircraftVisit {
  readonly id: string;
  readonly kind: VisitKind;
  readonly stand: StandDef;
  readonly airframe: AirframeId;
  readonly livery: LiveryId;
  /** The timetable flight it flies, by its board label, if it is one. */
  readonly label: string | null;
  readonly touchdown: number;
  readonly parkFrom: number;
  readonly pushAt: number;
  readonly rollAt: number;
}

export interface AircraftPose {
  readonly id: string;
  readonly kind: VisitKind;
  readonly standId: string;
  readonly airframe: AirframeId;
  readonly livery: LiveryId;
  readonly label: string | null;
  readonly phase: AircraftPhase;
  /** The middle of the fuselage over the ground. */
  readonly x: number;
  readonly z: number;
  /** Height of the wheels above the ground. */
  readonly y: number;
  /** Which way the nose points, radians: 0 faces +z (south), π/2 faces +x. */
  readonly heading: number;
  /** Nose up, radians. */
  readonly pitch: number;
  readonly gearDown: boolean;
  /** Metres a second along the ground. */
  readonly speed: number;
  /** Seconds into this phase, and how long the phase is. */
  readonly phaseSeconds: number;
  readonly phaseLength: number;
}

/* ------------------------------------------------------------------ paths */

const pathCache = new Map<string, Path>();

function cachedPath(key: string, build: () => Point[]): Path {
  const found = pathCache.get(key);
  if (found !== undefined) return found;
  const made = makePath(roundCorners(build(), AIRFIELD.cornerRadius));
  pathCache.set(key, made);
  return made;
}

/** Where the middle of an aircraft stands when it is parked on a stand. */
export function parkedCentre(stand: StandDef, airframe: AirframeId): Point {
  return { x: stand.x, z: stand.noseZ - AIRFRAMES[airframe].length / 2 };
}

function taxiInPath(stand: StandDef, airframe: AirframeId): Path {
  return cachedPath(`in:${stand.id}:${airframe}`, () => {
    const at = parkedCentre(stand, airframe);
    return [
      { x: R.exitX, z: R.z },
      { x: R.exitX + 90, z: R.z + 60 },
      { x: R.exitX + 140, z: AIRFIELD.innerZ },
      { x: at.x, z: AIRFIELD.innerZ },
      at,
    ];
  });
}

function pushbackPath(stand: StandDef, airframe: AirframeId): Path {
  return makePathOnce(`push:${stand.id}:${airframe}`, () => {
    const at = parkedCentre(stand, airframe);
    return roundCorners(
      [at, { x: at.x, z: AIRFIELD.laneZ }, { x: at.x + S.pushbackRadius, z: AIRFIELD.laneZ }],
      S.pushbackRadius,
    );
  });
}

function makePathOnce(key: string, build: () => Point[]): Path {
  const found = pathCache.get(key);
  if (found !== undefined) return found;
  const made = makePath(build());
  pathCache.set(key, made);
  return made;
}

function taxiOutPath(stand: StandDef, airframe: AirframeId): Path {
  return cachedPath(`out:${stand.id}:${airframe}`, () => {
    const at = parkedCentre(stand, airframe);
    const start = at.x + S.pushbackRadius;
    return [
      { x: start, z: AIRFIELD.laneZ },
      { x: AIRFIELD.laneExitX, z: AIRFIELD.laneZ },
      { x: AIRFIELD.laneExitX, z: AIRFIELD.outerZ },
      { x: R.lineUpX - 40, z: AIRFIELD.outerZ },
      { x: R.lineUpX - 40, z: R.z },
      { x: R.lineUpX, z: R.z },
    ];
  });
}

/* --------------------------------------------------------------- timings */

const ROLL_METRES = (S.rotateSpeed * S.rotateSpeed) / (2 * S.takeoffAcceleration);
const ROLL_SECONDS = S.rotateSpeed / S.takeoffAcceleration;
const ROLLOUT: readonly SpeedPiece[] = [
  { metres: R.exitX - R.touchdownX, from: S.approachSpeed, to: S.exitSpeed },
];
const ROLLOUT_SECONDS = profileSeconds(ROLLOUT);

function taxiIn(stand: StandDef, airframe: AirframeId): readonly SpeedPiece[] {
  const path = taxiInPath(stand, airframe);
  return [
    { metres: Math.min(60, path.length / 3), from: S.exitSpeed, to: S.taxiSpeed },
    ...taxiProfile(
      Math.max(1, path.length - Math.min(60, path.length / 3)),
      S.taxiSpeed,
      S.taxiEaseMetres,
    ).slice(1),
  ];
}

function pushback(stand: StandDef, airframe: AirframeId): readonly SpeedPiece[] {
  return taxiProfile(pushbackPath(stand, airframe).length, S.pushbackSpeed, 4);
}

function taxiOut(stand: StandDef, airframe: AirframeId): readonly SpeedPiece[] {
  return taxiProfile(taxiOutPath(stand, airframe).length, S.taxiSpeed, S.taxiEaseMetres);
}

/** Seconds from landing to stopping on the stand. */
export function inboundSeconds(stand: StandDef, airframe: AirframeId): number {
  return ROLLOUT_SECONDS + profileSeconds(taxiIn(stand, airframe));
}

/** Seconds from the push to the start of the take-off roll. */
export function outboundSeconds(stand: StandDef, airframe: AirframeId): number {
  return (
    profileSeconds(pushback(stand, airframe)) +
    S.pushbackHoldSeconds +
    profileSeconds(taxiOut(stand, airframe)) +
    S.lineUpHoldSeconds
  );
}

function pushSeconds(stand: StandDef, airframe: AirframeId): number {
  return profileSeconds(pushback(stand, airframe)) + S.pushbackHoldSeconds;
}

/* ---------------------------------------------------------------- visits */

const GATE_STANDS = STANDS.filter((s) => s.use === 'gate');
const ARRIVAL_STANDS = STANDS.filter((s) => s.use === 'arrivals');
const OTHER_STANDS = STANDS.filter((s) => s.use === 'ambient');
const STAY_STANDS = STANDS.filter((s) => s.use === 'stay');

/** The aircraft parked all day on the cargo and maintenance stands. */
const STAYS: readonly AircraftVisit[] = STAY_STANDS.map((stand, i) => ({
  id: `stay-${stand.id}`,
  kind: 'stay',
  stand,
  airframe: stand.airframe,
  livery: stand.airframe === 'freighter' ? 'freight' : (T.ambientLiveries[i] ?? 'lumen'),
  label: null,
  touchdown: -Infinity,
  parkFrom: -Infinity,
  pushAt: Infinity,
  rollAt: Infinity,
}));

function liveryFor(stand: StandDef, seed: number, index: number): LiveryId {
  if (stand.airframe === 'freighter') return 'freight';
  const roll = nextInt(
    createRng(seed ^ seedFromString(`livery-${index}`)),
    T.ambientLiveries.length,
  );
  return T.ambientLiveries[roll.value] ?? 'bandit';
}

/** The first take-off slot at or after a moment that nobody has taken. */
function freeSlot(ready: number, taken: Set<number>): number {
  let n = Math.ceil(ready / T.slotSeconds);
  while (taken.has(n)) n += 1;
  taken.add(n);
  return n;
}

interface Timetabled {
  readonly visits: readonly AircraftVisit[];
  /** Take-off slots the timetable's aircraft hold. */
  readonly slots: ReadonlySet<number>;
  /** Their touchdowns, in seconds. */
  readonly touchdowns: readonly number[];
}

/** A visit before its take-off slot is known: everything but `rollAt`. */
type Draft = Omit<AircraftVisit, 'rollAt'> & { readonly ready: number };

/**
 * The timetable's flights, as visits, for the days around one. Each waits
 * at the runway's end, if it must, for the first free take-off slot.
 */
function timetableVisits(day: number, seed: number): Timetabled {
  const drafts: Draft[] = [];
  const days = [day - 1, day, day + 1].filter((d) => d >= 1);

  /* Departures, gate by gate: each aircraft comes in once the one before has gone. */
  const departures: FlightDeparture[] = days.flatMap((d) => flightsFrom('riverside-intl', d, seed));
  for (const stand of GATE_STANDS) {
    const atGate = departures
      .filter((f) => f.gate === stand.gate)
      .sort((a, b) => a.departsAt - b.departsAt);
    let free = -Infinity;
    for (const flight of atGate) {
      const airframe = routeById(flight.routeId)?.aircraft ?? stand.airframe;
      const pushAt = flight.departsAt * SPM;
      const parkFrom = Math.max(free + T.gateTurnGap * SPM, pushAt - T.gateParkMax * SPM);
      drafts.push({
        id: flight.flightId,
        kind: 'departure',
        stand,
        airframe,
        livery: flight.carrier,
        label: flight.label,
        touchdown: parkFrom - inboundSeconds(stand, airframe),
        parkFrom,
        pushAt,
        ready: pushAt + outboundSeconds(stand, airframe),
      });
      free = pushAt + pushSeconds(stand, airframe);
    }
  }

  /* Arrivals: down at the minute the board says, to the arrivals stands in turn. */
  const arrivals = days
    .flatMap((d) => [
      ...flightsFrom('saltmere-coast', d, seed),
      ...flightsFrom('whitepine', d, seed),
    ])
    .filter((f) => f.to === 'riverside-intl')
    .sort((a, b) => a.arrivesAt - b.arrivesAt || a.flightId.localeCompare(b.flightId));
  arrivals.forEach((flight, i) => {
    const stand = ARRIVAL_STANDS[i % ARRIVAL_STANDS.length];
    if (stand === undefined) return;
    const airframe = routeById(flight.routeId)?.aircraft ?? stand.airframe;
    const touchdown = flight.arrivesAt * SPM;
    const parkFrom = touchdown + inboundSeconds(stand, airframe);
    const pushAt = parkFrom + T.arrivalPark * SPM;
    drafts.push({
      id: `${flight.flightId}-in`,
      kind: 'arrival',
      stand,
      airframe,
      livery: flight.carrier,
      label: flight.label,
      touchdown,
      parkFrom,
      pushAt,
      ready: pushAt + outboundSeconds(stand, airframe),
    });
  });

  const taken = new Set<number>();
  const visits = [...drafts]
    .sort((a, b) => a.ready - b.ready || a.id.localeCompare(b.id))
    .map(({ ready, ...visit }): AircraftVisit => ({
      ...visit,
      rollAt: freeSlot(ready, taken) * T.slotSeconds,
    }));
  return { visits, slots: taken, touchdowns: visits.map((v) => v.touchdown) };
}

/**
 * The day's other traffic around a moment: one visit for each take-off slot
 * the timetable has not taken, landing a fixed number of slots before it,
 * unless that landing would crowd one of the timetable's.
 */
function otherVisits(seconds: number, seed: number, timetable: Timetabled): AircraftVisit[] {
  const slot = T.slotSeconds;
  const lead = T.landingLeadSlots;
  const first = Math.floor((seconds - ROLL_SECONDS - S.climbSeconds) / slot) - 1;
  const last = Math.ceil((seconds + lead * slot + S.approachSeconds) / slot) + 1;
  const out: AircraftVisit[] = [];
  for (let n = Math.max(0, first); n <= last; n += 1) {
    if (timetable.slots.has(n)) continue;
    const stand = OTHER_STANDS[n % OTHER_STANDS.length];
    if (stand === undefined) continue;
    const rollAt = n * slot;
    const touchdown = (n - lead) * slot + slot / 2;
    if (timetable.touchdowns.some((t) => Math.abs(t - touchdown) < T.clearSeconds)) continue;
    const airframe = stand.airframe;
    out.push({
      id: `other-${n}`,
      kind: 'other',
      stand,
      airframe,
      livery: liveryFor(stand, seed, n),
      label: null,
      touchdown,
      parkFrom: touchdown + inboundSeconds(stand, airframe),
      pushAt: rollAt - outboundSeconds(stand, airframe),
      rollAt,
    });
  }
  return out;
}

/** Every visit whose aircraft is somewhere on or over the field at a sim minute. */
export function airfieldVisits(
  minute: number,
  seed: number = FLIGHTS.scheduleSeed,
): AircraftVisit[] {
  const seconds = minute * SPM;
  const day = Math.floor(minute / MINUTES_PER_DAY) + 1;
  const timetable = timetableVisits(day, seed);
  return [...STAYS, ...timetable.visits, ...otherVisits(seconds, seed, timetable)].filter(
    (v) =>
      seconds >= v.touchdown - S.approachSeconds &&
      seconds <= v.rollAt + ROLL_SECONDS + S.climbSeconds,
  );
}

/* ------------------------------------------------------------------ poses */

function onPath(
  visit: AircraftVisit,
  phase: AircraftPhase,
  path: Path,
  pieces: readonly SpeedPiece[],
  t: number,
  reverse: boolean,
): AircraftPose {
  const length = profileSeconds(pieces);
  const moved = along(pieces, t);
  const point = pointAlong(path, moved.metres);
  return pose(
    visit,
    phase,
    point.x,
    point.z,
    0,
    reverse ? point.heading + Math.PI : point.heading,
    0,
    true,
    moved.speed,
    t,
    length,
  );
}

function pose(
  visit: AircraftVisit,
  phase: AircraftPhase,
  x: number,
  z: number,
  y: number,
  heading: number,
  pitch: number,
  gearDown: boolean,
  speed: number,
  phaseSeconds: number,
  phaseLength: number,
): AircraftPose {
  return {
    id: visit.id,
    kind: visit.kind,
    standId: visit.stand.id,
    airframe: visit.airframe,
    livery: visit.livery,
    label: visit.label,
    phase,
    x,
    z,
    y,
    heading: Math.atan2(Math.sin(heading), Math.cos(heading)),
    pitch,
    gearDown,
    speed,
    phaseSeconds,
    phaseLength,
  };
}

/** Where one visit's aircraft is, a number of absolute seconds in. Null before or after. */
export function visitPose(visit: AircraftVisit, seconds: number): AircraftPose | null {
  const { stand, airframe } = visit;
  const east = Math.PI / 2;
  if (visit.kind === 'stay') {
    const at = parkedCentre(stand, airframe);
    return pose(visit, 'parked', at.x, at.z, 0, 0, 0, true, 0, seconds, Infinity);
  }
  let t = seconds - (visit.touchdown - S.approachSeconds);
  if (t < 0) return null;

  if (t < S.approachSeconds) {
    const out = (S.approachSeconds - t) * S.approachSpeed;
    const glide = out * Math.tan(S.glideDegrees * DEG);
    const flare = Math.min(1, out / 400);
    return pose(
      visit,
      'approach',
      R.touchdownX - out,
      R.z,
      glide,
      east,
      (1 + 3 * (1 - flare)) * DEG,
      S.approachSeconds - t < S.gearDownBeforeTouchdownSeconds,
      S.approachSpeed,
      t,
      S.approachSeconds,
    );
  }
  t -= S.approachSeconds;

  if (t < ROLLOUT_SECONDS) {
    const moved = along(ROLLOUT, t);
    const nose = Math.max(0, 3 - t * 1.5) * DEG;
    return pose(
      visit,
      'rollout',
      R.touchdownX + moved.metres,
      R.z,
      0,
      east,
      nose,
      true,
      moved.speed,
      t,
      ROLLOUT_SECONDS,
    );
  }
  t -= ROLLOUT_SECONDS;

  const inPieces = taxiIn(stand, airframe);
  const inSeconds = profileSeconds(inPieces);
  if (t < inSeconds)
    return onPath(visit, 'taxi-in', taxiInPath(stand, airframe), inPieces, t, false);

  const parkedFor = visit.pushAt - visit.parkFrom;
  const sinceParked = seconds - visit.parkFrom;
  if (seconds < visit.pushAt) {
    const at = parkedCentre(stand, airframe);
    return pose(
      visit,
      'parked',
      at.x,
      at.z,
      0,
      0,
      0,
      true,
      0,
      Math.max(0, sinceParked),
      Math.max(0, parkedFor),
    );
  }
  t = seconds - visit.pushAt;

  const pushPieces = pushback(stand, airframe);
  const pushTime = profileSeconds(pushPieces);
  if (t < pushTime)
    return onPath(visit, 'pushback', pushbackPath(stand, airframe), pushPieces, t, true);
  t -= pushTime;

  if (t < S.pushbackHoldSeconds) {
    const end = pointAlong(pushbackPath(stand, airframe), Infinity);
    return pose(
      visit,
      'push-hold',
      end.x,
      end.z,
      0,
      end.heading + Math.PI,
      0,
      true,
      0,
      t,
      S.pushbackHoldSeconds,
    );
  }
  t -= S.pushbackHoldSeconds;

  const outPieces = taxiOut(stand, airframe);
  const outSeconds = profileSeconds(outPieces);
  if (t < outSeconds)
    return onPath(visit, 'taxi-out', taxiOutPath(stand, airframe), outPieces, t, false);

  const lineUpFor = visit.rollAt - (visit.pushAt + pushTime + S.pushbackHoldSeconds + outSeconds);
  t = seconds - visit.rollAt;
  if (t < 0) {
    return pose(visit, 'line-up', R.lineUpX, R.z, 0, east, 0, true, 0, t + lineUpFor, lineUpFor);
  }

  if (t < ROLL_SECONDS) {
    const metres = 0.5 * S.takeoffAcceleration * t * t;
    const rotate = Math.max(0, (t - (ROLL_SECONDS - 3)) / 3);
    return pose(
      visit,
      'takeoff',
      R.lineUpX + metres,
      R.z,
      0,
      east,
      rotate * 8 * DEG,
      true,
      S.takeoffAcceleration * t,
      t,
      ROLL_SECONDS,
    );
  }
  t -= ROLL_SECONDS;

  if (t <= S.climbSeconds) {
    const speed = S.rotateSpeed + t * 0.25;
    const metres = S.rotateSpeed * t + 0.125 * t * t;
    const climb = Math.tan(S.climbDegrees * DEG) * Math.max(0, metres - 30);
    return pose(
      visit,
      'climb',
      R.lineUpX + ROLL_METRES + metres,
      R.z,
      climb,
      east,
      8 * DEG,
      t < S.gearSeconds,
      speed,
      t,
      S.climbSeconds,
    );
  }
  return null;
}

/** Every aircraft on or over the field at a sim minute (fractional), in a stable order. */
export function airfieldAt(minute: number, seed: number = FLIGHTS.scheduleSeed): AircraftPose[] {
  const seconds = minute * SPM;
  const out: AircraftPose[] = [];
  for (const visit of airfieldVisits(minute, seed)) {
    const found = visitPose(visit, seconds);
    if (found !== null) out.push(found);
  }
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

/** The front passenger door of an aircraft, on its left side: where a bridge or stairs meet it. */
export function doorOf(aircraft: Pick<AircraftPose, 'x' | 'z' | 'y' | 'heading' | 'airframe'>): {
  readonly x: number;
  readonly y: number;
  readonly z: number;
} {
  const frame = AIRFRAMES[aircraft.airframe];
  const forward = frame.length / 2 - frame.doorAt;
  const fx = Math.sin(aircraft.heading);
  const fz = Math.cos(aircraft.heading);
  /* Left of a nose facing +z is +x. */
  const lx = fz;
  const lz = -fx;
  return {
    x: aircraft.x + fx * forward + lx * frame.radius,
    y: aircraft.y + frame.bodyY,
    z: aircraft.z + fz * forward + lz * frame.radius,
  };
}
