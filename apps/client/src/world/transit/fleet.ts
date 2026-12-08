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
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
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

/**
 * One station of a body: how wide and how tall it is at a point along it.
 *
 * `z` runs from the tail at -0.5 to the nose at +0.5, and everything is in
 * a unit box, so one geometry serves a runabout and a coach alike — the
 * instance's scale does the rest.
 */
interface Station {
  readonly z: number;
  readonly halfWidth: number;
  readonly bottom: number;
  readonly top: number;
}

/**
 * A body from a handful of cross-sections.
 *
 * Every part of a vehicle used to be the same unit cube at a different
 * scale, which is why the founder photographed a crate: a cube has one hard
 * highlight edge down each corner and no amount of composition hides it.
 * Stations give a raked nose, a tapered roof and a bevel at every edge for
 * eight triangles a segment, and the whole fleet shares the result — a
 * geometry is uploaded once, so this costs no draw call and no per-vehicle
 * anything.
 */
function bodyGeometry(stations: readonly Station[]): BufferGeometry {
  const positions: number[] = [];
  const index: number[] = [];
  for (const station of stations) {
    /* Four corners a ring: bottom left, bottom right, top right, top left. */
    positions.push(
      -station.halfWidth, station.bottom, station.z,
      station.halfWidth, station.bottom, station.z,
      station.halfWidth, station.top, station.z,
      -station.halfWidth, station.top, station.z,
    );
  }
  for (let ring = 0; ring + 1 < stations.length; ring += 1) {
    const a = ring * 4;
    const b = (ring + 1) * 4;
    for (let corner = 0; corner < 4; corner += 1) {
      const next = (corner + 1) % 4;
      index.push(a + corner, b + corner, b + next);
      index.push(a + corner, b + next, a + next);
    }
  }
  /* The caps: the tail and the nose, two triangles each. */
  const last = (stations.length - 1) * 4;
  index.push(0, 2, 1, 0, 3, 2);
  index.push(last, last + 1, last + 2, last, last + 2, last + 3);

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry;
}

/**
 * The hull: a nose that rakes, a waist that is widest at the doors, and a
 * bevel at every edge. Measured by eye against the chunky low-poly props in
 * `docs/refs/`, not copied from anything.
 */
export const HULL_GEOMETRY = bodyGeometry([
  { z: -0.5, halfWidth: 0.4, bottom: -0.32, top: 0.3 },
  { z: -0.44, halfWidth: 0.49, bottom: -0.46, top: 0.46 },
  { z: -0.12, halfWidth: 0.5, bottom: -0.5, top: 0.5 },
  { z: 0.2, halfWidth: 0.5, bottom: -0.5, top: 0.44 },
  { z: 0.42, halfWidth: 0.47, bottom: -0.46, top: 0.24 },
  { z: 0.5, halfWidth: 0.38, bottom: -0.3, top: 0.1 },
]);

/** The cabin: a greenhouse, narrower at the roof, raked at the windscreen. */
export const CABIN_GEOMETRY = bodyGeometry([
  { z: -0.5, halfWidth: 0.44, bottom: -0.5, top: 0.26 },
  { z: -0.36, halfWidth: 0.5, bottom: -0.5, top: 0.46 },
  { z: 0.1, halfWidth: 0.48, bottom: -0.5, top: 0.5 },
  { z: 0.38, halfWidth: 0.45, bottom: -0.5, top: 0.3 },
  { z: 0.5, halfWidth: 0.4, bottom: -0.5, top: 0.06 },
]);

/**
 * The wheel: a real cylinder, lying across the vehicle.
 *
 * Ten sides, so it is round at the kerb and still cheap — and this is the
 * single part that decides whether a shape at twenty metres is a car or a
 * crate with squares painted on it. The instance scales it: `x` is the
 * width across the vehicle, `y` and `z` the diameter.
 */
export const WHEEL_GEOMETRY = ((): BufferGeometry => {
  const wheel = new CylinderGeometry(0.5, 0.5, 1, 10);
  wheel.rotateZ(Math.PI / 2);
  return wheel;
})();

/** Glass and lamps stay boxes: a band and a bar, which is what they are. */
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
  { along: 0.31, across: 0.44 },
  { along: 0.31, across: -0.44 },
  { along: -0.31, across: 0.44 },
  { along: -0.31, across: -0.44 },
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
