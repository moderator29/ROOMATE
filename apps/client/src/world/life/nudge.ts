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
 *
 * The car the player drives never creeps. Held up, it sounds its horn, and
 * whoever is in front of it hops out of the way to the nearer side, says
 * so, and waits there until it has gone past (`HOP_ASIDE`).
 */

import { HOP_ASIDE as A, NUDGE_REACTION as R, TRAFFIC } from '@roomate/content';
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

/** Somebody stood out of the driven car's way. */
interface Aside {
  t: number;
  /** Where they stood when the horn went, and where they hop to. */
  readonly fromX: number;
  readonly fromZ: number;
  readonly toX: number;
  readonly toZ: number;
  /** Facing the car's side as it goes by. */
  readonly facing: number;
  /** Seconds into the way back to where the crowd has them; null while stood aside. */
  back: number | null;
}

/** Where a point is to a vehicle: along its nose and across it, metres. */
function placedBy(vehicle: CrowdVehicle, x: number, z: number): { along: number; across: number } {
  const fx = Math.sin(vehicle.facing);
  const fz = Math.cos(vehicle.facing);
  const dx = x - vehicle.x;
  const dz = z - vehicle.z;
  return { along: dx * fx + dz * fz, across: dx * fz - dz * fx };
}

/** The hop out of the way of `car`, or null when they are not in it. */
function hopFrom(car: CrowdVehicle, person: CrowdPerson, aheadM = 0): Aside | null {
  const c = TRAFFIC.yieldCorridor;
  const { along, across } = placedBy(car, person.x, person.z);
  const inTheWay = car.width / 2 + c.marginM + c.characterRadiusM;
  const reach = car.length / 2 + TRAFFIC.stopGapM + c.characterRadiusM + c.hornWithinM;
  /* Either end: a car backing up is held by whoever is behind it. */
  if (Math.abs(across) > inTheWay || Math.abs(along) > reach + (along > 0 ? aheadM : 0))
    return null;
  const side = across < 0 ? -1 : 1;
  const move = side * (inTheWay + A.clearM) - across;
  const rx = Math.cos(car.facing);
  const rz = -Math.sin(car.facing);
  return {
    t: 0,
    fromX: person.x,
    fromZ: person.z,
    toX: person.x + rx * move,
    toZ: person.z + rz * move,
    facing: Math.atan2(-rx * side, -rz * side),
    back: null,
  };
}

/** The player's own car, and whether its horn has just gone. */
export interface Driver {
  readonly car: CrowdVehicle;
  readonly horn: boolean;
}

export interface Nudges {
  /** Rewrites `people` in place: whoever is reacting is drawn reacting. */
  step(
    people: CrowdPerson[],
    vehicles: readonly CrowdVehicle[],
    dt: number,
    driver?: Driver | null,
  ): void;
}

export function createNudges(): Nudges {
  const startled = new Map<string, Startle>();
  /** Who has just been nudged, and until when they cannot be again (seconds of `clock`). */
  const rested = new Map<string, number>();
  const drawn = new Map<string, Live>();
  const stoodAside = new Map<string, Aside>();
  let clock = 0;
  /** Seconds left of his turn, since the horn. */
  let turn = 0;

  /** Draw somebody hopping aside, waiting there, and going back to their day. */
  function drawAside(person: CrowdPerson, a: Aside, car: CrowdVehicle | null, dt: number): Live {
    a.t += dt;
    if (a.back === null) {
      const level =
        car !== null &&
        Math.abs(placedBy(car, a.toX, a.toZ).along) < car.length / 2 + TRAFFIC.stopGapM + A.pastM;
      if (a.t >= A.mostSeconds || (a.t >= A.seconds && !level)) a.back = 0;
    } else {
      a.back += dt;
    }
    const live = drawn.get(person.id) ?? { ...person };
    drawn.set(person.id, live);
    Object.assign(live, person);
    const hop = Math.min(1, a.t / A.hopSeconds);
    const over = 1 - (1 - hop) * (1 - hop);
    const k = a.back === null ? 0 : Math.min(1, a.back / R.settleSeconds);
    const home = k * k * (3 - 2 * k);
    const standX = a.fromX + (a.toX - a.fromX) * over;
    const standZ = a.fromZ + (a.toZ - a.fromZ) * over;
    live.x = standX + (person.x - standX) * home;
    live.z = standZ + (person.z - standZ) * home;
    live.floorY = (person.floorY ?? 0) + (hop < 1 ? A.hopUpM * Math.sin(Math.PI * hop) : 0);
    if (a.back === null) {
      live.speed = 0;
      live.facing = a.facing;
      live.activity = 'talking';
      live.reason = null;
      live.talk = {
        id: `aside:${person.id}`,
        members: [person.id],
        line: A.lines[Math.floor(hashUnit(person.id) * A.lines.length)] ?? A.lines[0],
      };
    } else {
      const left = Math.hypot(person.x - standX, person.z - standZ);
      live.speed = left / R.settleSeconds;
      if (left > 0.05) live.facing = Math.atan2(person.x - standX, person.z - standZ);
      live.activity = 'walking';
      delete live.talk;
    }
    return live;
  }

  return {
    step(people, vehicles, dt, driver = null) {
      clock += dt;
      turn = driver === null ? 0 : driver.horn ? A.turnSeconds : Math.max(0, turn - dt);
      for (const [id, a] of stoodAside) {
        if (a.back === null || a.back < R.settleSeconds) continue;
        stoodAside.delete(id);
        drawn.delete(id);
        rested.set(id, clock + R.restSeconds);
      }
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
        let aside = stoodAside.get(person.id) ?? null;
        if (aside === null && driver !== null && turn > 0) {
          aside = hopFrom(driver.car, person, A.turnAheadM);
          if (aside !== null) {
            stoodAside.set(person.id, aside);
            startled.delete(person.id);
          }
        }
        if (aside !== null) {
          people[i] = drawAside(person, aside, driver?.car ?? null, dt);
          continue;
        }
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
