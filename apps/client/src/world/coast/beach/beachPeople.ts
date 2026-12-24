/**
 * Who is on Gull Point's beach: sitting up on the hired loungers, sitting
 * on towels, standing about on the sand in twos and threes, wading in the
 * shallows, and on the bar's stools and at its tables. Each is a crowd
 * person with a seeded look and the sand's own height under them
 * (`floorY`), so one crowd draws the whole beach. Pure and seeded: the same
 * beach on every device and every visit.
 */

import { COAST_BEACH, COAST_BEACH_PEOPLE, REST } from '@roomate/content';
import { makeCitizens, type CrowdActivity, type CrowdPerson } from '@roomate/sim';
import { hash2 } from '../../districts/noise.ts';
import { BAR_STOOLS, BAR_TABLES } from './BeachBar.tsx';
import { ICE_CREAM, beachDetails } from './beachDetails.ts';
import { BAR_DECK_Y, sandY, type BeachLayout } from './beachLayout.ts';

const B = COAST_BEACH;
const N = COAST_BEACH_PEOPLE;
/** Facing the sea: 0 is +z, and the sea is toward -z. */
const SEA = Math.PI;

/** From the middle of a towel back to where he sits on it, metres. */
const ON_TOWEL_M = 0.45;

interface Spot {
  readonly x: number;
  readonly z: number;
  readonly floorY: number;
  readonly facing: number;
  readonly activity: CrowdActivity;
  readonly seatY?: number;
  readonly legsAlong?: true;
  /** Drawn at every tier: the ice-cream queue and the ball game are jokes, not filler. */
  readonly always?: true;
}

function spots(layout: BeachLayout): Spot[] {
  const out: Spot[] = [];
  const keep = (k: number, share: number): boolean => k < share;

  /* Sitting up on the loungers, backs against the raised end, looking out. */
  layout.loungers.forEach((l, i) => {
    if (!l.taken || !keep(hash2(i, 21.3), N.onLoungers / 0.62)) return;
    out.push({
      x: l.x,
      z: l.z + 0.05,
      floorY: l.y,
      facing: SEA,
      activity: 'sitting',
      seatY: 0.42,
      legsAlong: true,
    });
  });

  /* On the towels, sitting at the landward end. */
  layout.towels.forEach((t, i) => {
    if (!t.taken || !keep(hash2(i, 22.7), N.onTowels)) return;
    /* On the cloth, as it lies: his legs go down the length of it, and none of him is on the sand. */
    out.push({
      x: t.x - Math.sin(t.turn) * ON_TOWEL_M,
      z: t.z - Math.cos(t.turn) * ON_TOWEL_M,
      floorY: t.y,
      facing: t.turn + (hash2(i, 24.4) - 0.5) * 0.3,
      activity: 'sitting',
      seatY: 0.03,
    });
  });

  /* Standing about in twos and threes between the towels and the water. */
  for (let g = 0, placed = 0; placed < N.standing && g < 40; g += 1) {
    const x = B.busy.fromX + 6 + hash2(g, 31.1) * (B.busy.toX - B.busy.fromX - 12);
    const z = B.waterlineZ + 3.2 + hash2(g, 32.4) * 3.2;
    if (Math.hypot(x - B.clearing.x, z - B.clearing.z) < B.clearing.radius + 1) continue;
    const size = hash2(g, 33.9) < 0.4 ? 3 : 2;
    for (let k = 0; k < size && placed < N.standing; k += 1) {
      const a = (k / size) * Math.PI * 2 + hash2(g, 34.2) * 3;
      const px = x + Math.sin(a) * 0.7;
      const pz = z + Math.cos(a) * 0.7;
      out.push({
        x: px,
        z: pz,
        floorY: sandY(px, pz),
        /* Each turned to the middle of the group. */
        facing: a + Math.PI,
        activity: 'talking',
      });
      placed += 1;
    }
  }

  /* Wading: in the shallows, the water at their knees and waists. */
  for (let i = 0; i < N.swimmers; i += 1) {
    const x = B.busy.fromX + 4 + hash2(i, 41.3) * (B.busy.toX - B.busy.fromX - 8);
    const z = B.waterlineZ - 3 - hash2(i, 42.8) * 7;
    out.push({
      x,
      z,
      floorY: sandY(x, z),
      facing: hash2(i, 43.5) < 0.5 ? 0 : SEA + (hash2(i, 44.1) - 0.5),
      activity: 'standing',
    });
  }

  /* At the bar: on the stools facing the counter, and round the tables. */
  BAR_STOOLS.forEach(([x, z], i) => {
    if (i === 2) return;
    out.push({
      x,
      z,
      floorY: BAR_DECK_Y,
      facing: 0,
      activity: 'sitting',
      seatY: REST.cutFor.stoolM,
    });
  });
  BAR_TABLES.forEach(([x, z], i) => {
    for (const side of [-1, 1]) {
      const px = x + side * 0.75;
      out.push({
        x: px,
        z,
        floorY: sandY(px, z),
        facing: side < 0 ? Math.PI / 2 : -Math.PI / 2,
        activity: i === 0 ? 'talking' : 'standing',
      });
    }
  });
  /* The queue at the ice-cream cart, and the two playing with the ball. */
  [1.3, 2.2, 3.0].forEach((back, i) => {
    const x = ICE_CREAM.x + (i === 1 ? 0.3 : -0.1);
    const z = ICE_CREAM.z - back;
    out.push({ x, z, floorY: sandY(x, z), facing: 0, activity: 'queuing', always: true });
  });
  const { ball } = beachDetails(layout);
  const across = Math.atan2(ball.to.x - ball.from.x, ball.to.z - ball.from.z);
  out.push({
    x: ball.from.x,
    z: ball.from.z,
    floorY: ball.from.y,
    facing: across,
    activity: 'standing',
    always: true,
  });
  out.push({
    x: ball.to.x,
    z: ball.to.z,
    floorY: ball.to.y,
    facing: across + Math.PI,
    activity: 'standing',
    always: true,
  });
  return out;
}

/** The beach's people; `share` of the crowd is drawn (`COAST_DETAIL`), seeded so a tier always draws the same ones. */
export function beachPeople(layout: BeachLayout, share = 1): CrowdPerson[] {
  const placed = spots(layout).filter((spot, i) => spot.always === true || hash2(i, 61.7) < share);
  const looks = makeCitizens(
    'gull-point-beach',
    { ways: [], stations: [{ id: 'home', kind: 'home', x: 0, z: 0, facing: 0, way: 0, at: 0 }] },
    placed.length,
  );
  const out: CrowdPerson[] = [];
  placed.forEach((spot, index) => {
    const look = looks[index]?.look;
    if (look === undefined) return;
    out.push({
      id: `gull-beach-${String(index)}`,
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
      ...(spot.legsAlong === undefined ? {} : { legsAlong: spot.legsAlong }),
      floorY: spot.floorY,
    });
  });
  return out;
}
