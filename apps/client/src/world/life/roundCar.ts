/**
 * Whoever is in front of the car the player is driving steps out of its way.
 *
 * The car stops short of anybody (`yield.ts`), which is right, but on a busy
 * street there was always one more: he sat at the crossing at a walking pace.
 * So everybody on foot in the length of road he is asking for walks to the
 * side they are nearer, at a hurry and never at once, and back when he has gone
 * by. Drawn over the crowd's own places, like the step round the lens
 * (`sidestep.ts`). Somebody seated, or behind a counter, stays.
 */

import { DRIVEN_BERTH, TRAFFIC } from '@roomate/content';
import { corridorReach, type CrowdPerson, type CrowdVehicle } from '@roomate/sim';

export interface AskingCar extends CrowdVehicle {
  /** 1 going forward, -1 backing up, 0 when he is asking for no road at all. */
  readonly way: 1 | -1 | 0;
  readonly speedMps: number;
}

interface Going {
  readonly side: 1 | -1;
  x: number;
  z: number;
  here: boolean;
}

export interface RoundCar {
  /** Moves whoever is in the way, in place in `people`; the people themselves are left as they were. */
  step(people: CrowdPerson[], car: AskingCar | null, dt: number): void;
}

const CLEAR_M =
  TRAFFIC.yieldCorridor.marginM + TRAFFIC.yieldCorridor.characterRadiusM + DRIVEN_BERTH.spareM;

export function createRoundCar(): RoundCar {
  const going = new Map<string, Going>();
  return {
    step(people, car, dt) {
      if (going.size === 0 && (car === null || car.way === 0)) return;
      for (const one of going.values()) one.here = false;
      const way = car?.way ?? 0;
      const fx = car === null ? 0 : Math.sin(car.facing);
      const fz = car === null ? 0 : Math.cos(car.facing);
      const beside = (car?.width ?? 0) / 2 + CLEAR_M;
      const nose = (car?.length ?? 0) / 2;
      /* From before the car would begin to slow for them. */
      const from = Math.max(DRIVEN_BERTH.aheadM, corridorReach(car?.speedMps ?? 0) + 1);
      const most = DRIVEN_BERTH.stepMps * dt;
      people.forEach((person, i) => {
        let one = going.get(person.id);
        const dx = person.x - (car?.x ?? 0);
        const dz = person.z - (car?.z ?? 0);
        const ahead = (dx * fx + dz * fz) * (way === 0 ? 1 : way) - nose;
        const aside = dx * fz - dz * fx;
        const inWay =
          car !== null &&
          (way !== 0 || one !== undefined) &&
          ahead < from &&
          ahead > -2 * nose - DRIVEN_BERTH.behindM &&
          Math.abs(aside) < beside;
        if (one === undefined) {
          if (!inWay || person.activity === 'sitting' || person.id.startsWith('keeper-')) return;
          one = { side: aside < 0 ? -1 : 1, x: 0, z: 0, here: true };
          going.set(person.id, one);
        }
        one.here = true;
        const by = inWay ? one.side * beside - aside : 0;
        const toX = by * fz - one.x;
        const toZ = -by * fx - one.z;
        const far = Math.hypot(toX, toZ);
        const share = far > most ? most / far : 1;
        one.x += toX * share;
        one.z += toZ * share;
        if (!inWay && far <= most) {
          going.delete(person.id);
          return;
        }
        const walking = share < 1;
        people[i] = {
          ...person,
          x: person.x + one.x,
          z: person.z + one.z,
          ...(walking
            ? {
                speed: DRIVEN_BERTH.stepMps,
                activity: 'walking' as const,
                facing: Math.atan2(toX, toZ),
              }
            : {}),
        };
      });
      for (const [id, one] of going) if (!one.here) going.delete(id);
    },
  };
}
