import { describe, expect, it } from 'vitest';
import {
  HERO_RAIL_TRACK,
  HERO_TRAIN_DOORS,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  RIVERSIDE_CENTRAL,
  pitch2Shot,
  tailwayLine,
} from '@roomate/content';
import { layBeats, tailwayPlatformShow } from '@roomate/sim';
import { blockScene, poseAt } from '../comedy/gate/blocking.ts';

/*
 * Film 2's door gag, walked step by step: every rider who boards goes
 * through the clear doorway, and only once the leaves are fully open. The
 * founder saw riders pass through a half-open leaf, the frame and the
 * platform edge (16 December).
 */

const shot = pitch2Shot('train-door');
const scene = shot?.scene;
if (shot === undefined || scene === undefined) throw new Error('no train-door shot');
const laid = layBeats(scene.beats, { cast: scene.roles, level: 0 });
const blocking = blockScene(laid.directions, scene, { objects: [], rooms: [] }, laid.endMs);

const T = RIVERSIDE_CENTRAL.train;
const P = RIVERSIDE_CENTRAL.platforms;
const door = HERO_TRAIN_DOORS.find((d) => d.car === 1 && d.door === 1);
if (door === undefined) throw new Error('no hero door');
const line = tailwayLine(HERO_RAIL_TRACK.lineId);
if (line === undefined) throw new Error('no hero line');

/** A raccoon's half width at the shoulders and belly, the widest of the cast. */
const BODY_HALF_M = 0.27;
/** How far each leaf slides fully open: the frame keeps 5 cm of it (`Train.tsx`). */
const LEAF_TRAVEL_M = T.doorWidth / 2 - 0.05;
const trainSideZ = door.at[2];
const platformEdgeZ = P.islands[0] - (P.width / 2) * HERO_RAIL_TRACK.side;
/** The band a body crosses to board: from the platform edge to inside the car's side. */
const bandFrom = Math.min(platformEdgeZ, trainSideZ) - BODY_HALF_M;
const bandTo = Math.max(platformEdgeZ, trainSideZ) + BODY_HALF_M;

/** The query's clock: the station's minute at a second of the shot. */
const query = new URLSearchParams(shot.query);
const startMinute =
  1440 + Number(query.get('hour') ?? '0') * 60 + Number(query.get('minute') ?? '0');
const doorsAt = (shotS: number): number =>
  tailwayPlatformShow(
    line,
    'central',
    HERO_RAIL_TRACK.direction,
    startMinute + shotS / RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  ).doors;

const STEP_MS = 20;

interface Crossing {
  readonly who: string;
  readonly shotS: number;
  readonly x: number;
  readonly z: number;
}

const crossings: Crossing[] = [];
for (let ms = 0; ms <= laid.endMs; ms += STEP_MS) {
  for (const a of poseAt(blocking, ms).actors) {
    if (!a.onStage || a.z < bandFrom || a.z > bandTo) continue;
    crossings.push({ who: a.id, shotS: scene.fromS + ms / 1000, x: a.x, z: a.z });
  }
}

describe('boarding the train in film 2', () => {
  it('has riders who board, so the walk is checked at all', () => {
    expect(new Set(crossings.map((c) => c.who)).size).toBeGreaterThanOrEqual(3);
  });

  it('boards only once the doors are fully open', () => {
    const early = crossings.filter((c) => doorsAt(c.shotS) < 1);
    expect(early).toEqual([]);
  });

  it('keeps every body inside the clear doorway, clear of the leaves and the frame', () => {
    const clear = LEAF_TRAVEL_M - BODY_HALF_M;
    const outside = crossings.filter((c) => Math.abs(c.x - door.at[0]) > clear);
    expect(outside).toEqual([]);
  });

  it('never runs one raccoon through another on the way in', () => {
    let closest = Infinity;
    for (let ms = 0; ms <= laid.endMs; ms += STEP_MS) {
      const them = poseAt(blocking, ms).actors.filter((a) => a.onStage);
      for (let i = 0; i < them.length; i += 1) {
        for (let j = i + 1; j < them.length; j += 1) {
          const a = them[i];
          const b = them[j];
          if (a === undefined || b === undefined) continue;
          closest = Math.min(closest, Math.hypot(a.x - b.x, a.z - b.z));
        }
      }
    }
    expect(closest).toBeGreaterThan(BODY_HALF_M * 2 * 0.85);
  });

  it('ends with every boarder inside the car', () => {
    const last = poseAt(blocking, laid.endMs).actors;
    const boarders = new Set(crossings.map((c) => c.who));
    for (const a of last.filter((x) => boarders.has(x.id))) {
      expect((a.z - trainSideZ) * -HERO_RAIL_TRACK.side).toBeGreaterThan(BODY_HALF_M);
    }
  });
});
