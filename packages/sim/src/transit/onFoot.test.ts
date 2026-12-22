/**
 * Somebody on foot in live traffic: crossing, dawdling, walking up the lane
 * at a car, leaning on its side. No body is ever inside a vehicle, and
 * nobody is ever stuck beside one.
 */
import { describe, expect, it } from 'vitest';
import { MOVEMENT, vehicleKind } from '@roomate/content';
import { createRng, nextRandom } from '../core/rng.js';
import { stepMovement, type MoverState } from '../core/movement.js';
import {
  clearOfFeet,
  createTraffic,
  seedTraffic,
  stepTraffic,
  trafficLane,
  vehiclePose,
} from './traffic.js';
import { footprintBounds, withVehicles } from './yield.js';

const LANES = [
  trafficLane('east', { x: -80, z: -2.6 }, { x: 80, z: -2.6 }),
  trafficLane('west', { x: 80, z: 2.6 }, { x: -80, z: 2.6 }),
  trafficLane('south', { x: 22.6, z: -80 }, { x: 22.6, z: 80 }),
  trafficLane('north', { x: 17.4, z: 80 }, { x: 17.4, z: -80 }),
];
const BY_ID = new Map(LANES.map((lane) => [lane.id, lane]));
const ARENA = { minX: -40, maxX: 40, minZ: -9, maxZ: 9 };
const FPS = 30;

/** The ways of walking tried, each a new heading every couple of seconds. */
const HABITS = {
  wanders: (roll: number) => roll * Math.PI * 2,
  crosses: (roll: number) => (roll < 0.5 ? 0 : Math.PI),
  'walks up the lane': (roll: number) => (roll < 0.5 ? Math.PI / 2 : -Math.PI / 2),
} as const;

describe('on foot in the road', () => {
  it.each(Object.entries(HABITS))(
    'somebody who %s is never inside a vehicle, and never stuck',
    { timeout: 60_000 },
    (name, heading) => {
      let rng = createRng(11);
      const starts = [-30, -12, 0, 12, 20, 30].map((x, i): MoverState => ({
        x,
        z: i % 2 === 0 ? -2.6 : 2.6,
        facing: 0,
        speed: 0,
      }));
      let people = starts;
      let headings = people.map(() => 0);
      let traffic = seedTraffic(createTraffic(name), LANES, 8.5, undefined, people);
      let deepest = 0;
      const stuckFor = people.map(() => 0);
      let longestStuck = 0;
      for (let step = 0; step < FPS * 180; step += 1) {
        if (step % (FPS * 2) === 0) {
          headings = people.map(() => {
            const roll = nextRandom(rng);
            rng = roll.state;
            return heading(roll.value);
          });
        }
        traffic = stepTraffic(traffic, LANES, 1 / FPS, { hour: 8.5, walkers: people });
        const boxes = traffic.vehicles.flatMap((vehicle) => {
          const lane = BY_ID.get(vehicle.laneId);
          if (lane === undefined) return [];
          const pose = vehiclePose(lane, vehicle);
          const kind = vehicleKind(vehicle.kindId);
          return [footprintBounds(pose.x, pose.z, pose.facing, kind.length, kind.width)];
        });
        people = people.map((me, i) => {
          const walls = withVehicles(
            { boxes: [], arena: ARENA },
            boxes,
            me.x,
            me.z,
            MOVEMENT.radius,
            3,
          );
          const at = headings[i] ?? 0;
          return stepMovement(
            me,
            { x: Math.sin(at), z: Math.cos(at), run: i % 2 === 1 },
            1 / FPS,
            walls,
          );
        });
        for (const [i, me] of people.entries()) {
          for (const box of boxes) {
            const outX = Math.max(box.minX - me.x, 0, me.x - box.maxX);
            const outZ = Math.max(box.minZ - me.z, 0, me.z - box.maxZ);
            const depth = -Math.hypot(outX, outZ);
            deepest = Math.max(deepest, depth + MOVEMENT.radius);
          }
          const pinned = [0, 1, 2, 3, 4, 5, 6, 7].every((turn) => {
            const walls = withVehicles(
              { boxes: [], arena: ARENA },
              boxes,
              me.x,
              me.z,
              MOVEMENT.radius,
              3,
            );
            const a = (turn * Math.PI) / 4;
            const to = stepMovement(
              { ...me, facing: a, speed: MOVEMENT.walkSpeed },
              { x: Math.sin(a), z: Math.cos(a), run: false },
              1 / FPS,
              walls,
            );
            return Math.hypot(to.x - me.x, to.z - me.z) < 0.005;
          });
          stuckFor[i] = pinned ? (stuckFor[i] ?? 0) + 1 : 0;
          longestStuck = Math.max(longestStuck, stuckFor[i] ?? 0);
        }
      }
      expect(deepest).toBeLessThan(0.02);
      /* A quarter of a second is a body changing its mind; longer is a trap. */
      expect(longestStuck).toBeLessThan(FPS / 4);
    },
  );

  it('puts no vehicle on the road on top of somebody standing there', () => {
    const crowd = Array.from({ length: 65 }, (_, i) => ({ x: -80 + i * 2.5, z: -2.6 }));
    const road = seedTraffic(createTraffic('full'), LANES, 8.5, undefined, crowd);
    expect(road.vehicles.some((vehicle) => vehicle.laneId === 'west')).toBe(true);
    expect(road.vehicles.filter((vehicle) => vehicle.laneId === 'east')).toEqual([]);
  });

  it('takes away one that was put down before anybody was known to be there', () => {
    const road = seedTraffic(createTraffic('early'), LANES, 8.5);
    const [first] = road.vehicles;
    const lane = first === undefined ? undefined : BY_ID.get(first.laneId);
    if (first === undefined || lane === undefined) throw new Error('No traffic to test.');
    const under = vehiclePose(lane, first);
    const cleared = clearOfFeet(road, LANES, [{ x: under.x, z: under.z }]);
    expect(cleared.vehicles).toEqual(road.vehicles.slice(1));
    expect(clearOfFeet(road, LANES, [])).toBe(road);
  });
});
