/**
 * Everything that moves on the landside, as a pure function of time: taxis,
 * buses and cars on the airport road (the kerb lanes stop at the doors to
 * drop people off), the monorail shuttling along its viaduct and stopping
 * at the terminal, and the rail link's train running in, standing at the
 * platform and running on. Parked cars fill the car parks.
 *
 * Time is the airfield's real seconds (the sim minute times the real
 * seconds per sim minute), so the road is the same on every screen at the
 * same sim time.
 */

import { LANDSIDE } from '../buildings/landsidePlan.ts';

export type TrafficKind = 'car' | 'taxi' | 'bus' | 'monorail' | 'train';

export interface TrafficPlacement {
  readonly kind: TrafficKind;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly yaw: number;
  /** Which body colour, an index into the kind's paints. */
  readonly paint: number;
}

const L = LANDSIDE;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

function hash(n: number): number {
  let h = Math.imul(n ^ 0x2c1b3c6d, 0x297a2d39) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 0x85ebca6b) >>> 0;
  return (h ^ (h >>> 13)) >>> 0;
}

function smooth(t: number): number {
  const k = Math.min(1, Math.max(0, t));
  return k * k * (3 - 2 * k);
}

/** One lane: its centre line, the way it runs, its traffic and where it stops at the kerb. */
interface Lane {
  readonly z: number;
  readonly dir: 1 | -1;
  readonly vehicles: number;
  readonly speed: number;
  /** The kerb lane stops each vehicle at one of these drop-off points. */
  readonly stops?: readonly number[];
  readonly kinds: readonly TrafficKind[];
}

const [K0] = L.kerbRoad;
const [T0] = L.throughRoad;

export const LANES: readonly Lane[] = [
  {
    z: K0 + 2,
    dir: -1,
    vehicles: 9,
    speed: 9,
    stops: [-50, -20, 64, 96, 112],
    kinds: ['taxi', 'car', 'taxi', 'bus'],
  },
  { z: K0 + 6, dir: -1, vehicles: 12, speed: 13, kinds: ['car', 'taxi', 'car', 'bus', 'car'] },
  { z: K0 + 10, dir: -1, vehicles: 12, speed: 15, kinds: ['car', 'car', 'taxi'] },
  { z: T0 + 2, dir: 1, vehicles: 12, speed: 15, kinds: ['car', 'car', 'taxi', 'bus'] },
  { z: T0 + 6, dir: 1, vehicles: 12, speed: 13, kinds: ['car', 'taxi', 'car'] },
  { z: T0 + 10, dir: 1, vehicles: 8, speed: 11, kinds: ['bus', 'car', 'taxi', 'car'] },
];

/** Seconds a vehicle stands at the kerb. */
const DWELL = 22;
const BRAKE = 6;

/** Distance along a lane at a time, for a vehicle that stops once at the kerb. */
function alongWithStop(t: number, speed: number, stopAt: number, length: number): number {
  const reach = stopAt / speed;
  const cycle = length / speed + DWELL + BRAKE;
  const k = ((t % cycle) + cycle) % cycle;
  if (k < reach - BRAKE / 2) return k * speed;
  if (k < reach + BRAKE / 2) {
    /* Braking into the stop: half speed on average over the braking time. */
    const u = (k - (reach - BRAKE / 2)) / BRAKE;
    return stopAt - (speed * BRAKE) / 2 + speed * BRAKE * (u - (u * u) / 2);
  }
  if (k < reach + BRAKE / 2 + DWELL) return stopAt;
  const u = Math.min(1, (k - reach - BRAKE / 2 - DWELL) / BRAKE);
  const pulled = speed * BRAKE * ((u * u) / 2);
  if (u < 1) return stopAt + pulled;
  return stopAt + (speed * BRAKE) / 2 + (k - reach - BRAKE * 1.5 - DWELL) * speed;
}

function roadTraffic(t: number, out: TrafficPlacement[]): void {
  const [x0, x1] = L.roadX;
  const length = x1 - x0;
  LANES.forEach((lane, li) => {
    for (let i = 0; i < lane.vehicles; i += 1) {
      const id = li * 100 + i;
      const kind = lane.kinds[i % lane.kinds.length] ?? 'car';
      const offset = (i / lane.vehicles) * length + (hash(id) % 23);
      let along: number;
      if (lane.stops !== undefined) {
        const stop = lane.stops[i % lane.stops.length] ?? 0;
        /* Measured from the lane's start: east end for westbound lanes. */
        const stopAt = lane.dir < 0 ? x1 - stop : stop - x0;
        along =
          ((alongWithStop(t + offset / lane.speed, lane.speed, stopAt, length) % length) + length) %
          length;
      } else {
        along = (((t * lane.speed + offset) % length) + length) % length;
      }
      const x = lane.dir > 0 ? x0 + along : x1 - along;
      out.push({
        kind,
        x,
        y: 0.08,
        z: lane.z,
        yaw: lane.dir > 0 ? EAST : WEST,
        paint: hash(id + 7) % 8,
      });
    }
  });
}

/** The monorail: end to end along the viaduct, stopping at the terminal station each way. */
export const MONORAIL = { cars: 3, carLength: 12.5, speed: 16, dwell: 26, endDwell: 12 } as const;

function monorailAt(t: number): number {
  const [x0, x1] = L.monorailX;
  const halfLength = (MONORAIL.cars * MONORAIL.carLength) / 2;
  const a = x0 + halfLength + 10;
  const b = x1 - halfLength - 10;
  const station = (L.station.from + L.station.to) / 2;
  const legs = [
    [a, station],
    [station, b],
    [b, station],
    [station, a],
  ] as const;
  const legSeconds = legs.map(([p, q]) => Math.abs(q - p) / MONORAIL.speed + 8);
  const dwells = [MONORAIL.dwell, MONORAIL.endDwell, MONORAIL.dwell, MONORAIL.endDwell];
  const cycle = legSeconds.reduce((sum, s, i) => sum + s + (dwells[i] ?? 0), 0);
  let k = ((t % cycle) + cycle) % cycle;
  for (let i = 0; i < legs.length; i += 1) {
    const [p, q] = legs[i] ?? [a, a];
    const seconds = legSeconds[i] ?? 1;
    if (k < seconds) return p + (q - p) * smooth(k / seconds);
    k -= seconds;
    const dwell = dwells[i] ?? 0;
    if (k < dwell) return q;
    k -= dwell;
  }
  return a;
}

/** The rail link: in from the east, a stand at the platform, on to the west. */
export const TRAIN = { cars: 6, carLength: 21, speed: 28, dwell: 40, gap: 60 } as const;

function trainAt(t: number): number {
  const [x0, x1] = L.railX;
  const stand = (L.platform.from + L.platform.to) / 2;
  const run = (x1 - stand) / TRAIN.speed;
  const out = (stand - x0) / TRAIN.speed;
  /* Braking in and pulling away take twice as long as running through. */
  const cycle = run + 10 + TRAIN.dwell + out + 10 + TRAIN.gap;
  const k = ((t % cycle) + cycle) % cycle;
  if (k < run + 10) {
    const u = k / (run + 10);
    return x1 - (x1 - stand) * Math.sin((u * Math.PI) / 2);
  }
  if (k < run + 10 + TRAIN.dwell) return stand;
  const u = Math.min(1, (k - run - 10 - TRAIN.dwell) / (out + 10));
  return stand - (stand - x0) * (1 - Math.cos((u * Math.PI) / 2));
}

/** Cars parked in the two car parks: a fixed scatter, most bays full. */
function parkedCars(out: TrafficPlacement[]): void {
  const g = L.garage;
  let id = 1000;
  for (let d = 0; d < g.decks; d += 1) {
    for (let x = g.x0 + 4.3; x < g.x1 - 3; x += 2.6) {
      for (const z of [g.z0 + 5, g.z1 - 5, (g.z0 + g.z1) / 2 - 5, (g.z0 + g.z1) / 2 + 5]) {
        id += 1;
        if (hash(id) % 10 < 3) continue;
        out.push({
          kind: 'car',
          x,
          y: d * g.storey + 0.02,
          z,
          yaw: z < (g.z0 + g.z1) / 2 ? 0 : Math.PI,
          paint: hash(id) % 8,
        });
      }
    }
  }
  const o = L.openPark;
  for (let z = o.z0 + 8; z < o.z1 - 4; z += 14) {
    for (let x = o.x0 + 3.3; x < o.x1 - 6; x += 2.6) {
      for (const side of [-2.6, 2.6]) {
        id += 1;
        if (hash(id) % 10 < 4) continue;
        out.push({
          kind: 'car',
          x,
          y: 0.08,
          z: z + side,
          yaw: side < 0 ? 0 : Math.PI,
          paint: hash(id) % 8,
        });
      }
    }
  }
}

let parked: TrafficPlacement[] | null = null;

/** Every vehicle on the landside at a moment, in real seconds on the airfield clock. */
export function landsideTraffic(seconds: number): TrafficPlacement[] {
  const out: TrafficPlacement[] = [];
  roadTraffic(seconds, out);
  const mono = monorailAt(seconds);
  for (let i = 0; i < MONORAIL.cars; i += 1) {
    const x = mono + (i - (MONORAIL.cars - 1) / 2) * MONORAIL.carLength;
    out.push({
      kind: 'monorail',
      x,
      y: L.monorailDeck + 0.7,
      z: L.monorailZ,
      yaw: EAST,
      paint: i === 0 ? 1 : i === MONORAIL.cars - 1 ? 2 : 0,
    });
  }
  const train = trainAt(seconds);
  for (let i = 0; i < TRAIN.cars; i += 1) {
    const x = train + (i - (TRAIN.cars - 1) / 2) * TRAIN.carLength;
    out.push({
      kind: 'train',
      x,
      y: 0.42,
      z: L.railZ,
      yaw: WEST,
      paint: i === 0 ? 1 : i === TRAIN.cars - 1 ? 2 : 0,
    });
  }
  parked ??= (() => {
    const list: TrafficPlacement[] = [];
    parkedCars(list);
    return list;
  })();
  return out.concat(parked);
}
