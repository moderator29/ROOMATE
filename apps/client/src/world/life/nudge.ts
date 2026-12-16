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

/** Whether somebody stands just in front of a vehicle's bumper. */
function atBumper(person: CrowdPerson, vehicle: CrowdVehicle): boolean {
  const fx = Math.sin(vehicle.facing);
  const fz = Math.cos(vehicle.facing);
  const dx = person.x - vehicle.x;
  const dz = person.z - vehicle.z;
  const along = dx * fx + dz * fz - vehicle.length / 2;
  const across = Math.abs(dx * fz - dz * fx);
  return along > -0.1 && along < R.bumperM && across < vehicle.width / 2;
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

      for (let i = 0; i < people.length; i += 1) {
        const person = people[i];
        if (person === undefined || person.activity === 'sitting') continue;
        let s = startled.get(person.id);
        if (s === undefined) {
          if (rested.has(person.id)) continue;
          const car = vehicles.find((vehicle) => atBumper(person, vehicle));
          if (car === undefined) continue;
          const ax = Math.sin(car.facing);
          const az = Math.cos(car.facing);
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
