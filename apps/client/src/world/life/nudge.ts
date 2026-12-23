/**
 * Being nudged (the founder, 16 December, from his reference clips: a car
 * gently bumping somebody, who hops back and gestures). An impatient driver
 * creeps up to a hand's width of somebody crossing (`TRAFFIC.nudge`); the
 * person in front of the bumper hops back, turns on the car, and gives it a
 * piece of their mind with both hands, then gets on with their day.
 *
 * Comic, never violent: the car never touches, and the reaction is a hop
 * and a telling-off. Drawn over whatever the crowd put there, for a couple
 * of seconds, then eased back; the crowd's own sim is not changed.
 */

import { NUDGE_REACTION as R } from '@roomate/content';
import type { CrowdPerson, CrowdVehicle } from '@roomate/sim';
import { hashUnit } from './crowdCasting.ts';

interface Startle {
  /** Seconds since the bumper came up. */
  t: number;
  /** The way the car points: they hop this way, away from it. */
  readonly ax: number;
  readonly az: number;
  /** Facing the car. */
  readonly facing: number;
  /** Where they were stood when it came up: they stand their ground here. */
  readonly x: number;
  readonly z: number;
}

type Live = { -readonly [K in keyof CrowdPerson]: CrowdPerson[K] };

/** How many numbers a vehicle takes in the flat list below. */
const STRIDE = 7;

/**
 * The patch of road in front of each vehicle's bumper, as plain numbers one
 * after another: middle x and z, the way it points as x and z, half its
 * length and width, and how far from its middle, along x or z, anybody in
 * the patch can be. Everybody is asked about every vehicle every frame, and
 * numbers read off objects that often are litter to be swept up.
 */
function writeBumpers(
  vehicles: readonly CrowdVehicle[],
  into: Float64Array<ArrayBuffer>,
): Float64Array<ArrayBuffer> {
  const out =
    into.length >= vehicles.length * STRIDE ? into : new Float64Array(vehicles.length * 2 * STRIDE);
  vehicles.forEach((vehicle, i) => {
    const halfLength = vehicle.length / 2;
    const halfWidth = vehicle.width / 2;
    out[i * STRIDE] = vehicle.x;
    out[i * STRIDE + 1] = vehicle.z;
    out[i * STRIDE + 2] = Math.sin(vehicle.facing);
    out[i * STRIDE + 3] = Math.cos(vehicle.facing);
    out[i * STRIDE + 4] = halfLength;
    out[i * STRIDE + 5] = halfWidth;
    out[i * STRIDE + 6] = halfLength + R.bumperM + halfWidth;
  });
  return out;
}

/** Which vehicle somebody standing here is just in front of, or -1. Most are passed over at once. */
function bumperAt(bumpers: Float64Array, count: number, x: number, z: number): number {
  for (let i = 0; i < count; i += 1) {
    const at = i * STRIDE;
    const dx = x - (bumpers[at] ?? 0);
    const dz = z - (bumpers[at + 1] ?? 0);
    const reach = bumpers[at + 6] ?? 0;
    if (Math.abs(dx) > reach || Math.abs(dz) > reach) continue;
    const fx = bumpers[at + 2] ?? 0;
    const fz = bumpers[at + 3] ?? 0;
    const along = dx * fx + dz * fz - (bumpers[at + 4] ?? 0);
    if (along <= -0.1 || along >= R.bumperM) continue;
    if (Math.abs(dx * fz - dz * fx) < (bumpers[at + 5] ?? 0)) return i;
  }
  return -1;
}

export interface Nudges {
  /** Rewrites `people` in place: whoever is reacting is drawn reacting. */
  step(people: CrowdPerson[], vehicles: readonly CrowdVehicle[], dt: number): void;
}

export function createNudges(): Nudges {
  const startled = new Map<string, Startle>();
  /** Who has just been nudged, and until when they cannot be again (seconds of `clock`). */
  const rested = new Map<string, number>();
  const drawn = new Map<string, Live>();
  let bumpers = new Float64Array(0);
  let clock = 0;

  return {
    step(people, vehicles, dt) {
      clock += dt;
      for (const [id, s] of startled) {
        s.t += dt;
        if (s.t >= R.seconds) {
          startled.delete(id);
          drawn.delete(id);
          rested.set(id, clock + R.restSeconds);
        }
      }
      for (const [id, until] of rested) if (clock >= until) rested.delete(id);

      bumpers = writeBumpers(vehicles, bumpers);

      for (let i = 0; i < people.length; i += 1) {
        const person = people[i];
        if (person === undefined || person.activity === 'sitting') continue;
        let s = startled.get(person.id);
        if (s === undefined) {
          if (rested.has(person.id)) continue;
          const car = bumperAt(bumpers, vehicles.length, person.x, person.z);
          if (car < 0) continue;
          const ax = bumpers[car * STRIDE + 2] ?? 0;
          const az = bumpers[car * STRIDE + 3] ?? 0;
          s = { t: 0, ax, az, facing: Math.atan2(-ax, -az), x: person.x, z: person.z };
          startled.set(person.id, s);
        }
        /* The hop: back and up at once, then stood their ground, then on their way. */
        const hop = Math.min(1, s.t / R.hopSeconds);
        const away = R.hopBackM * (1 - (1 - hop) * (1 - hop));
        const lift = s.t < R.hopSeconds ? R.hopUpM * Math.sin(Math.PI * hop) : 0;
        const settle = Math.max(0, (s.t - (R.seconds - R.settleSeconds)) / R.settleSeconds);
        const standX = s.x + s.ax * away;
        const standZ = s.z + s.az * away;
        const k = settle * settle * (3 - 2 * settle);
        let live = drawn.get(person.id);
        if (live === undefined) {
          live = { ...person };
          drawn.set(person.id, live);
        }
        Object.assign(live, person);
        live.x = standX + (person.x - standX) * k;
        live.z = standZ + (person.z - standZ) * k;
        live.floorY = (person.floorY ?? 0) + lift;
        live.speed = 0;
        if (settle > 0) {
          /* Catching up with where the day had got to: a quick few steps. */
          const left = Math.hypot(person.x - standX, person.z - standZ);
          live.speed = left / R.settleSeconds;
          if (left > 0.05) live.facing = Math.atan2(person.x - standX, person.z - standZ);
          live.activity = 'walking';
          delete live.talk;
        } else {
          /* Telling the car off: facing it, hands going (`talk` on their own). */
          live.facing = s.facing;
          live.activity = 'talking';
          live.reason = null;
          live.talk = {
            id: `nudged:${person.id}`,
            members: [person.id],
            line: R.lines[Math.floor(hashUnit(person.id) * R.lines.length)] ?? R.lines[0],
          };
        }
        people[i] = live;
      }
    },
  };
}
