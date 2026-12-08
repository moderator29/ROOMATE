/**
 * The vehicles standing at the kerb, as vehicles.
 *
 * The district generator has always placed parked cars — `docs/TODO.md`:
 * "Parked cars are dressing, not traffic" — and the kit drew each one as a
 * flat box with a smaller box on top. That is the shape the founder circled
 * in `docs/refs/founder/02-street-cars-wrong.png`, and it is furniture lying
 * in the road.
 *
 * So the kit no longer draws them at all. The layout still says where they
 * stand; this turns each of those points into the same `DrawnVehicle` the
 * moving traffic is made of, and `Traffic` writes the two lots into one
 * fleet. One silhouette for every vehicle in the game, parked or driving,
 * and the whole street still costs five draw calls.
 *
 * Deterministic: which model stands where comes from the record's own id, so
 * every device draws the same street without a seed being threaded through.
 */

import { VEHICLE_KINDS, type VehicleKind } from '@roomate/content';
import type { DistrictLayout, DressingRecord } from '@roomate/world';
import type { DrawnVehicle } from './fleet.ts';

/**
 * What is found parked on an ordinary street.
 *
 * The coach belongs to the Loop and the flag car turns up when a raccoon
 * raises a paw: neither is left standing at a kerb. Two-wheelers are out
 * for a different reason — the generator's parking bays are car-sized, and
 * a bicycle lying in the middle of one reads as a mistake rather than as a
 * bicycle. They want a rack, which is its own piece of work.
 */
const PARKED_MIX: readonly VehicleKind[] = VEHICLE_KINDS.filter(
  (kind) => kind.class !== 'service' && kind.wheels === 4,
);

/** A small, stable hash of a string. Same answer on every device, forever. */
function hashOf(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** One parked record, as a vehicle. Null when the mix is somehow empty. */
function parkedVehicle(record: DressingRecord): DrawnVehicle | null {
  const hash = hashOf(record.id);
  const kind = PARKED_MIX[hash % PARKED_MIX.length];
  if (kind === undefined) return null;
  const colour = kind.colours[(hash >>> 8) % kind.colours.length];
  if (colour === undefined) return null;
  return {
    x: record.x,
    z: record.z,
    /*
     * The generator turns a parked car to face along the pavement it stands
     * on. Half of them face the other way, which is what a row of parked
     * cars actually looks like and what stops every bonnet pointing the
     * same way down the Row.
     */
    facing: record.rotationY + ((hash >>> 16) % 2 === 0 ? 0 : Math.PI),
    kindId: kind.id,
    colour,
    /*
     * A parked car is not a car with the wheels indexed to zero. The hub
     * sits where it stopped and the front pair is left a little over
     * towards the kerb, both from the record's own id, so a row of them
     * reads as cars somebody parked rather than as one car stamped out.
     */
    spin: ((hash >>> 4) % 360) * (Math.PI / 180),
    steer: (((hash >>> 12) % 7) - 3) * 0.055,
  };
}

/** Every parked vehicle in a district, ready to be written into the fleet. */
export function parkedVehiclesOf(layout: DistrictLayout): readonly DrawnVehicle[] {
  const out: DrawnVehicle[] = [];
  for (const record of layout.dressing) {
    if (record.kind !== 'car') continue;
    const vehicle = parkedVehicle(record);
    if (vehicle !== null) out.push(vehicle);
  }
  return out;
}
