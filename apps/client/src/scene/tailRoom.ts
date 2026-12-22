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
  /* The tail's own triangles, each corner as its place off the root and its share. */
  const tail: number[] = [];
  for (let k = 0; k + 2 < corners; k += 3) {
    const three = [k, k + 1, k + 2].map((c) => (index === null ? c : index.getX(c)));
    if (!three.every((i) => held(i) > 0.5)) continue;
    for (const i of three) {
      tail.push(
        position.getX(i) - pivot.x,
        position.getY(i) - pivot.y,
        position.getZ(i) - pivot.z,
        held(i),
      );
    }
  }
  const volume = (angle: number): number => {
    let sum = 0;
    const at = (c: number): readonly [number, number, number] => {
      const [x = 0, y = 0, z = 0, share = 0] = [tail[c], tail[c + 1], tail[c + 2], tail[c + 3]];
      const [cos, sin] = [Math.cos(angle * share), Math.sin(angle * share)];
      return [cos * x + sin * z, y, cos * z - sin * x];
    };
    for (let c = 0; c < tail.length; c += 12) {
      const [a, b, d] = [at(c), at(c + 4), at(c + 8)];
      sum +=
        a[0] * (b[1] * d[2] - b[2] * d[1]) -
        a[1] * (b[0] * d[2] - b[2] * d[0]) +
        a[2] * (b[0] * d[1] - b[1] * d[0]);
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
