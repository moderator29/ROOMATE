/**
 * Who is on the quarter's pavements, and where.
 *
 * The queue at The Deep End along its rope line, the door hosts either
 * side of the arch, the line for Loud Neighbours with a steward at its
 * head, diners on Small Hours' terrace, drinkers at Half Measures' standing
 * tables, smokers by the door, and groups walking the Parade. By day the
 * queues are gone and the pavements carry shoppers.
 *
 * Their looks come from the crowd's own generator (`makeCitizens`), so a
 * queue is made of the same townsfolk and raccoons as every street. Pure:
 * the same time of day gives the same street on every device.
 */

import { QUARTER_PROPS } from '@roomate/content';
import { makeCitizens, type CitizenLook, type CrowdActivity, type CrowdPerson } from '@roomate/sim';
import { terrace } from './layout.ts';

/** One person to stand on the street, before a look is put on them. */
interface Spot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY?: number;
  readonly workwear?: string;
}

/** A group walking a pavement: where it starts, which way, how fast. */
export interface Walker {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  /** +1 east, -1 west. */
  readonly heading: 1 | -1;
  readonly speed: number;
}

const NORTH = Math.PI;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

function nightSpots(): Spot[] {
  const spots: Spot[] = [];
  const q = QUARTER_PROPS.deepEndQueue;
  let i = 0;
  for (let z = q.zFrom + 0.4; z <= q.zTo; z += 0.82) {
    const pair = i % 3 === 1;
    spots.push({
      id: `deep-queue-${String(i)}`,
      x: q.x + (pair ? 0.45 : 0) + ((i * 37) % 10) / 60,
      z,
      facing: NORTH + (pair ? -0.9 : 0.12 * Math.sin(i)),
      activity: pair ? 'talking' : 'queuing',
    });
    i += 1;
  }
  spots.push({
    id: 'deep-door-a',
    x: 1.1,
    z: -43.6,
    facing: EAST,
    activity: 'standing',
    workwear: 'night-vest',
  });
  spots.push({
    id: 'deep-door-b',
    x: 1.1,
    z: -48.4,
    facing: EAST,
    activity: 'standing',
    workwear: 'night-vest',
  });
  spots.push({ id: 'deep-smoker-a', x: 3.8, z: -33.4, facing: WEST, activity: 'talking' });
  spots.push({ id: 'deep-smoker-b', x: 4.2, z: -34.2, facing: NORTH, activity: 'talking' });

  const t = QUARTER_PROPS.theatreQueue;
  let j = 0;
  for (let z = t.zFrom + 0.4; z <= t.zTo; z += 0.86) {
    spots.push({
      id: `loud-queue-${String(j)}`,
      x: t.x - ((j * 13) % 7) / 25,
      z,
      facing: NORTH + 0.1 * Math.cos(j),
      activity: j % 4 === 2 ? 'talking' : 'queuing',
    });
    j += 1;
  }
  spots.push({
    id: 'loud-steward',
    x: 12.4,
    z: -40.6,
    facing: WEST,
    activity: 'standing',
    workwear: 'night-vest',
  });

  const seats = terrace().chairs;
  seats.forEach((chair, k) => {
    if (k === 3) return;
    spots.push({
      id: `terrace-${String(k)}`,
      x: chair.x,
      z: chair.z,
      facing: (chair.ry ?? 0) + Math.PI,
      activity: 'sitting',
      seatY: 0.46,
    });
  });
  QUARTER_PROPS.standing.forEach((table, k) => {
    spots.push({
      id: `half-${String(k)}-a`,
      x: table.x - 0.55,
      z: table.z,
      facing: EAST,
      activity: 'talking',
    });
    if (k !== 1) {
      spots.push({
        id: `half-${String(k)}-b`,
        x: table.x + 0.55,
        z: table.z + 0.1,
        facing: WEST,
        activity: 'talking',
      });
    }
  });
  spots.push({ id: 'rank-a', x: -30.6, z: -7.2, facing: WEST, activity: 'standing' });
  spots.push({ id: 'rank-b', x: -30.0, z: -7.6, facing: NORTH, activity: 'talking' });
  spots.push({ id: 'shelter-a', x: -33.2, z: 8.2, facing: NORTH, activity: 'standing' });
  spots.push({ id: 'cart-a', x: 24, z: 7.4, facing: Math.PI, activity: 'queuing' });
  spots.push({ id: 'cart-b', x: 24.6, z: 6.8, facing: Math.PI, activity: 'queuing' });
  spots.push({
    id: 'cart-cook',
    x: 24,
    z: 9.6,
    facing: 0,
    activity: 'standing',
    workwear: 'trade-apron',
  });
  return spots;
}

function daySpots(): Spot[] {
  return [
    { id: 'day-shelter', x: -33.2, z: 8.2, facing: NORTH, activity: 'standing' },
    { id: 'day-cart', x: 24, z: 9.6, facing: 0, activity: 'standing', workwear: 'trade-apron' },
    { id: 'day-half-a', x: -22.55, z: -9.2, facing: EAST, activity: 'talking' },
    { id: 'day-half-b', x: -21.45, z: -9.1, facing: WEST, activity: 'talking' },
    { id: 'day-sweeper', x: 3.4, z: -20, facing: NORTH, activity: 'standing', workwear: 'hi-vis' },
    { id: 'day-poster', x: 1.4, z: -33.5, facing: WEST, activity: 'standing' },
  ];
}

/** Groups walking the Parade's pavements, night or day. */
export function quarterWalkers(night: boolean): Walker[] {
  const out: Walker[] = [];
  const groups = night ? 9 : 7;
  for (let g = 0; g < groups; g += 1) {
    const north = g % 2 === 0;
    const size = 1 + (g % 3);
    const x0 = -80 + ((g * 47) % 150);
    for (let m = 0; m < size; m += 1) {
      out.push({
        id: `walk-${String(g)}-${String(m)}`,
        x: x0 + m * 0.75,
        /* Between the tree line and the lamps: the clear strip of each pavement. */
        z: (north ? -7.4 : 7.35) + (m % 2) * 0.18,
        heading: north ? -1 : 1,
        speed: 1.15 + (g % 4) * 0.08,
      });
    }
  }
  return out;
}

const GROUND = {
  ways: [],
  stations: [{ id: 'lampside', kind: 'home' as const, x: 0, z: 0, facing: 0, way: 0, at: 0 }],
};

/** Looks for `count` people, from the crowd's own generator. */
export function quarterLooks(count: number): readonly CitizenLook[] {
  return makeCitizens('lampside-night', GROUND, count).map((citizen) => citizen.look);
}

function person(spot: Spot, index: number, look: CitizenLook, speed = 0): CrowdPerson {
  return {
    id: spot.id,
    index,
    tier: 'middle',
    x: spot.x,
    z: spot.z,
    facing: spot.facing,
    speed,
    activity: spot.activity,
    look,
    workwear: spot.workwear ?? null,
    seatY: spot.seatY ?? null,
    reason: null,
  };
}

/** Everybody standing or sitting still in the quarter at this time of day. */
export function quarterStanders(night: boolean, looks: readonly CitizenLook[]): CrowdPerson[] {
  const spots = night ? nightSpots() : daySpots();
  const out: CrowdPerson[] = [];
  spots.forEach((spot, i) => {
    const look = looks[i % Math.max(1, looks.length)];
    if (look !== undefined) out.push(person(spot, i, look));
  });
  return out;
}

/** A walker where they are at `seconds`, on a loop of the Parade. */
export function walkerAt(
  walker: Walker,
  index: number,
  look: CitizenLook,
  seconds: number,
): CrowdPerson {
  const span = 160;
  const travelled = walker.x + 80 + walker.heading * walker.speed * seconds;
  const x = (((travelled % span) + span) % span) - 80;
  return person(
    {
      id: walker.id,
      x,
      z: walker.z,
      facing: walker.heading > 0 ? EAST : WEST,
      activity: 'walking',
    },
    index,
    look,
    walker.speed,
  );
}
