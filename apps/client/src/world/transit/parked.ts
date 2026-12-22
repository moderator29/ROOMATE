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

import { COURTESY_CAR, OWNED_KERB, VEHICLE_KINDS, type VehicleKind } from '@roomate/content';
import { kerbSpots, type DistrictLayout, type DressingRecord } from '@roomate/world';
import type { OwnedVehicle, TrafficLane } from '@roomate/sim';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { lanesOfDistrict } from './lanes.ts';

/**
 * The delivery van stands in a loading bay and nowhere else (MKT-050): the
 * generator marks the bay's record, and every other kerb draws from the mix.
 */
const DELIVERY_VAN = 'delivery';
/** Vans of any kind stand in bays, not in the general kerb mix. */
const VANS: readonly string[] = ['van', 'delivery'];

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
  (kind) => kind.class !== 'service' && kind.wheels === 4 && !VANS.includes(kind.id),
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

/**
 * The heading of the traffic lane nearest a kerb point, which is the lane on
 * that side of the road. The record's own heading, if there are no lanes.
 */
function withTraffic(record: DressingRecord, lanes: readonly TrafficLane[]): number {
  let best: TrafficLane | null = null;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const lane of lanes) {
    if (lane.length <= 0) continue;
    const dirX = (lane.toX - lane.fromX) / lane.length;
    const dirZ = (lane.toZ - lane.fromZ) / lane.length;
    const along = (record.x - lane.fromX) * dirX + (record.z - lane.fromZ) * dirZ;
    if (along < -4 || along > lane.length + 4) continue;
    const across = Math.abs((record.x - lane.fromX) * -dirZ + (record.z - lane.fromZ) * dirX);
    if (across < bestDistance) {
      bestDistance = across;
      best = lane;
    }
  }
  if (best === null) return record.rotationY;
  return Math.atan2(best.toX - best.fromX, best.toZ - best.fromZ);
}

/** One parked record, as a vehicle. Null when the mix is somehow empty. */
function parkedVehicle(record: DressingRecord, lanes: readonly TrafficLane[]): DrawnVehicle | null {
  const hash = hashOf(record.id);
  const kind =
    record.bay === 'loading'
      ? VEHICLE_KINDS.find((entry) => entry.id === DELIVERY_VAN)
      : PARKED_MIX[hash % PARKED_MIX.length];
  if (kind === undefined) return null;
  const colour = kind.colours[(hash >>> 8) % kind.colours.length];
  if (colour === undefined) return null;
  return {
    x: record.x,
    z: record.z,
    /*
     * A parked car faces the way the traffic beside it runs, as cars parked
     * on a street keeping right do: a neat row, every bonnet one way on one
     * side of the road (the founder's "organized neat street").
     */
    facing: withTraffic(record, lanes),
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

/**
 * A colour the cars either side are not wearing. Three white cars in a row
 * read as one car copied (wave 54), so a car that would match its neighbour
 * steps on through its own kind's colours, then through the street palette.
 */
function unlike(vehicle: DrawnVehicle, previous: readonly string[]): DrawnVehicle {
  if (!previous.includes(vehicle.colour)) return vehicle;
  const kind = VEHICLE_KINDS.find((entry) => entry.id === vehicle.kindId);
  const choices = [...(kind?.colours ?? []), ...STREET_COLOURS];
  const start = choices.indexOf(vehicle.colour);
  for (let k = 1; k <= choices.length; k += 1) {
    const colour = choices[(start + k) % choices.length];
    if (colour !== undefined && !previous.includes(colour)) return { ...vehicle, colour };
  }
  return vehicle;
}

/** Everyday paint, for when a kind's own list runs out of difference. */
const STREET_COLOURS: readonly string[] = [
  '#8a2b2b',
  '#2f4a66',
  '#c9a046',
  '#4a5a3c',
  '#6b6f74',
  '#e3e3de',
  '#1f2328',
];

/** Every parked vehicle in a district, ready to be written into the fleet. */
export function parkedVehiclesOf(layout: DistrictLayout): readonly DrawnVehicle[] {
  const out: DrawnVehicle[] = [];
  const lanes = lanesOfDistrict(layout);
  const previous: string[] = [];
  for (const record of layout.dressing) {
    if (record.kind !== 'car') continue;
    const vehicle = parkedVehicle(record, lanes);
    if (vehicle === null) continue;
    const painted = unlike(vehicle, previous);
    out.push(painted);
    previous.push(painted.colour);
    if (previous.length > 2) previous.shift();
  }
  return out;
}

/** A garage record and the vehicle the street drew for it, as one pair. */
export interface KerbVehicle {
  readonly record: OwnedVehicle;
  readonly drawn: DrawnVehicle;
}

/**
 * The vehicles this player owns, standing at the kerb outside their door.
 *
 * `docs/VEHICLE-CONTRACT.md` §8: a bought vehicle stands at the kerb outside
 * Number 14, and the garage record is the truth. So the record is what this
 * reads — the order the vehicles were bought in, the colour each was bought
 * in, nearest the door first — and `kerbSpots` works out the places from the
 * street itself. A vehicle standing still is not a vehicle with its wheels
 * at zero: each is left where its own id says it stopped, exactly as a
 * dressing car is, so the row outside the door reads like cars somebody
 * parked.
 *
 * The record is kept beside the drawing because walking up to your own car
 * and getting into it needs both halves: the pose, so the door can be
 * found, and the record, so what is driven away is
 * the vehicle the garage says you own. They are worked out together here
 * rather than twice, because a drawing and a record that disagree about
 * which car is nearest the door is a player getting into the wrong one.
 */
export function ownedKerbVehicles(
  layout: DistrictLayout,
  landmarkId: string,
  owned: readonly OwnedVehicle[],
): readonly KerbVehicle[] {
  const spots = kerbSpots(layout, landmarkId, owned.length);
  const out: KerbVehicle[] = [];
  owned.forEach((vehicle, index) => {
    const spot = spots[index];
    if (spot === undefined) return;
    const hash = hashOf(vehicle.id);
    out.push({
      record: vehicle,
      drawn: {
        x: spot.x,
        z: spot.z,
        facing: spot.facing,
        kindId: vehicle.kindId,
        colour: vehicle.colour,
        spin: ((hash >>> 4) % 360) * (Math.PI / 180),
        steer: (((hash >>> 12) % 7) - 3) * 0.055,
        sunroof: vehicle.id === COURTESY_CAR.id,
      },
    });
  });
  return out;
}

/**
 * The street's own parked cars, with the player's own places left free.
 *
 * Without this a bought vehicle shares its space with whatever the generator
 * parked there, and two cars in one bay is the kind of thing the founder
 * circled in `docs/refs/founder/02-street-cars-wrong.png`. The dressing
 * gives way: it is scenery, and the player's car is not.
 *
 * The bay in front of his nose is left free as well. With a pickup standing
 * there the first push on the stick went straight into its tail.
 */
export function parkedClearOf(
  parked: readonly DrawnVehicle[],
  mine: readonly DrawnVehicle[],
): readonly DrawnVehicle[] {
  if (mine.length === 0) return parked;
  return parked.filter((car) =>
    mine.every((ours) => {
      const dx = car.x - ours.x;
      const dz = car.z - ours.z;
      if (Math.hypot(dx, dz) <= OWNED_KERB.takenM) return false;
      const ahead = dx * Math.sin(ours.facing) + dz * Math.cos(ours.facing);
      const aside = Math.abs(dx * Math.cos(ours.facing) - dz * Math.sin(ours.facing));
      return ahead <= 0 || ahead > OWNED_KERB.aheadM || aside > OWNED_KERB.asideM;
    }),
  );
}

/**
 * The cars standing on the street: the generator's own, and the player's that
 * he is not driving.
 *
 * The generator's keep clear of his places in the row (`home`), whichever of
 * his cars is out. Clearing round the cars still at the kerb instead put a van
 * back in the bay ahead the moment he took the seat, on his own nose.
 */
export function streetCars(
  layout: DistrictLayout,
  home: readonly KerbVehicle[],
  kerb: readonly KerbVehicle[],
  ridden: string | null,
): { readonly parked: readonly DrawnVehicle[]; readonly mine: readonly DrawnVehicle[] } {
  return {
    parked: parkedClearOf(
      parkedVehiclesOf(layout),
      home.map((pair) => pair.drawn),
    ),
    mine: kerb.filter((pair) => pair.record.id !== ridden).map((pair) => pair.drawn),
  };
}

/**
 * The player's row with the courtesy car at the end of it.
 *
 * Everybody finds one car at their kerb they may take (`COURTESY_CAR`),
 * whether or not they own any. It is a record in the row's own shape so the
 * street parks it, draws it and opens its door exactly as it does a bought
 * one, and it goes last so a bought car keeps the place it always had. It
 * is never written to the garage: it cannot be sold and costs nothing.
 */
export function withCourtesyCar(owned: readonly OwnedVehicle[]): readonly OwnedVehicle[] {
  return [
    ...owned,
    {
      id: COURTESY_CAR.id,
      kindId: COURTESY_CAR.kindId,
      colour: COURTESY_CAR.colour,
      boughtOnDay: 0,
      paidMinor: 0,
      keptAt: 'home-kerb',
      requestId: '',
    },
  ];
}
