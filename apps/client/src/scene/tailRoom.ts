/**
 * How far a tail can swing to each side before it folds into itself.
 *
 * Some raccoons are one skin with the tail joined to the hip along its side.
 * Swung away from there the joined fur stays while the rest goes, and the
 * tail caves in. How soon depends on the model, so it is measured from his
 * own tail: the furthest turn that keeps most of its volume.
 */

import type { BufferGeometry, Vector3 } from 'three';
import { FUR_LIFE } from '@roomate/content';

/** The furthest swing to minus and to plus, radians, both above zero. */
export interface TailRoom {
  readonly minus: number;
  readonly plus: number;
}

/** `held` is how much of each vertex is tail, 0 to 1; `pivot` is its root. */
export function tailRoom(
  geometry: BufferGeometry,
  held: (vertex: number) => number,
  pivot: Vector3,
): TailRoom {
  const { most, step, keeps } = FUR_LIFE.room;
  const position = geometry.getAttribute('position');
  const index = geometry.index;
  const corners = index === null ? position.count : index.count;
  /*
   * The tail's own triangles, each corner as its place off the root and its
   * share. Flat, and nothing made for each corner: it is turned up to a dozen
   * times, and a list for every point of it took longer than the sums.
   */
  const corner = (k: number): number => (index === null ? k : index.getX(k));
  const tail: number[] = [];
  for (let k = 0; k + 2 < corners; k += 3) {
    if (!(held(corner(k)) > 0.5 && held(corner(k + 1)) > 0.5 && held(corner(k + 2)) > 0.5))
      continue;
    for (let c = k; c < k + 3; c += 1) {
      const i = corner(c);
      tail.push(
        position.getX(i) - pivot.x,
        position.getY(i) - pivot.y,
        position.getZ(i) - pivot.z,
        held(i),
      );
    }
  }
  const from = Float64Array.from(tail);
  const at = new Float64Array(9);
  const volume = (angle: number): number => {
    let sum = 0;
    for (let c = 0; c < from.length; c += 12) {
      for (let k = 0; k < 3; k += 1) {
        const o = c + k * 4;
        const x = from[o] ?? 0;
        const z = from[o + 2] ?? 0;
        const turn = angle * (from[o + 3] ?? 0);
        const cos = Math.cos(turn);
        const sin = Math.sin(turn);
        at[k * 3] = cos * x + sin * z;
        at[k * 3 + 1] = from[o + 1] ?? 0;
        at[k * 3 + 2] = cos * z - sin * x;
      }
      const [ax = 0, ay = 0, az = 0, bx = 0, by = 0, bz = 0, dx = 0, dy = 0, dz = 0] = at;
      sum += ax * (by * dz - bz * dy) - ay * (bx * dz - bz * dx) + az * (bx * dy - by * dx);
    }
    return sum;
  };
  const whole = volume(0);
  const furthest = (side: 1 | -1): number => {
    if (whole <= 0) return most;
    let reached = step;
    while (reached < most && volume(side * (reached + step)) >= whole * keeps) reached += step;
    return Math.min(most, reached);
  };
  return { minus: furthest(-1), plus: furthest(1) };
}

/** A swing kept within its room: free at first, eased as it nears the end, never past it. */
export function withinRoom(angle: number, room: TailRoom): number {
  const end = angle < 0 ? room.minus : room.plus;
  const free = end * FUR_LIFE.room.free;
  const far = Math.abs(angle);
  if (far <= free) return angle;
  return Math.sign(angle) * (free + (end - free) * Math.tanh((far - free) / (end - free)));
}
