/**
 * Every vehicle on screen, in three draw calls.
 *
 * A vehicle is a body box, a cabin box and four wheels, so a street full of
 * traffic is three `InstancedMesh`es — body, cabin, wheel — however many
 * vehicles there are. That is the whole performance argument: adding a van
 * costs four matrices, not a draw call. The street's budget is 40 draw calls
 * and the district already spends 21, so traffic may not spend more than a
 * handful.
 *
 * Materials are flat Lambert and matte, like the district's own: colour
 * comes from the instance, not the material, so one material paints a
 * street of different vehicles.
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
import { vehicleKind, type VehicleKindId } from '@roomate/content';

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

const UNIT_BOX = new BoxGeometry(1, 1, 1);

export const VEHICLE_GEOMETRY = UNIT_BOX;

/** Body and cabin take the instance colour; a wheel is always dark rubber. */
export const VEHICLE_MATERIAL = new MeshLambertMaterial({ flatShading: true });
export const WHEEL_MATERIAL = new MeshLambertMaterial({ flatShading: true, color: '#3a3733' });

const matrix = new Matrix4();
const position = new Vector3();
const scale = new Vector3();
const rotation = new Quaternion();
const euler = new Euler(0, 0, 0, 'YXZ');
const tint = new Color();

/** Where the wheels sit, as a fraction of the body: front and back, each side. */
const WHEEL_SPOTS: readonly { readonly along: number; readonly across: number }[] = [
  { along: 0.3, across: 0.52 },
  { along: 0.3, across: -0.52 },
  { along: -0.3, across: 0.52 },
  { along: -0.3, across: -0.52 },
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
  readonly body: InstancedMesh | null;
  readonly cabin: InstancedMesh | null;
  readonly wheel: InstancedMesh | null;
}

/**
 * Write a whole fleet into the three meshes.
 *
 * Called once a frame while traffic is moving. Every slot up to `capacity`
 * is written, so a vehicle that has left the road is hidden rather than
 * frozen where it was.
 */
export function writeFleet(
  meshes: FleetMeshes,
  vehicles: readonly DrawnVehicle[],
  capacity: number,
): void {
  const { body, cabin, wheel } = meshes;
  if (body === null || cabin === null || wheel === null) return;

  for (let slot = 0; slot < capacity; slot += 1) {
    const vehicle = vehicles[slot];
    if (vehicle === undefined) {
      hide(body, slot);
      hide(cabin, slot);
      for (let corner = 0; corner < WHEELS_PER_VEHICLE; corner += 1) {
        hide(wheel, slot * WHEELS_PER_VEHICLE + corner);
      }
      continue;
    }
    const kind = vehicleKind(vehicle.kindId);
    const sin = Math.sin(vehicle.facing);
    const cos = Math.cos(vehicle.facing);
    const wheelY = kind.wheelRadius;
    const bodyY = wheelY + kind.height / 2;

    place(
      body,
      slot,
      vehicle.x,
      bodyY,
      vehicle.z,
      vehicle.facing,
      kind.width,
      kind.height,
      kind.length,
    );
    tint.set(vehicle.colour);
    body.setColorAt(slot, tint);

    /* The cabin sits a little back from the nose, like every toy car. */
    const cabinOffset = (kind.length - kind.cabinLength) / 2 - kind.length * 0.08;
    place(
      cabin,
      slot,
      vehicle.x - sin * cabinOffset,
      bodyY + kind.height / 2 + kind.cabinHeight / 2,
      vehicle.z - cos * cabinOffset,
      vehicle.facing,
      kind.width * 0.88,
      kind.cabinHeight,
      kind.cabinLength,
    );
    cabin.setColorAt(slot, tint.set(vehicle.colour).multiplyScalar(0.84));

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
        kind.wheelRadius * 0.9,
        kind.wheelRadius * 2,
        kind.wheelRadius * 2,
      );
    });
  }

  body.instanceMatrix.needsUpdate = true;
  cabin.instanceMatrix.needsUpdate = true;
  wheel.instanceMatrix.needsUpdate = true;
  if (body.instanceColor !== null) body.instanceColor.needsUpdate = true;
  if (cabin.instanceColor !== null) cabin.instanceColor.needsUpdate = true;
}
