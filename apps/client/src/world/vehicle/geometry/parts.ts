/**
 * Small solid parts, placed: a box, a tube between two points, a rounded
 * shell, a ring. Mirrors, seats, a bicycle's frame, a motorcycle's tank.
 *
 * Each returns plain geometry in the vehicle's own space (nose along +Z,
 * up +Y); the caller pours it into a sink with a colour.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  Vector3,
  type BufferGeometry,
} from 'three';
import type { Vec } from './buffer.ts';

const UP = new Vector3(0, 1, 0);

/** A box centred on `at`, `size` across, up and along, turned by `yaw`/`pitch`. */
export function box(at: Vec, size: Vec, pitch = 0, yaw = 0, roll = 0): BufferGeometry {
  const geometry = new BoxGeometry(size[0], size[1], size[2]);
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(at[0], at[1], at[2]),
      new Quaternion().setFromEuler(new Euler(pitch, yaw, roll, 'YXZ')),
      new Vector3(1, 1, 1),
    ),
  );
  return geometry;
}

/** A round tube from `a` to `b`. */
export function tube(a: Vec, b: Vec, radius: number, segments = 8): BufferGeometry {
  const from = new Vector3(a[0], a[1], a[2]);
  const to = new Vector3(b[0], b[1], b[2]);
  const length = from.distanceTo(to);
  const geometry = new CylinderGeometry(radius, radius, Math.max(length, 1e-4), segments, 1);
  const direction = to.clone().sub(from).normalize();
  const turn = new Quaternion().setFromUnitVectors(UP, direction);
  geometry.applyMatrix4(
    new Matrix4().compose(from.add(to).multiplyScalar(0.5), turn, new Vector3(1, 1, 1)),
  );
  return geometry;
}

/** A squashed sphere: a tank, a tail cowl, a helmet-shaped lamp. */
export function shell(
  at: Vec,
  radii: Vec,
  pitch = 0,
  widthSegments = 14,
  heightSegments = 10,
): BufferGeometry {
  const geometry = new SphereGeometry(1, widthSegments, heightSegments);
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(at[0], at[1], at[2]),
      new Quaternion().setFromEuler(new Euler(pitch, 0, 0)),
      new Vector3(radii[0], radii[1], radii[2]),
    ),
  );
  return geometry;
}

/** A ring standing up, facing along `yaw`: a steering wheel, a chainring. */
export function ring(
  at: Vec,
  radius: number,
  thickness: number,
  pitch = 0,
  yaw = 0,
): BufferGeometry {
  const geometry = new TorusGeometry(radius, thickness, 6, 18);
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(at[0], at[1], at[2]),
      new Quaternion().setFromEuler(new Euler(pitch, yaw, 0, 'YXZ')),
      new Vector3(1, 1, 1),
    ),
  );
  return geometry;
}

/** A disc facing across the vehicle: a round lamp, a hub. */
export function disc(at: Vec, radius: number, depth: number, segments = 14): BufferGeometry {
  const geometry = new CylinderGeometry(radius, radius, depth, segments, 1);
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(at[0], at[1], at[2]),
      new Quaternion().setFromEuler(new Euler(Math.PI / 2, 0, 0)),
      new Vector3(1, 1, 1),
    ),
  );
  return geometry;
}

/** A disc on the axle: its faces look along X, the way a wheel's do. */
export function axleDisc(x: number, radius: number, depth: number, segments = 18): BufferGeometry {
  const geometry = new CylinderGeometry(radius, radius, depth, segments, 1);
  geometry.applyMatrix4(
    new Matrix4().compose(
      new Vector3(x, 0, 0),
      new Quaternion().setFromEuler(new Euler(0, 0, -Math.PI / 2)),
      new Vector3(1, 1, 1),
    ),
  );
  return geometry;
}
