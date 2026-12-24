/**
 * The people at Gull Point: sitting on the platform benches, waiting behind
 * the tactile strip, one at the ticket machine, two at the line map, and a
 * few on the promenade and waiting at the crossing. Each is a crowd person
 * the street's renderer draws, with a seeded look, the way Riverside
 * Central seats its own (`../rail/stationPeople.ts`); Lane 1's
 * people-in-a-place system takes this over when it adopts places.
 */

import {
  COAST_ARRIVAL,
  COAST_LAYOUT,
  COAST_PEOPLE_SPACING,
  kneesOver,
  REST,
} from '@roomate/content';
import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';
import { BENCH_DEPTH_M, BENCH_XS } from './Platform.tsx';

const P = COAST_LAYOUT.platform;
const SEA = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

export interface Spot {
  readonly x: number;
  readonly z: number;
  /** On the platform: drawn by a crowd lifted to the deck. */
  readonly deck: boolean;
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY?: number;
}

function spots(): Spot[] {
  const out: Spot[] = [];
  /* Benches against the back fence, facing the track: about half the seats taken. */
  BENCH_XS.forEach((x, i) => {
    out.push({
      x: x + (i % 2 === 0 ? -0.5 : 0.45),
      z: P.backZ - 0.75 - kneesOver(BENCH_DEPTH_M),
      facing: SEA,
      activity: 'sitting',
      seatY: REST.seat.cut.cushionM,
      deck: true,
    });
  });
  /* Waiting behind the tactile strip. */
  for (const [x, f] of [
    [-29, WEST],
    [-17.5, SEA],
    [-9, EAST],
    [-6.8, SEA],
    [1.5, WEST],
  ] as const) {
    out.push({ x, z: P.edgeZ + 1.6, facing: f, activity: 'standing', deck: true });
  }
  /* At the ticket machine and the line map. */
  out.push({ x: -36.2, z: P.backZ - 1.2, facing: 0, activity: 'queuing', deck: true });
  out.push({ x: -12.6, z: P.backZ - 1.3, facing: 0, activity: 'standing', deck: true });
  out.push({ x: -11.8, z: P.backZ - 1.5, facing: 0.3, activity: 'standing', deck: true });
  /* On the promenade, looking at the sea. */
  for (const x of [-60, -18, 22, 58]) {
    out.push({
      x,
      z: COAST_LAYOUT.seawall.edgeZ + 0.9,
      facing: SEA,
      activity: 'standing',
      deck: false,
    });
  }
  /* Waiting at the crossing on the pavement. */
  const c = COAST_LAYOUT.crossing;
  out.push({
    x: c.centreX - c.roadWidth / 2 - 1.6,
    z: 7.2,
    facing: SEA,
    activity: 'standing',
    deck: false,
  });
  out.push({
    x: c.centreX + c.roadWidth / 2 + 1.4,
    z: 7.8,
    facing: SEA,
    activity: 'standing',
    deck: false,
  });
  return spaced(out);
}

/**
 * Nobody stands where a flight's passengers come out (`COAST_ARRIVAL`), and
 * no two standing people share a spot: a waiter too close to someone already
 * placed steps along the platform until there is room. Seated people keep
 * their seats; the benches space them.
 */
export function spaced(placed: readonly Spot[]): Spot[] {
  const { arrivalClearM, apartM } = COAST_PEOPLE_SPACING;
  const out: Spot[] = [];
  const crowded = (x: number, z: number): boolean =>
    out.some((o) => o.deck && Math.hypot(o.x - x, o.z - z) < apartM);
  for (const spot of placed) {
    if (!spot.deck || spot.activity === 'sitting') {
      out.push(spot);
      continue;
    }
    if (Math.hypot(spot.x - COAST_ARRIVAL.x, spot.z - COAST_ARRIVAL.z) < arrivalClearM) continue;
    let x = spot.x;
    for (let step = 0; step < 8 && crowded(x, spot.z); step += 1) x += apartM;
    if (crowded(x, spot.z)) continue;
    out.push({ ...spot, x });
  }
  return out;
}

export interface CoastPeople {
  /** On the platform, in the deck's frame (the deck top is their ground). */
  readonly deck: CrowdPerson[];
  readonly ground: CrowdPerson[];
  /** Riding the tram, in the tram's own frame: x back from the nose, z across, facing. */
  readonly riders: readonly Rider[];
}

/** A seat or a strap in the tram, in its frame (nose at x = 0, running toward +x). */
export interface Rider {
  readonly person: CrowdPerson;
  readonly back: number;
  readonly across: number;
  readonly facing: number;
}

/** Where the riders sit and stand: both cars, both benches, a few in the aisle. */
const RIDES: readonly { back: number; across: number; seated: boolean }[] = [
  { back: 3.2, across: -0.82, seated: true },
  { back: 5.1, across: 0.82, seated: true },
  { back: 6.0, across: -0.82, seated: true },
  { back: 8.6, across: 0.82, seated: true },
  { back: 7.2, across: 0.1, seated: false },
  { back: 16.4, across: -0.82, seated: true },
  { back: 18.9, across: 0.82, seated: true },
  { back: 21.5, across: -0.82, seated: true },
  { back: 20.2, across: -0.1, seated: false },
];

/** The crowd draws people on the ground or at `seatY`, so those on the platform are kept apart and lifted. */
export function coastPeople(): CoastPeople {
  const placed = spots();
  const looks = makeCitizens(
    'gull-point',
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    placed.length + RIDES.length,
  );
  const riders: Rider[] = [];
  RIDES.forEach((ride, k) => {
    const index = placed.length + k;
    const look = looks[index]?.look;
    if (look === undefined) return;
    riders.push({
      back: ride.back,
      across: ride.across,
      facing: ride.seated ? (ride.across < 0 ? 0 : Math.PI) : Math.PI / 2,
      person: {
        id: `gull-rider-${k}`,
        index,
        tier: 'middle',
        x: 0,
        z: 0,
        facing: 0,
        speed: 0,
        activity: ride.seated ? 'sitting' : 'standing',
        look,
        workwear: null,
        seatY: ride.seated ? 0.5 : null,
        reason: null,
      },
    });
  });
  const out: CoastPeople = { deck: [], ground: [], riders };
  placed.forEach((spot, index) => {
    const look = looks[index]?.look;
    if (look === undefined) return;
    (spot.deck ? out.deck : out.ground).push({
      id: `gull-${index}`,
      index,
      tier: 'middle',
      x: spot.x,
      z: spot.z,
      facing: spot.facing,
      speed: 0,
      activity: spot.activity,
      look,
      workwear: null,
      seatY: spot.seatY ?? null,
      reason: null,
    });
  });
  return out;
}
