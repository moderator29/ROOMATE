/**
 * Every way the guide offers, over the world that ships: each one is walked
 * with the raccoon's own collision, and driven with a car's.
 */

import { describe, expect, test } from 'vitest';
import {
  COAST_HALT_ID,
  GUIDE_DRIVE,
  GUIDE_PARKING,
  HOME_UNIT,
  GUIDE_WALK,
  MOVEMENT,
  ROAD_CLASSES,
  SEED_DISTRICT,
  STRIDES,
  TOWER_QUAY,
  t,
} from '@roomate/content';
import {
  ancestorOfKind,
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
  type DriveLane,
  type GuidePoint,
} from '@roomate/sim';
import { REGISTRY, playerPoint } from '../map/registry.ts';
import { reachable, targetFor } from '../map/travelWorld.ts';
import { waysTo } from '../map/ways.ts';
import { MARKET_ROW_LAYOUT } from '../world/marketRowLayout.ts';
import { streetCounters } from '../world/venue/stands.ts';
import { createGait } from '../scene/walk/gaitPhase.ts';
import { GUIDED_AREAS, counterFeet, doorOf, guideArea, guidePlan, spotOf } from './areas.ts';
import { PrintTrail } from './prints.ts';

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

/** Metres right of the middle of the road, for a point beside a lane; null past its ends. */
function rightOfMiddle(id: string, lane: DriveLane, at: GuidePoint): number | null {
  const roads = must(areaOf(id).roads, 'roads');
  const segment = must(
    roads.segments.find((one) => one.id === lane.segment),
    lane.segment,
  );
  const { bands } = ROAD_CLASSES[segment.classId];
  let edge = bands.reduce((sum, band) => sum - band.width / 2, 0);
  let own = 0;
  for (const band of bands) {
    if (band.kind === 'running') own = Math.max(own, edge + band.width / 2);
    edge += band.width;
  }
  for (let k = 1; k < lane.points.length; k += 1) {
    const a = must(lane.points[k - 1], 'a');
    const b = must(lane.points[k], 'b');
    const span = apartM(a, b);
    const dir = { x: (b.x - a.x) / span, z: (b.z - a.z) / span };
    const along = (at.x - a.x) * dir.x + (at.z - a.z) * dir.z;
    if (along > 0 && along < span) return own + (at.z - a.z) * dir.x - (at.x - a.x) * dir.z;
  }
  return null;
}

/** The band of the road on a driver's own side that holds a point, or null. */
function bandAt(id: string, lane: DriveLane, at: GuidePoint): string | null {
  const right = rightOfMiddle(id, lane, at);
  if (right === null || right < 0) return null;
  const roads = must(areaOf(id).roads, 'roads');
  const { classId } = must(
    roads.segments.find((one) => one.id === lane.segment),
    lane.segment,
  );
  const { bands } = ROAD_CLASSES[classId];
  let edge = bands.reduce((sum, band) => sum - band.width / 2, 0);
  for (const band of bands) {
    if (right >= edge && right < edge + band.width) return band.kind;
    edge += band.width;
  }
  return null;
}

describe('at the wheel', () => {
  for (const id of [SEED_DISTRICT, TOWER_QUAY]) {
    test(`${id}: every bay is a kerb space, the whole car in it, clear of doors, crossings and walls`, () => {
      const net = must(planOf(id).drive, 'roads');
      const area = areaOf(id);
      const solids = guideSolids(area);
      const { long, wide } = GUIDE_PARKING.carM;
      let bays = 0;
      for (const lane of net.lanes) {
        for (const bay of lane.bays) {
          bays += 1;
          const what = `${lane.id} at ${bay.x.toFixed(1)},${bay.z.toFixed(1)}`;
          const dir = { x: Math.sin(bay.facing), z: Math.cos(bay.facing) };
          for (const u of [-long / 2, 0, long / 2]) {
            for (const v of [-wide / 2, wide / 2]) {
              const at = { x: bay.x + dir.x * u - dir.z * v, z: bay.z + dir.z * u + dir.x * v };
              expect(bandAt(id, lane, at), what).toBe('parking');
              expect(isWalkable(at.x, at.z, 0.01, solids), what).toBe(true);
            }
          }
          const ahead = (to: GuidePoint) =>
            Math.abs((to.x - bay.x) * dir.x + (to.z - bay.z) * dir.z);
          const across = (to: GuidePoint) =>
            Math.abs((to.z - bay.z) * dir.x - (to.x - bay.x) * dir.z);
          for (const door of area.landmarks) {
            if (across(door) < 7) expect(ahead(door), `${what}, ${door.name}`).toBeGreaterThan(2.2);
          }
          for (const { a, b } of area.crossings) {
            const mid = { x: (a.x + b.x) / 2, z: (a.z + b.z) / 2 };
            if (across(mid) < apartM(a, b) / 2 + 1)
              expect(ahead(mid), `${what}, a crossing`).toBeGreaterThan(5.9);
          }
        }
      }
      expect(bays).toBeGreaterThan(20);
    });

    test(`${id}: no route runs in a cycle lane`, () => {
      const net = must(planOf(id).drive, 'roads');
      const targets = spread(id).filter((_, k) => k % 9 === 0);
      let looked = 0;
      for (const lane of net.lanes) {
        const at = must(lane.points[0], 'a start');
        const facing = Math.atan2(lane.sets.x, lane.sets.z);
        for (const to of targets) {
          const route = must(driveRoute(net, { ...at, facing }, to), lane.id);
          /* All of it but the last few metres, where he crosses the lane to pull in. */
          const until = route.metres - GUIDE_PARKING.pullInM - 2;
          let walked = 0;
          for (let k = 1; k < route.points.length; k += 1) {
            const a = must(route.points[k - 1], 'a');
            const b = must(route.points[k], 'b');
            const span = apartM(a, b);
            for (let m = 0; m < span && walked + m < until; m += 0.5) {
              const spot = { x: a.x + ((b.x - a.x) * m) / span, z: a.z + ((b.z - a.z) * m) / span };
              looked += 1;
              for (const other of net.lanes)
                if (bandAt(id, other, spot) === 'cycle')
                  throw new Error(
                    `${lane.id}: ${other.id} at ${spot.x.toFixed(1)},${spot.z.toFixed(1)}`,
                  );
            }
            walked += span;
          }
        }
      }
      expect(looked).toBeGreaterThan(1000);
    }, 120_000);
  }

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

/** Coin enough for any fare: this asks whether a way is there, not whether he can pay. */
const FULL_PURSE = 100_000;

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
      /*
       * A ride is only a way if the map sells one. At three in the morning
       * nothing runs and nobody drives, so then only home is promised, and
       * home is free. Two places too close for a taxi, or on one block, are
       * next door: the map has nothing to say of them and he walks.
       */
      for (const minute of [180, 540, 1080, 1430]) {
        const at = playerPoint(from.place, null);
        const purses = to.id === HOME_UNIT ? [0, FULL_PURSE] : [FULL_PURSE];
        for (const purse of purses) {
          const ways = waysTo(to, at, 1440 + minute, minute, purse);
          const nightly = minute < 300 && to.id !== HOME_UNIT;
          const block = (place: string) => place.split('/').slice(0, 4).join('/');
          const nextDoor =
            block(from.place) === block(to.place) ||
            ways.some((way) => way.reason === t('nav.taxi.near'));
          if (!nightly && !nextDoor && !ways.some((way) => way.available))
            lost.push(`${from.id} > ${to.id} at ${minute} with ${purse}: no way`);
        }
      }
    }
  }
  expect(lost).toEqual([]);
}, 120_000);

test('every door on Market Row: the way ends at it, and no print lies in anything', () => {
  const plan = planOf(SEED_DISTRICT);
  const area = areaOf(SEED_DISTRICT);
  const counters = streetCounters(MARKET_ROW_LAYOUT);
  const solids = [...area.solid.boxes, ...counterFeet()];
  const { stride, metres } = { stride: STRIDES.billpayer, metres: 1 };
  let doors = 0;
  for (const place of new Set(REGISTRY.records.map((record) => record.place))) {
    const door = ancestorOfKind(place, 'district') === SEED_DISTRICT ? doorOf(place) : null;
    if (door === null) continue;
    doors += 1;
    const { at } = must(spotOf(place), place);
    const counter = counters.find((one) => one.venue.place === place);
    /* On the step, close enough to touch the door; or on the customer's side of the counter. */
    if (counter === undefined) expect(apartM(at, door), place).toBeLessThan(0.9);
    else {
      expect(apartM(at, counter), place).toBeLessThan(0.9);
      const { ground } = plan.walk;
      expect(ground.cost[squareAt(ground, at)], place).toBeLessThan(GUIDE_WALK.cost.carriageway);
    }
    const out = { x: -Math.sin(door.facing), z: -Math.cos(door.facing) };
    for (const [aside, away] of [
      [-12, 2.4],
      [12, 2.4],
      [0, 16],
    ] as const) {
      const from = {
        x: door.x + out.x * away - out.z * aside,
        z: door.z + out.z * away + out.x * aside,
      };
      const route = must(footRoute(plan.walk, from, at), `${place} from ${aside}`);
      const trail = new PrintTrail(route.points);
      const { gait } = { gait: { ...createGait(), strideM: 1 } };
      for (let along = 0; along < route.metres; along += 0.5) {
        for (const { fall } of trail.at(along, gait, stride, metres).ahead) {
          const under = solids.some(
            (box) =>
              fall.x > box.minX && fall.x < box.maxX && fall.z > box.minZ && fall.z < box.maxZ,
          );
          expect(under, `${place}: a print at ${fall.x.toFixed(1)},${fall.z.toFixed(1)}`).toBe(
            false,
          );
        }
      }
    }
  }
  expect(doors).toBeGreaterThan(8);
});
