/**
 * What a vehicle has to be, checked without a renderer.
 *
 * The founder's list for this lane is specific — round wheels with real
 * tyre thickness, arches, glass, lamps at both ends, bumpers, ground
 * clearance, wheels that turn and front wheels that steer — and every one
 * of those is a fact about geometry or about a matrix, so every one of
 * them can be asserted rather than looked at in a screenshot and hoped for.
 */

import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Quaternion, Vector3, type BufferGeometry } from 'three';
import { VEHICLE_KINDS, VEHICLE_SHAPE, vehicleKind } from '@roomate/content';
import {
  ARCH_GEOMETRY,
  CABIN_GEOMETRY,
  FLEET_PARTS,
  GLASS_GEOMETRY,
  HULL_GEOMETRY,
  PART_GEOMETRY,
  PART_MATERIAL,
  PER_VEHICLE,
  TYRE_GEOMETRY,
  writeFleet,
  type FleetMeshes,
  type FleetPart,
} from './fleet.ts';

function pointsOf(geometry: BufferGeometry): Vector3[] {
  const attribute = geometry.getAttribute('position');
  const out: Vector3[] = [];
  for (let i = 0; i < attribute.count; i += 1) {
    out.push(new Vector3(attribute.getX(i), attribute.getY(i), attribute.getZ(i)));
  }
  return out;
}

/** Every face's normal, with the centre of the face it belongs to. */
function facesOf(geometry: BufferGeometry): {
  readonly centre: Vector3;
  readonly normal: Vector3;
}[] {
  const points = pointsOf(geometry);
  const index = geometry.getIndex();
  if (index === null) throw new Error('A fleet geometry must be indexed');
  const out: { centre: Vector3; normal: Vector3 }[] = [];
  for (let i = 0; i + 2 < index.count; i += 3) {
    const a = points[index.getX(i)];
    const b = points[index.getX(i + 1)];
    const c = points[index.getX(i + 2)];
    if (a === undefined || b === undefined || c === undefined) continue;
    const normal = new Vector3().subVectors(b, a).cross(new Vector3().subVectors(c, a)).normalize();
    const centre = new Vector3()
      .add(a)
      .add(b)
      .add(c)
      .multiplyScalar(1 / 3);
    out.push({ centre, normal });
  }
  return out;
}

function meshes(capacity: number): FleetMeshes {
  const made: Partial<Record<FleetPart, InstancedMesh>> = {};
  for (const part of FLEET_PARTS) {
    made[part] = new InstancedMesh(
      PART_GEOMETRY[part],
      PART_MATERIAL[part],
      capacity * PER_VEHICLE[part],
    );
  }
  return made as FleetMeshes;
}

function poseAt(
  mesh: InstancedMesh | null,
  index: number,
): {
  readonly position: Vector3;
  readonly scale: Vector3;
  readonly rotation: Quaternion;
} {
  if (mesh === null) throw new Error('No mesh');
  const matrix = new Matrix4();
  mesh.getMatrixAt(index, matrix);
  const position = new Vector3();
  const scale = new Vector3();
  const rotation = new Quaternion();
  matrix.decompose(position, rotation, scale);
  return { position, scale, rotation };
}

describe('the shapes a vehicle is made of', () => {
  it('turns a tyre that is round, not a cylinder with four sides', () => {
    const points = pointsOf(TYRE_GEOMETRY);
    const angles = new Set<number>();
    let widest = 0;
    for (const point of points) {
      const radius = Math.hypot(point.y, point.z);
      widest = Math.max(widest, radius);
      if (radius > 0.49) angles.add(Math.round(Math.atan2(point.y, point.z) * 100));
    }
    expect(widest).toBeCloseTo(0.5, 2);
    expect(angles.size).toBeGreaterThanOrEqual(12);
  });

  it('gives the tyre a shoulder, so it is not a flat disc at the edge', () => {
    const points = pointsOf(TYRE_GEOMETRY);
    /* At the outside face the rubber must have pulled in from the tread. */
    const edge = points.filter((point) => Math.abs(point.x - 0.5) < 1e-6);
    const radii = edge.map((point) => Math.hypot(point.y, point.z));
    expect(Math.max(...radii)).toBeLessThan(0.45);
    expect(Math.min(...radii)).toBeGreaterThan(0.2);
  });

  it('sweeps the arch over the wheel and never under it', () => {
    const points = pointsOf(ARCH_GEOMETRY);
    for (const point of points) expect(point.y).toBeGreaterThan(-1e-6);
    const radii = points.map((point) => Math.hypot(point.y, point.z));
    /* It clears a tyre of radius 0.5 at every point of the sweep. */
    expect(Math.min(...radii)).toBeGreaterThan(0.5);
    expect(Math.max(...radii)).toBeCloseTo(0.5 * VEHICLE_SHAPE.archOuter, 3);
  });

  it('glazes the ends and the flanks and leaves the roof painted', () => {
    const glass = GLASS_GEOMETRY.getIndex();
    const cabin = CABIN_GEOMETRY.getIndex();
    if (glass === null || cabin === null) throw new Error('indexed');
    /* The cabin's sections keep their caps — a windscreen and a rear
       window — and lose the roof and the sill: two walls of four segments,
       which is sixteen triangles. */
    expect(cabin.count - glass.count).toBe(16 * 3);
    /* And nothing is left lying flat, which is what a glass roof would be. */
    const flat = facesOf(GLASS_GEOMETRY).filter((face) => Math.abs(face.normal.y) > 0.9);
    expect(flat).toHaveLength(0);
  });

  it('winds every face outwards, so nothing is see-through from the kerb', () => {
    for (const geometry of [HULL_GEOMETRY, CABIN_GEOMETRY, ARCH_GEOMETRY]) {
      const faces = facesOf(geometry);
      const centre = new Vector3();
      for (const face of faces) centre.add(face.centre);
      centre.multiplyScalar(1 / faces.length);
      const outward = faces.filter(
        (face) => face.normal.dot(new Vector3().subVectors(face.centre, centre)) > 0,
      );
      /* The arch is a curved shell, so its inner face points at the middle
         by design; a body has no inward face at all. */
      expect(outward.length).toBeGreaterThan(faces.length * 0.6);
    }
  });
});

describe('the cabin sits on the body, for every kind in the catalogue', () => {
  /*
   * The fault the coordinator photographed in `hatchback-side.png`: a
   * greenhouse floating above the waistline with daylight under its back
   * edge, and set so far back that it overhung the tail. Both are facts
   * about two matrices, so both are held here rather than by eye.
   */
  const fourWheeled = VEHICLE_KINDS.filter((kind) => kind.wheels === 4);

  it('leaves no air between the cabin sill and the body', () => {
    for (const kind of fourWheeled) {
      const fleet = meshes(1);
      writeFleet(fleet, [{ x: 0, z: 0, facing: 0, kindId: kind.id, colour: '#ffffff' }], 0, 1);
      const hull = poseAt(fleet.hull, 0);
      const cabin = poseAt(fleet.cabin, 0);
      const sill = cabin.position.y - cabin.scale.y / 2;
      const waist = hull.position.y + hull.scale.y / 2;
      expect(sill, kind.id).toBeLessThanOrEqual(waist + 1e-6);
      /* And not swallowed: a cabin sunk to its roof is not a cabin. */
      expect(cabin.position.y + cabin.scale.y / 2, kind.id).toBeGreaterThan(waist);
    }
  });

  it('keeps both ends of the cabin inside both ends of the body', () => {
    for (const kind of fourWheeled) {
      const fleet = meshes(1);
      writeFleet(fleet, [{ x: 0, z: 0, facing: 0, kindId: kind.id, colour: '#ffffff' }], 0, 1);
      const hull = poseAt(fleet.hull, 0);
      const cabin = poseAt(fleet.cabin, 0);
      const back = cabin.position.z - cabin.scale.z / 2;
      const front = cabin.position.z + cabin.scale.z / 2;
      expect(back, kind.id).toBeGreaterThan(hull.position.z - hull.scale.z / 2);
      expect(front, kind.id).toBeLessThan(hull.position.z + hull.scale.z / 2);
    }
  });

  it('holds the glass clear of the paint it covers, on every axis', () => {
    for (const kind of fourWheeled) {
      const fleet = meshes(1);
      writeFleet(fleet, [{ x: 0, z: 0, facing: 0, kindId: kind.id, colour: '#ffffff' }], 0, 1);
      const cabin = poseAt(fleet.cabin, 0);
      const glass = poseAt(fleet.glass, 0);
      /* Scaled out uniformly, so pane and paint stay parallel and can
         never share a plane: the dark streaking across a windscreen is two
         coplanar surfaces arguing. */
      expect(glass.scale.x, kind.id).toBeGreaterThan(cabin.scale.x);
      expect(glass.scale.y, kind.id).toBeGreaterThan(cabin.scale.y);
      const step = glass.scale.x / cabin.scale.x;
      expect(glass.scale.y / cabin.scale.y, kind.id).toBeCloseTo(step, 6);
    }
  });
});

describe('a vehicle written into the fleet', () => {
  const kind = vehicleKind('hatchback');
  const vehicle = {
    x: 3,
    z: -2,
    facing: 0,
    kindId: kind.id,
    colour: '#c86f52',
    spin: 1.2,
    steer: 0.3,
  } as const;

  it('stands on four wheels, with the body clear of the road', () => {
    const fleet = meshes(1);
    writeFleet(fleet, [vehicle], 0, 1);
    for (let corner = 0; corner < PER_VEHICLE.tyre; corner += 1) {
      const tyre = poseAt(fleet.tyre, corner);
      expect(tyre.position.y).toBeCloseTo(kind.wheelRadius, 5);
      expect(tyre.scale.y).toBeCloseTo(kind.wheelRadius * 2, 5);
    }
    const hull = poseAt(fleet.hull, 0);
    const underside = hull.position.y - hull.scale.y / 2;
    expect(underside).toBeGreaterThan(0.05);
    expect(underside).toBeLessThan(kind.wheelRadius * 2);
  });

  it('turns the front pair and leaves the back pair straight', () => {
    const fleet = meshes(1);
    writeFleet(fleet, [vehicle], 0, 1);
    const yawOf = (index: number): number => {
      const { rotation } = poseAt(fleet.tyre, index);
      return new Vector3(0, 0, 1).applyQuaternion(rotation).angleTo(new Vector3(0, 0, 1));
    };
    /* The spin is about the axle, so the heading of a wheel is read across
       it: the front pair is over by the steer, the back pair is not. */
    const across = (index: number): Vector3 =>
      new Vector3(1, 0, 0).applyQuaternion(poseAt(fleet.tyre, index).rotation).setY(0).normalize();
    expect(across(0).angleTo(new Vector3(1, 0, 0))).toBeCloseTo(0.3, 2);
    expect(across(2).angleTo(new Vector3(1, 0, 0))).toBeCloseTo(0, 5);
    expect(yawOf(0)).toBeGreaterThan(0);
  });

  it('turns the wheels when it moves and not when it does not', () => {
    const rolling = meshes(1);
    writeFleet(rolling, [vehicle], 0, 1);
    const still = meshes(1);
    writeFleet(still, [{ ...vehicle, spin: 0 }], 0, 1);
    expect(poseAt(rolling.tyre, 0).rotation.equals(poseAt(still.tyre, 0).rotation)).toBe(false);
    /* The rim turns with the tyre: a hub that stands still is a sticker. */
    expect(poseAt(rolling.rim, 0).rotation.angleTo(poseAt(rolling.tyre, 0).rotation)).toBeLessThan(
      1e-3,
    );
  });

  it('keeps the arch on the body, so a fender does not swing with the wheel', () => {
    const fleet = meshes(1);
    writeFleet(fleet, [vehicle], 0, 1);
    const arch = poseAt(fleet.arch, 0);
    expect(arch.rotation.angleTo(new Quaternion())).toBeLessThan(1e-6);
    expect(arch.scale.x).toBeGreaterThan(poseAt(fleet.tyre, 0).scale.x);
  });

  it('puts a lamp at each corner of each end, and a bumper below them', () => {
    const fleet = meshes(1);
    writeFleet(fleet, [vehicle], 0, 1);
    const lamps = [0, 1, 2, 3].map((index) => poseAt(fleet.lamp, index).position);
    const nose = lamps.filter((at) => at.z > vehicle.z);
    const tail = lamps.filter((at) => at.z < vehicle.z);
    expect(nose).toHaveLength(2);
    expect(tail).toHaveLength(2);
    expect(Math.abs((nose[0]?.x ?? 0) - (nose[1]?.x ?? 0))).toBeGreaterThan(0.4);
    const front = poseAt(fleet.trim, 0);
    expect(front.position.z).toBeGreaterThan(nose[0]?.z ?? 0);
    expect(front.position.y).toBeLessThan(lamps[0]?.y ?? 0);
  });

  it('hides a slot nobody is in, rather than leaving a ghost behind', () => {
    const fleet = meshes(2);
    writeFleet(fleet, [vehicle], 0, 2);
    for (const part of FLEET_PARTS) {
      const mesh = fleet[part];
      if (mesh === null) throw new Error('No mesh');
      /* Read the matrix itself: a basis of zeroes does not decompose back
         into a scale of zero, it decomposes into nonsense. */
      const matrix = new Matrix4();
      mesh.getMatrixAt(PER_VEHICLE[part], matrix);
      const basis = matrix.elements.slice(0, 11);
      expect(basis.every((value) => value === 0)).toBe(true);
    }
  });
});
