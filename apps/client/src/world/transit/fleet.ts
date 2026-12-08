/**
 * Every vehicle on screen, in five draw calls.
 *
 * The founder's note on `docs/refs/founder/02-street-cars-wrong.png` is the
 * brief for this file: "things called car that don't look like". A slab with
 * a smaller slab on top is furniture lying in the road. A car is read by its
 * silhouette — a bonnet in front of a cabin that is set back, glass darker
 * than the paint, wheels under the corners, a light at each end — and all of
 * that is still boxes, so it still costs nothing per vehicle.
 *
 * Five `InstancedMesh`es — hull, cabin, glass, wheel, lamp — however many
 * vehicles there are. Adding a van costs nine matrices (hull, cabin, glass,
 * four wheels, two lamps) and no draw call. The street's budget is 40 draw
 * calls and the district already spends 21, so the fleet's size is capped by
 * road length rather than by the renderer: see `TRAFFIC.maxVehicles`.
 *
 * Materials are flat Lambert and matte, like the district's own: paint comes
 * from the instance, so one material paints a street of different vehicles.
 */

import {
  BoxGeometry,
  Color,
  Euler,
  type InstancedMesh,
  Matrix4,
  MeshLambertMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { VEHICLE_SHAPE, vehicleKind, type VehicleKindId } from '@roomate/content';

/** One vehicle, as the renderer needs it: where, which way, what and what colour. */
export interface DrawnVehicle {
  readonly x: number;
  readonly z: number;
  /** Radians about Y. 0 points along +Z, as everything else in the sim does. */
  readonly facing: number;
  readonly kindId: VehicleKindId;
  readonly colour: string;
}

/** Four wheels per vehicle. The wheel mesh is sized for that. */
export const WHEELS_PER_VEHICLE = 4;

/** One lamp at the nose and one at the tail, so the ends read apart. */
export const LAMPS_PER_VEHICLE = 2;

const UNIT_BOX = new BoxGeometry(1, 1, 1);

export const VEHICLE_GEOMETRY = UNIT_BOX;

/** Hull, cabin and lamp take the instance colour; glass and rubber do not. */
export const VEHICLE_MATERIAL = new MeshLambertMaterial({ flatShading: true });
export const GLASS_MATERIAL = new MeshLambertMaterial({
  flatShading: true,
  color: VEHICLE_SHAPE.glassColour,
});
export const WHEEL_MATERIAL = new MeshLambertMaterial({
  flatShading: true,
  color: VEHICLE_SHAPE.wheelColour,
});

const matrix = new Matrix4();
const position = new Vector3();
const scale = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');
const tint = new Color();

/** Where the wheels sit, as a fraction of the body: front and back, each side. */
const WHEEL_SPOTS: readonly { readonly along: number; readonly across: number }[] = [
  { along: 0.33, across: 0.5 },
  { along: 0.33, across: -0.5 },
  { along: -0.33, across: 0.5 },
  { along: -0.33, across: -0.5 },
];

function place(
  mesh: InstancedMesh,
  index: number,
  x: number,
  y: number,
  z: number,
  facing: number,
  sx: number,
  sy: number,
  sz: number,
): void {
  euler.set(0, facing, 0);
  rotation.setFromEuler(euler);
  position.set(x, y, z);
  scale.set(sx, sy, sz);
  matrix.compose(position, rotation, scale);
  mesh.setMatrixAt(index, matrix);
}

/** An instance nobody can see: scaled to nothing, rather than left stale. */
function hide(mesh: InstancedMesh, index: number): void {
  place(mesh, index, 0, -50, 0, 0, 0, 0, 0);
}

export interface FleetMeshes {
  readonly hull: InstancedMesh | null;
  readonly cabin: InstancedMesh | null;
  readonly glass: InstancedMesh | null;
  readonly wheel: InstancedMesh | null;
  readonly lamp: InstancedMesh | null;
}

/**
 * Write vehicles into the five meshes, starting at `firstSlot`.
 *
 * Slots from `firstSlot` to `lastSlot` that no vehicle fills are hidden, so
 * a vehicle that has left the road goes away rather than freezing where it
 * was. `vehicles[0]` lands in `firstSlot`, not in slot 0.
 *
 * The range exists because most of a street's vehicles never move. A parked
 * car is written once, when the district loads, and then costs nothing a
 * frame; only the moving fleet is rewritten. Writing all of them every
 * frame meant composing nine matrices each for a hundred cars standing
 * still, which is most of the work for none of the motion.
 */
export function writeFleet(
  meshes: FleetMeshes,
  vehicles: readonly DrawnVehicle[],
  firstSlot: number,
  lastSlot: number,
): void {
  const { hull, cabin, glass, wheel, lamp } = meshes;
  if (hull === null || cabin === null || glass === null || wheel === null || lamp === null) {
    return;
  }

  for (let slot = firstSlot; slot < lastSlot; slot += 1) {
    const vehicle = vehicles[slot - firstSlot];
    if (vehicle === undefined) {
      hide(hull, slot);
      hide(cabin, slot);
      hide(glass, slot);
      for (let corner = 0; corner < WHEELS_PER_VEHICLE; corner += 1) {
        hide(wheel, slot * WHEELS_PER_VEHICLE + corner);
      }
      for (let end = 0; end < LAMPS_PER_VEHICLE; end += 1) {
        hide(lamp, slot * LAMPS_PER_VEHICLE + end);
      }
      continue;
    }
    const kind = vehicleKind(vehicle.kindId);
    const sin = Math.sin(vehicle.facing);
    const cos = Math.cos(vehicle.facing);

    /* The hull rides on the wheels rather than sitting on the road, which is
       what lets four wheels be seen from a three-quarter camera at all. */
    const wheelY = kind.wheelRadius;
    const hullY = kind.wheelRadius * VEHICLE_SHAPE.rideHeight + kind.height / 2;

    place(
      hull,
      slot,
      vehicle.x,
      hullY,
      vehicle.z,
      vehicle.facing,
      kind.width,
      kind.height,
      kind.length,
    );
    tint.set(vehicle.colour);
    hull.setColorAt(slot, tint);

    /* Set back from the nose: the length in front of it is the bonnet, and
       the bonnet is most of what tells you which way a car is pointing. */
    const cabinBack = (kind.length - kind.cabinLength) / 2 - kind.length * VEHICLE_SHAPE.setBack;
    const cabinY = hullY + kind.height / 2 + kind.cabinHeight / 2;
    const cabinX = vehicle.x - sin * cabinBack;
    const cabinZ = vehicle.z - cos * cabinBack;
    place(
      cabin,
      slot,
      cabinX,
      cabinY,
      cabinZ,
      vehicle.facing,
      kind.width * VEHICLE_SHAPE.cabinWidth,
      kind.cabinHeight,
      kind.cabinLength,
    );
    cabin.setColorAt(slot, tint.set(vehicle.colour).multiplyScalar(VEHICLE_SHAPE.cabinShade));

    /* Glass is a band around the cabin, proud of the paint on every side, so
       a window reads from above as well as from the kerb. */
    place(
      glass,
      slot,
      cabinX,
      cabinY - kind.cabinHeight * 0.12,
      cabinZ,
      vehicle.facing,
      kind.width * VEHICLE_SHAPE.cabinWidth + VEHICLE_SHAPE.glassProudM,
      kind.cabinHeight * VEHICLE_SHAPE.glassHeight,
      kind.cabinLength * 0.94,
    );

    WHEEL_SPOTS.forEach((spot, corner) => {
      const along = spot.along * kind.length;
      const across = spot.across * kind.width;
      place(
        wheel,
        slot * WHEELS_PER_VEHICLE + corner,
        vehicle.x + sin * along + cos * across,
        wheelY,
        vehicle.z + cos * along - sin * across,
        vehicle.facing,
        kind.wheelRadius * VEHICLE_SHAPE.wheelWidth,
        kind.wheelRadius * 2,
        kind.wheelRadius * 2,
      );
    });

    /* A warm lamp at the nose, a red one at the tail. Small, but they are
       the difference between a car stopped in front of you and a parked box. */
    const nose = kind.length / 2 - kind.length * 0.02;
    [
      { along: nose, colour: VEHICLE_SHAPE.headLampColour },
      { along: -nose, colour: VEHICLE_SHAPE.tailLampColour },
    ].forEach((end, index) => {
      place(
        lamp,
        slot * LAMPS_PER_VEHICLE + index,
        vehicle.x + sin * end.along,
        hullY + kind.height * 0.16,
        vehicle.z + cos * end.along,
        vehicle.facing,
        kind.width * VEHICLE_SHAPE.lampWidth,
        kind.height * 0.22,
        kind.length * 0.04,
      );
      lamp.setColorAt(slot * LAMPS_PER_VEHICLE + index, tint.set(end.colour));
    });
  }

  hull.instanceMatrix.needsUpdate = true;
  cabin.instanceMatrix.needsUpdate = true;
  glass.instanceMatrix.needsUpdate = true;
  wheel.instanceMatrix.needsUpdate = true;
  lamp.instanceMatrix.needsUpdate = true;
  if (hull.instanceColor !== null) hull.instanceColor.needsUpdate = true;
  if (cabin.instanceColor !== null) cabin.instanceColor.needsUpdate = true;
  if (lamp.instanceColor !== null) lamp.instanceColor.needsUpdate = true;
}
