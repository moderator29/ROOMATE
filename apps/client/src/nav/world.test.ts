/**
 * Every way the guide offers, over the world that ships: each one is walked
 * with the raccoon's own collision, and driven with a car's.
 */

import { describe, expect, test } from 'vitest';
import {
  COAST_HALT_ID,
  GUIDE_DRIVE,
  GUIDE_WALK,
  MOVEMENT,
  SEED_DISTRICT,
  TOWER_QUAY,
} from '@roomate/content';
import {
  driveRoute,
  footRoute,
  guideSolids,
  isWalkable,
  joinSquare,
  lanesAfter,
  lineIsClear,
  apartM,
  planTrip,
  squareAt,
  type GuidePoint,
} from '@roomate/sim';
import { REGISTRY, playerPoint } from '../map/registry.ts';
import { reachable, targetFor } from '../map/travelWorld.ts';
import { waysTo } from '../map/ways.ts';
import { GUIDED_AREAS, guideArea, guidePlan, spotOf } from './areas.ts';

function must<T>(value: T | null | undefined, what: string): T {
  if (value === null || value === undefined) throw new Error(what);
  return value;
}

const planOf = (id: string) => must(guidePlan(id), id);
const areaOf = (id: string) => must(guideArea(id), id);

/** A spread of open ground over the whole of a place: every 25 m, joined to the nearest. */
function spread(id: string): readonly GuidePoint[] {
  const plan = planOf(id);
  const { arena } = areaOf(id).solid;
  const out: GuidePoint[] = [];
  for (let x = arena.minX + 6; x < arena.maxX; x += 25) {
    for (let z = arena.minZ + 6; z < arena.maxZ; z += 25) {
      if (
        joinSquare(plan.walk, { x, z }) !== null &&
        isWalkable(x, z, MOVEMENT.radius, plan.walk.solids)
      )
        out.push({ x, z });
    }
  }
  return out;
}

/** The first place a line stops being clear, for a message worth reading. */
function snag(id: string, points: readonly GuidePoint[], radius: number): GuidePoint | null {
  const solids = guideSolids(areaOf(id));
  for (let k = 1; k < points.length; k += 1) {
    const a = points[k - 1];
    const b = points[k];
    if (a === undefined || b === undefined || lineIsClear(solids, a, b, radius)) continue;
    return a;
  }
  return null;
}

describe('on foot', () => {
  for (const id of GUIDED_AREAS) {
    test(`${id}: any open ground to any other, and never through anything solid`, () => {
      const plan = planOf(id);
      const from = spread(id);
      expect(from.length).toBeGreaterThan(8);
      let routes = 0;
      for (let i = 0; i < from.length; i += 1) {
        for (let j = 0; j < from.length; j += 7) {
          const a = from[i];
          const b = from[(j + i) % from.length];
          if (a === undefined || b === undefined || a === b) continue;
          const route = must(
            footRoute(plan.walk, a, b),
            `${JSON.stringify(a)} ${JSON.stringify(b)}`,
          );
          expect(snag(id, route.points, MOVEMENT.radius)).toBeNull();
          expect(route.metres).toBeGreaterThanOrEqual(apartM(a, b) - 1e-6);
          routes += 1;
        }
      }
      expect(routes).toBeGreaterThan(10);
    }, 120_000);
  }

  test('between the doors of Market Row the road is only crossed where it is painted', () => {
    const plan = planOf(SEED_DISTRICT);
    const doors = REGISTRY.records
      .filter((record) => record.stage === 'open' && record.district === SEED_DISTRICT)
      .flatMap((record) => spotOf(record.place) ?? []);
    expect(doors.length).toBeGreaterThan(8);
    let inRoad = 0;
    let walked = 0;
    for (const a of doors) {
      for (const b of doors) {
        const route = must(footRoute(plan.walk, a.at, b.at), 'a way');
        for (let k = 1; k < route.points.length; k += 1) {
          const p = must(route.points[k - 1], 'p');
          const q = must(route.points[k], 'q');
          const steps = Math.ceil(apartM(p, q) / 0.25);
          for (let s = 0; s < steps; s += 1) {
            const at = { x: p.x + ((q.x - p.x) * s) / steps, z: p.z + ((q.z - p.z) * s) / steps };
            walked += 1;
            const cost = plan.walk.ground.cost[squareAt(plan.walk.ground, at)] ?? 0;
            if (cost >= GUIDE_WALK.cost.carriageway) inRoad += 1;
          }
        }
      }
    }
    expect(walked).toBeGreaterThan(1000);
    expect(inRoad / walked).toBeLessThan(0.01);
  });
});

describe('at the wheel', () => {
  for (const id of [SEED_DISTRICT, TOWER_QUAY]) {
    test(`${id}: every lane, every turn and every bay is clear of buildings and inside the world`, () => {
      const net = must(planOf(id).drive, 'roads');
      const solids = guideSolids(areaOf(id));
      expect(net.lanes.length).toBeGreaterThan(8);
      for (const lane of net.lanes) {
        expect(snag(id, lane.points, GUIDE_DRIVE.bodyRadiusM), lane.id).toBeNull();
        for (const bay of lane.bays) {
          expect(isWalkable(bay.x, bay.z, GUIDE_DRIVE.bodyRadiusM, solids), lane.id).toBe(true);
        }
        expect(lanesAfter(net, lane).length, `${lane.id} leads somewhere`).toBeGreaterThan(0);
      }
    });

    test(`${id}: from every lane, facing two ways, to every corner of the place`, () => {
      const plan = planOf(id);
      const net = must(plan.drive, 'roads');
      const targets = spread(id).filter((_, k) => k % 9 === 0);
      for (const lane of net.lanes) {
        const at = must(lane.points[0], 'a start');
        for (const facing of [0, Math.PI / 2]) {
          for (const to of targets) {
            const route = must(
              driveRoute(net, { ...at, facing }, to),
              `${lane.id} to ${JSON.stringify(to)}`,
            );
            expect(snag(id, route.points, GUIDE_DRIVE.bodyRadiusM), lane.id).toBeNull();
            const walk = must(footRoute(plan.walk, route.park, to), 'the walk from the car');
            expect(snag(id, walk.points, MOVEMENT.radius)).toBeNull();
          }
        }
      }
    }, 120_000);
  }
});

test('water: nobody is sent off the quay wall or into the sea', () => {
  for (const [id, edge] of [
    [TOWER_QUAY, areaOf(TOWER_QUAY).solid.arena.minZ],
    [COAST_HALT_ID, areaOf(COAST_HALT_ID).solid.arena.minZ],
  ] as const) {
    const { ground } = planOf(id).walk;
    for (let col = 0; col < ground.cols; col += 1) expect(ground.cost[col]).toBe(0);
    expect(footRoute(planOf(id).walk, { x: 0, z: edge - 30 }, { x: 0, z: 0 })).toBeNull();
  }
});

test('every open place can be reached from every other by a way the game offers', () => {
  const open = REGISTRY.records.filter(
    (record) => record.stage === 'open' && record.source === 'place' && reachable(record.place),
  );
  expect(open.length).toBeGreaterThan(20);
  const lost: string[] = [];
  for (const from of open) {
    const here = must(spotOf(from.place), from.id);
    for (const to of open) {
      if (from === to) continue;
      const there = must(spotOf(to.place), to.id);
      const target = must(targetFor(to.place), to.id);
      const landing = { area: target.place, at: target.landing };
      const legs = planTrip(guidePlan, { from: here, car: null, to: there, landing });
      if (legs === null) {
        lost.push(`${from.id} > ${to.id}`);
        continue;
      }
      for (const leg of legs) {
        if (leg.kind !== 'foot') continue;
        const at = snag(leg.area, leg.points, MOVEMENT.radius);
        if (at !== null) lost.push(`${from.id} > ${to.id} at ${at.x},${at.z}`);
      }
      if (!legs.some((leg) => leg.kind === 'ride')) continue;
      /* A ride is only a way if the map sells one, with an empty purse, at any hour. */
      for (const minute of [180, 540, 1080, 1430]) {
        const ways = waysTo(to, playerPoint(from.place, null), 1440 + minute, minute, 0);
        if (!ways.some((way) => way.available))
          lost.push(`${from.id} > ${to.id} at ${minute}: no way`);
      }
    }
  }
  expect(lost).toEqual([]);
}, 120_000);
