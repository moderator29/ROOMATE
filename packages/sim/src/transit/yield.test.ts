/**
 * No vehicle ever passes through a character (DECISIONS 92611891): the
 * corridor, the wait and the horn, and a van on a real lane stopping short
 * of a raccoon stood in the road and never overlapping her.
 */

import { describe, expect, it } from 'vitest';
import { TRAFFIC, vehicleKind } from '@roomate/content';
import {
  createTraffic,
  seedTraffic,
  stepTraffic,
  trafficLane,
  vehiclePose,
  type TrafficLane,
  type TrafficState,
  type TrafficVehicle,
} from './traffic.js';
import {
  NOT_WAITING,
  corridorGap,
  vehicleGap,
  corridorReach,
  speedForGap,
  stepYieldWait,
  footprintBounds,
  stopShort,
  withVehicles,
  type CorridorVehicle,
} from './yield.js';
import { stepDrive, type DriveState } from './driving.js';
import { stepMovement } from '../core/movement.js';
import { MOVEMENT } from '@roomate/content';

const VAN: CorridorVehicle = { x: 0, z: 0, facing: 0, length: 5, width: 2, speedMps: 8 };
const C = TRAFFIC.yieldCorridor;

describe('the corridor ahead of a vehicle', () => {
  it('sees a character straight ahead, nose to body', () => {
    const gap = corridorGap(VAN, [{ x: 0, z: 10 }]);
    expect(gap).toBeCloseTo(10 - 2.5 - C.characterRadiusM);
  });

  it('reaches further the faster it goes', () => {
    expect(corridorReach(12)).toBeGreaterThan(corridorReach(2));
    const far = { x: 0, z: 2.5 + corridorReach(2) + 3 };
    expect(corridorGap({ ...VAN, speedMps: 2 }, [far])).toBe(Number.POSITIVE_INFINITY);
    expect(corridorGap({ ...VAN, speedMps: 12 }, [far])).toBeLessThan(Number.POSITIVE_INFINITY);
  });

  it('is its own width plus a margin, no wider', () => {
    const edge = 1 + C.marginM + C.characterRadiusM;
    expect(corridorGap(VAN, [{ x: edge - 0.05, z: 8 }])).toBeLessThan(Infinity);
    expect(corridorGap(VAN, [{ x: edge + 0.05, z: 8 }])).toBe(Number.POSITIVE_INFINITY);
  });

  it('ignores what is behind, and looks behind when reversing', () => {
    expect(corridorGap(VAN, [{ x: 0, z: -8 }])).toBe(Number.POSITIVE_INFINITY);
    expect(corridorGap({ ...VAN, speedMps: -1 }, [{ x: 0, z: -8 }])).toBeLessThan(Infinity);
  });

  it('ignores somebody stood beside the doors, but not one touching the body', () => {
    expect(corridorGap(VAN, [{ x: 1 + C.characterRadiusM + 0.2, z: 0.5 }])).toBe(
      Number.POSITIVE_INFINITY,
    );
    expect(corridorGap(VAN, [{ x: 1 + C.characterRadiusM - 0.1, z: 0.5 }])).toBe(0);
  });

  it('turns with the vehicle', () => {
    const east = { ...VAN, facing: Math.PI / 2 };
    expect(corridorGap(east, [{ x: 9, z: 0 }])).toBeLessThan(Infinity);
    expect(corridorGap(east, [{ x: 0, z: 9 }])).toBe(Number.POSITIVE_INFINITY);
  });

  it('is zero when somebody is already against the nose', () => {
    expect(corridorGap(VAN, [{ x: 0, z: 2.6 }])).toBe(0);
  });
});

describe('waiting for a character', () => {
  it('sounds the horn once, after the wait, and resets when clear', () => {
    let wait = NOT_WAITING;
    let horns = 0;
    for (let t = 0; t < 5; t += 0.1) {
      const step = stepYieldWait(wait, true, 0.1);
      wait = step.wait;
      if (step.horn) {
        horns += 1;
        expect(wait.blockedSeconds).toBeGreaterThanOrEqual(C.hornAfterSeconds);
        expect(wait.blockedSeconds).toBeLessThan(C.hornAfterSeconds + 0.11);
      }
    }
    expect(horns).toBe(1);
    expect(stepYieldWait(wait, false, 0.1).wait).toEqual(NOT_WAITING);
  });

  it('brakes on a curve that stops in the room left', () => {
    expect(speedForGap(1, 1.6, 5)).toBe(0);
    const v = speedForGap(11.6, 1.6, 5);
    expect((v * v) / (2 * 5)).toBeCloseTo(10);
  });
});

describe('a van and a raccoon in the road', () => {
  const lane = trafficLane('row-east', { x: -120, z: 2.6 }, { x: 120, z: 2.6 });
  const van = vehicleKind('van');
  const raccoon = { x: 0, z: 2.6 };

  function start(speedMps: number, alongM: number): TrafficState {
    return {
      ...createTraffic(7),
      nextId: 2,
      vehicles: [
        {
          id: 1,
          laneId: lane.id,
          alongM,
          speedMps,
          kindId: 'van',
          colour: '#ffffff',
          holdSeconds: 0,
        },
      ],
    };
  }

  it('stops short at full speed and never overlaps her, then honks and waits', () => {
    let state = start(12, 120 - 30);
    let closest = Number.POSITIVE_INFINITY;
    let honks = 0;
    for (let t = 0; t < 12; t += 1 / 30) {
      state = stepTraffic(state, [lane], 1 / 30, { hour: 3, walkers: [raccoon] });
      honks += state.honks?.length ?? 0;
      const one = state.vehicles.find((v) => v.id === 1);
      if (one === undefined) continue;
      const pose = vehiclePose(lane, one);
      const nose = Math.abs(raccoon.x - pose.x) - van.length / 2;
      closest = Math.min(closest, nose);
    }
    expect(closest).toBeGreaterThan(C.characterRadiusM);
    expect(honks).toBe(1);
  });

  it('moves on once she has gone', () => {
    let state = start(0, 120 - 8);
    for (let t = 0; t < 3; t += 1 / 30) {
      state = stepTraffic(state, [lane], 1 / 30, { hour: 3, walkers: [raccoon] });
    }
    const held = state.vehicles.find((v) => v.id === 1)?.alongM ?? 0;
    for (let t = 0; t < 4; t += 1 / 30) {
      state = stepTraffic(state, [lane], 1 / 30, { hour: 3, walkers: [] });
    }
    const after = state.vehicles.find((v) => v.id === 1)?.alongM ?? 0;
    expect(after).toBeGreaterThan(held + 2);
  });
});

describe('the driven car and a raccoon in the road', () => {
  it('stops short with the throttle held flat out, and never overlaps her', () => {
    const kind = vehicleKind('hatchback');
    const raccoon = { x: 0, z: 40 };
    let car: DriveState = { x: 0, z: 0, facing: 0, speedMps: 0, steer: 0, coveredM: 0 };
    let closest = Number.POSITIVE_INFINITY;
    for (let i = 0; i < 60 * 12; i += 1) {
      const asked = stepDrive(car, { throttle: 1, steer: 0, brake: false }, kind, 1 / 60);
      const gap = corridorGap(
        {
          x: car.x,
          z: car.z,
          facing: car.facing,
          length: kind.length,
          width: kind.width,
          speedMps: asked.speedMps,
        },
        [raccoon],
      );
      car = stopShort(car, asked, gap);
      closest = Math.min(closest, raccoon.z - (car.z + kind.length / 2));
    }
    expect(closest).toBeGreaterThan(C.characterRadiusM);
    expect(car.speedMps).toBeLessThan(0.5);
  });

  it('lets the car past once nobody is ahead', () => {
    const from = { x: 0, z: 0, speedMps: 5, coveredM: 0 };
    const to = { x: 0, z: 0.1, speedMps: 5, coveredM: 0.1 };
    expect(stopShort(from, to, Number.POSITIVE_INFINITY)).toBe(to);
  });
});

describe('the overlap invariant (CI-06)', () => {
  /* A small grid: two streets each way, both directions, crossing at four junctions. */
  const lanes = [
    trafficLane('e1', { x: -80, z: -10 }, { x: 80, z: -10 }),
    trafficLane('w1', { x: 80, z: -6.8 }, { x: -80, z: -6.8 }),
    trafficLane('e2', { x: -80, z: 20 }, { x: 80, z: 20 }),
    trafficLane('n1', { x: -20, z: -80 }, { x: -20, z: 80 }),
    trafficLane('s1', { x: -16.8, z: 80 }, { x: -16.8, z: -80 }),
    trafficLane('n2', { x: 30, z: -80 }, { x: 30, z: 80 }),
  ];
  /* Raccoons stood in lanes, in junctions, at a lane's edge and beside a nose. */
  const walkers = [
    { x: 0, z: -10 },
    { x: -20, z: -10 },
    { x: 30, z: 20.9 },
    { x: -16.8, z: 40 },
    { x: 50, z: -7.6 },
    { x: 30, z: 0.5 },
  ];

  function overlaps(
    lane: TrafficLane,
    vehicle: TrafficVehicle,
    at: { x: number; z: number },
  ): boolean {
    const kind = vehicleKind(vehicle.kindId);
    const pose = vehiclePose(lane, vehicle);
    const fx = Math.sin(pose.facing);
    const fz = Math.cos(pose.facing);
    const dx = at.x - pose.x;
    const dz = at.z - pose.z;
    const body = 0.3;
    return (
      Math.abs(dx * fx + dz * fz) < kind.length / 2 + body &&
      Math.abs(dx * fz - dz * fx) < kind.width / 2 + body
    );
  }

  /* Two minutes of traffic, every vehicle against every walker: seconds alone, far more under the full suite. */
  it(
    'never lets a moving vehicle close on to anyone stood in the road',
    { timeout: 60_000 },
    () => {
      const byId = new Map(lanes.map((lane) => [lane.id, lane]));
      let state = seedTraffic(createTraffic('overlap'), lanes, 8.5);
      const touching = (s: TrafficState): Set<string> => {
        const out = new Set<string>();
        for (const vehicle of s.vehicles) {
          const lane = byId.get(vehicle.laneId);
          if (lane === undefined) continue;
          walkers.forEach((walker, i) => {
            if (overlaps(lane, vehicle, walker)) out.add(`${vehicle.id}:${i}`);
          });
        }
        return out;
      };
      let before = touching(state);
      let moved = 0;
      for (let step = 0; step < 30 * 120; step += 1) {
        const was = new Map(state.vehicles.map((v) => [v.id, v.alongM]));
        state = stepTraffic(state, lanes, 1 / 30, { hour: 8.5, walkers });
        const now = touching(state);
        for (const key of now) {
          const id = Number(key.split(':')[0]);
          /* Only a vehicle that moved into someone breaks it; one that came on
           to the road where they stood has not moved through them. */
          if (was.has(id) && !before.has(key)) {
            expect.fail(`vehicle ${id} closed on to walker ${key.split(':')[1]} at step ${step}`);
          }
        }
        for (const vehicle of state.vehicles) {
          const from = was.get(vehicle.id);
          if (from !== undefined && from !== vehicle.alongM) moved += 1;
        }
        before = now;
      }
      /* And the road did not simply seize up to pass. */
      expect(moved).toBeGreaterThan(1000);
    },
  );
});

describe('walking into a vehicle', () => {
  const arena = { minX: -50, maxX: 50, minZ: -50, maxZ: 50 };
  const van = vehicleKind('van');
  const box = footprintBounds(0, 0, 0, van.length, van.width);

  it('is a box the size of the body, turned with it', () => {
    expect(box.maxZ - box.minZ).toBeCloseTo(van.length);
    expect(box.maxX - box.minX).toBeCloseTo(van.width);
    const across = footprintBounds(0, 0, Math.PI / 2, van.length, van.width);
    expect(across.maxX - across.minX).toBeCloseTo(van.length);
  });

  it('stops a raccoon walking at the side of a van', () => {
    let me = { x: -4, z: 0, facing: Math.PI / 2, speed: 0 };
    for (let i = 0; i < 120; i += 1) {
      const walls = withVehicles({ boxes: [], arena }, [box], me.x, me.z, MOVEMENT.radius, 3);
      me = stepMovement(me, { x: 1, z: 0, run: true }, 1 / 30, walls);
    }
    expect(me.x).toBeLessThan(box.minX);
  });

  it('is still solid to one it has brushed against, who can step away', () => {
    const start = { x: box.minX - MOVEMENT.radius + 0.02, z: 0, facing: Math.PI / 2, speed: 0 };
    const walk = (x: number): number => {
      let me = start;
      for (let i = 0; i < 60; i += 1) {
        const walls = withVehicles({ boxes: [], arena }, [box], me.x, me.z, MOVEMENT.radius, 3);
        me = stepMovement(me, { x, z: 0, run: true }, 1 / 30, walls);
      }
      return me.x;
    };
    expect(walk(1)).toBeLessThan(box.minX);
    expect(walk(-1)).toBeLessThan(start.x - 1);
  });

  it('never traps one the van came on to the road over', () => {
    const walls = withVehicles({ boxes: [], arena }, [box], 0, 0, MOVEMENT.radius, 3);
    expect(walls.boxes).toHaveLength(0);
  });
});

describe('a car in front of the car he drives', () => {
  const me = { x: 0, z: 0, facing: 0, length: 4, width: 1.8, speedMps: 3 };
  const at = (x: number, z: number) => ({ minX: x - 1, maxX: x + 1, minZ: z - 2, maxZ: z + 2 });

  it('is as far off as its bumper is from his', () => {
    expect(vehicleGap(me, [at(0, 7)])).toBeCloseTo(3);
    expect(vehicleGap({ ...me, facing: Math.PI / 2 }, [at(7, 0)])).toBeCloseTo(4);
    expect(vehicleGap({ ...me, speedMps: -1 }, [at(0, -7)])).toBeCloseTo(3);
    expect(vehicleGap(me, [at(0, 3.5)])).toBe(0);
  });

  it('is not in the way beside him, behind him or in the next lane', () => {
    expect(vehicleGap(me, [at(2, 0.5), at(0, -7), at(3, 6)])).toBe(Number.POSITIVE_INFINITY);
  });
});
