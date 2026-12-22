/**
 * A drive down the real Market Row, as numbers.
 *
 * The rules have their own tests in `packages/sim`. This is the street they
 * are used on: the car anybody may take is really at the kerb, the kerb is
 * really on the road, and a thumb held on the stick takes that car out of
 * its space and fifty metres down the Row without entering anything parked
 * there.
 */

import { describe, expect, it } from 'vitest';
import { COURTESY_CAR, DRIVE_FEEL, vehicleKind } from '@roomate/content';
import {
  bodyCircles,
  bumpRadiusOf,
  circleHitsBounds,
  footprintBounds,
  onRoad,
  parkedAt,
  stepDriveAmong,
  stickToDrive,
  type Bounds,
  type DriveState,
  type OwnedVehicle,
} from '@roomate/sim';
import { HOME_LANDMARK, HOME_ON_STREET, MARKET_ROW_LAYOUT } from '../marketRowLayout.ts';
import { drivablesOf } from './drivable.ts';
import { lanesOfDistrict, roadsOfDistrict } from './lanes.ts';
import {
  ownedKerbVehicles,
  parkedClearOf,
  parkedVehiclesOf,
  streetCars,
  withCourtesyCar,
} from './parked.ts';

const ROADS = roadsOfDistrict(MARKET_ROW_LAYOUT);
const STEP = 1 / 30;

const BOUGHT: OwnedVehicle = {
  id: 'veh-1',
  kindId: 'sedan',
  colour: '#c86f52',
  boughtOnDay: 1,
  paidMinor: 120_000,
  keptAt: 'home-kerb',
  requestId: 'seeded',
};

function row(owned: readonly OwnedVehicle[]): ReturnType<typeof ownedKerbVehicles> {
  return ownedKerbVehicles(MARKET_ROW_LAYOUT, HOME_LANDMARK, withCourtesyCar(owned));
}

describe('the car anybody may take', () => {
  it('stands at the kerb of a player who owns nothing', () => {
    const kerb = row([]);
    expect(kerb).toHaveLength(1);
    expect(kerb[0]?.record.id).toBe(COURTESY_CAR.id);
    expect(kerb[0]?.drawn.kindId).toBe(COURTESY_CAR.kindId);
    expect(drivablesOf(kerb)[0]?.label).toBe(vehicleKind(COURTESY_CAR.kindId).label);
  });

  it('goes last, so a bought car keeps the place it always had', () => {
    const alone = ownedKerbVehicles(MARKET_ROW_LAYOUT, HOME_LANDMARK, [BOUGHT]);
    const kerb = row([BOUGHT]);
    expect(kerb).toHaveLength(2);
    expect(kerb[0]?.drawn.x).toBe(alone[0]?.drawn.x);
    expect(kerb[0]?.drawn.z).toBe(alone[0]?.drawn.z);
    expect(kerb[1]?.record.id).toBe(COURTESY_CAR.id);
  });

  it('is never a garage record: it cost nothing and no request bought it', () => {
    const lent = withCourtesyCar([]).at(-1);
    expect(lent?.paidMinor).toBe(0);
    expect(lent?.requestId).toBe('');
  });
});

describe('the road and the pavement', () => {
  it('has the kerb spaces on the road', () => {
    for (const pair of row([BOUGHT, { ...BOUGHT, id: 'veh-2' }])) {
      expect(onRoad(pair.drawn.x, pair.drawn.z, ROADS), pair.record.id).toBe(true);
    }
  });

  it('has the front door of Number 14 off it', () => {
    if (HOME_ON_STREET === null) throw new Error('Number 14 is not on the Row.');
    expect(onRoad(HOME_ON_STREET.entrance.x, HOME_ON_STREET.entrance.z, ROADS)).toBe(false);
  });

  it('has every traffic lane on it, inside the district', () => {
    const b = MARKET_ROW_LAYOUT.bounds;
    for (const lane of lanesOfDistrict(MARKET_ROW_LAYOUT)) {
      const x = Math.min(b.maxX - 1, Math.max(b.minX + 1, (lane.fromX + lane.toX) / 2));
      const z = Math.min(b.maxZ - 1, Math.max(b.minZ + 1, (lane.fromZ + lane.toZ) / 2));
      expect(onRoad(x, z, ROADS), lane.id).toBe(true);
    }
  });
});

describe('fifty metres down the Row', () => {
  const kerb = row([]);
  const car = kerb[0];
  if (car === undefined) throw new Error('No courtesy car.');
  const kind = vehicleKind(car.drawn.kindId);
  const others: readonly Bounds[] = parkedClearOf(
    parkedVehiclesOf(MARKET_ROW_LAYOUT),
    kerb.map((pair) => pair.drawn),
  ).map((vehicle) => {
    const its = vehicleKind(vehicle.kindId);
    return footprintBounds(vehicle.x, vehicle.z, vehicle.facing, its.length, its.width);
  });
  const world = { obstacles: MARKET_ROW_LAYOUT.obstacles, vehicles: others, roads: ROADS };

  /* The running lane that goes the way the car is parked, nearest to it. */
  const along = { x: Math.sin(car.drawn.facing), z: Math.cos(car.drawn.facing) };
  const lane = lanesOfDistrict(MARKET_ROW_LAYOUT)
    .filter((candidate) => {
      const dx = (candidate.toX - candidate.fromX) / candidate.length;
      const dz = (candidate.toZ - candidate.fromZ) / candidate.length;
      return dx * along.x + dz * along.z > 0.9;
    })
    .map((candidate) => {
      const dx = (candidate.toX - candidate.fromX) / candidate.length;
      const dz = (candidate.toZ - candidate.fromZ) / candidate.length;
      const across = Math.abs(
        (car.drawn.x - candidate.fromX) * -dz + (car.drawn.z - candidate.fromZ) * dx,
      );
      return { candidate, across, dx, dz };
    })
    .sort((a, b) => a.across - b.across)[0];
  if (lane === undefined) throw new Error('No lane runs the way the car is parked.');

  /** A thumb: point at the lane a few metres ahead of the car. */
  function thumb(state: DriveState): { x: number; z: number } {
    const { candidate, dx, dz } = lane === undefined ? { candidate: null, dx: 0, dz: 0 } : lane;
    if (candidate === null) return { x: 0, z: 0 };
    const t = (state.x - candidate.fromX) * dx + (state.z - candidate.fromZ) * dz + 9;
    const aimX = candidate.fromX + dx * t - state.x;
    const aimZ = candidate.fromZ + dz * t - state.z;
    const length = Math.hypot(aimX, aimZ) || 1;
    return { x: aimX / length, z: aimZ / length };
  }

  it('pulls out of the space and covers it without entering a parked car', () => {
    let state = parkedAt(car.drawn.x, car.drawn.z, car.drawn.facing);
    const radius = bumpRadiusOf(kind);
    let bumps = 0;
    let fastest = 0;
    for (let t = 0; t < 14 && state.coveredM < 50; t += STEP) {
      const step = stepDriveAmong(
        state,
        stickToDrive(thumb(state), state, false),
        kind,
        STEP,
        world,
      );
      state = step.state;
      if (step.bump !== null) bumps += 1;
      fastest = Math.max(fastest, state.speedMps);
      for (const circle of bodyCircles(state, kind)) {
        for (const box of others) {
          expect(circleHitsBounds(circle.x, circle.z, radius, box)).toBe(false);
        }
      }
    }
    expect(state.coveredM).toBeGreaterThanOrEqual(50);
    expect(bumps).toBe(0);
    expect(onRoad(state.x, state.z, ROADS)).toBe(true);
    /* It got up to a road pace: nothing held it to the kerb crawl. */
    expect(fastest).toBeGreaterThan(DRIVE_FEEL.kerb.crawlMps * 2);
  });

  it('is stopped by the car parked ahead if the thumb just points down the kerb', () => {
    const ahead = others.filter((box) => {
      const cx = (box.minX + box.maxX) / 2 - car.drawn.x;
      const cz = (box.minZ + box.maxZ) / 2 - car.drawn.z;
      const forward = cx * along.x + cz * along.z;
      const side = Math.abs(cx * along.z - cz * along.x);
      return forward > 0 && side < 1;
    });
    /* Only a claim where the generator did park one in the same band. */
    if (ahead.length === 0) return;
    let state = parkedAt(car.drawn.x, car.drawn.z, car.drawn.facing);
    for (let t = 0; t < 30; t += STEP) {
      state = stepDriveAmong(state, stickToDrive(along, state, false), kind, STEP, world).state;
    }
    const radius = bumpRadiusOf(kind);
    for (const circle of bodyCircles(state, kind)) {
      for (const box of ahead)
        expect(circleHitsBounds(circle.x, circle.z, radius, box)).toBe(false);
    }
  });
});

describe('leaving the kerb outside home', () => {
  it('has nothing parked on its nose: straight ahead is a clear start', () => {
    const lent = row([]).at(-1);
    if (lent === undefined) throw new Error('no courtesy car');
    const { x, z, facing } = lent.drawn;
    const parked = parkedVehiclesOf(MARKET_ROW_LAYOUT);
    const ahead = (car: { x: number; z: number }): boolean => {
      const along = (car.x - x) * Math.sin(facing) + (car.z - z) * Math.cos(facing);
      const aside = Math.abs((car.x - x) * Math.cos(facing) - (car.z - z) * Math.sin(facing));
      return along > 0 && along < 10 && aside < 1.5;
    };
    expect(parkedClearOf(parked, [lent.drawn]).filter(ahead)).toHaveLength(0);
  });

  it('changes nothing on the street when he gets in any of his cars, or gets out of it again', () => {
    const home = row([BOUGHT, { ...BOUGHT, id: 'veh-2', kindId: 'pickup' }]);
    const { parked, mine } = streetCars(MARKET_ROW_LAYOUT, home, home, null);
    expect(mine).toHaveLength(3);
    for (const { record } of home) {
      const driving = streetCars(MARKET_ROW_LAYOUT, home, home, record.id);
      expect(driving.parked, `driving ${record.id}`).toEqual(parked);
      expect(driving.mine).toHaveLength(2);
      /* Left forty metres down the Row, behind whatever is parked there. */
      const moved = home.map((pair) =>
        pair.record.id === record.id
          ? { ...pair, drawn: { ...pair.drawn, x: pair.drawn.x - 40 } }
          : pair,
      );
      const out = streetCars(MARKET_ROW_LAYOUT, home, moved, null);
      expect(out.parked, `out of ${record.id}`).toEqual(parked);
      expect(out.mine).toHaveLength(3);
    }
  });
});
