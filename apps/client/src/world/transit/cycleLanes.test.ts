/**
 * The bikes ride the painted cycle bands, under the same lights as the
 * cars: they stop on the painted line on red, queue without touching,
 * get going on green, and a car never stops for a bike keeping its lane
 * beside it.
 */

import { describe, expect, it } from 'vitest';
import { CYCLING, vehicleKind } from '@roomate/content';
import {
  corridorGap,
  createTraffic,
  drivableLanes,
  isStopAspect,
  seedTraffic,
  signalAspect,
  stepTraffic,
  tightestGap,
  trafficJunctions,
} from '@roomate/sim';
import { MARKET_ROW_LAYOUT } from '../marketRow.ts';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { signalNodesOf } from '../road/signalNodes.ts';
import { BIKE_FLEET } from './bikeFleet.ts';
import { cycleLanesOfDistrict, laneOffsetOf, lanesOfDistrict } from './lanes.ts';

const nodes = signalNodesOf(layoutRoads(districtRoadNetwork(MARKET_ROW_LAYOUT)));
const cycleLanes = drivableLanes(cycleLanesOfDistrict(MARKET_ROW_LAYOUT));
const carLanes = drivableLanes(lanesOfDistrict(MARKET_ROW_LAYOUT));

describe('the cycle lanes', () => {
  it('run down the painted cycle band, kerb side of the cars', () => {
    const car = laneOffsetOf(MARKET_ROW_LAYOUT);
    const cycle = laneOffsetOf(MARKET_ROW_LAYOUT, 'cycle');
    expect(car).not.toBeNull();
    expect(cycle).not.toBeNull();
    /* Clear of the widest car's corridor, and short of the parked row. */
    expect((cycle ?? 0) - (car ?? 0)).toBeGreaterThan(2);
    expect(cycle ?? 0).toBeLessThan(4.5);
    expect(cycleLanes.length).toBe(carLanes.length);
  });

  it('meet every signalled junction the cars meet', () => {
    const forBikes = trafficJunctions(cycleLanes, nodes);
    expect(forBikes.map((j) => j.id).sort()).toEqual(nodes.map((n) => n.id).sort());
    for (const junction of forBikes) expect(junction.approaches.length).toBe(4);
  });
});

describe('the bikes on them', () => {
  it('stop on the paint on red, never touch, and keep moving', () => {
    const junctions = trafficJunctions(cycleLanes, nodes);
    const dt = 1 / 20;
    let state = seedTraffic(createTraffic('bikes'), cycleLanes, 8, BIKE_FLEET);
    expect(state.vehicles.length).toBeGreaterThan(CYCLING.maxBikes / 2);
    const start = new Map(state.vehicles.map((v) => [v.id, v.alongM]));
    let held = 0;
    for (let clock = 0; clock < 150; clock += dt) {
      state = stepTraffic(state, cycleLanes, dt, {
        hour: 8,
        clockSeconds: clock + dt,
        signals: nodes,
        fleet: BIKE_FLEET,
      });
      expect(tightestGap(state, cycleLanes)).toBeGreaterThanOrEqual(0);
      for (const bike of state.vehicles) {
        if (bike.speedMps > 0.05) continue;
        const half = vehicleKind(bike.kindId).length / 2;
        for (const junction of junctions) {
          const approach = junction.approaches.find((a) => a.laneId === bike.laneId);
          if (approach === undefined) continue;
          if (!isStopAspect(signalAspect(junction, approach.axis, clock + dt))) continue;
          const nose = bike.alongM + half;
          if (nose > approach.clearAlongM || nose < approach.stopAlongM - 30) continue;
          expect(nose, bike.laneId).toBeLessThanOrEqual(approach.stopAlongM + 0.05);
          if (approach.stopAlongM - nose < 1) held += 1;
        }
      }
    }
    expect(held).toBeGreaterThan(0);
    const moved = state.vehicles.filter((v) => {
      const was = start.get(v.id);
      return was !== undefined && Math.abs(v.alongM - was) > 20;
    });
    expect(moved.length).toBeGreaterThan(state.vehicles.length / 2);
    for (const bike of state.vehicles) {
      expect(bike.speedMps).toBeLessThanOrEqual(CYCLING.speedKph / 3.6 + 1e-6);
    }
  });

  it('do not stop a bus that passes them in their own lane', () => {
    const bus = vehicleKind('city-bus');
    const car = laneOffsetOf(MARKET_ROW_LAYOUT) ?? 0;
    const cycle = laneOffsetOf(MARKET_ROW_LAYOUT, 'cycle') ?? 0;
    const vehicle = { x: 0, z: 0, facing: 0, length: bus.length, width: bus.width, speedMps: 7 };
    const ahead = bus.length / 2 + 2;
    const beside = { x: cycle - car, z: ahead, facing: 0 };
    expect(corridorGap(vehicle, [beside])).toBe(Number.POSITIVE_INFINITY);
    /* One crossing its path is in the way, wherever it is going. */
    expect(corridorGap(vehicle, [{ x: 0, z: ahead, facing: Math.PI / 2 }])).toBeLessThan(5);
    /* Someone on foot beside it, with no lane of their own, still counts. */
    expect(corridorGap(vehicle, [{ x: cycle - car, z: ahead }])).toBeLessThan(5);
  });
});
