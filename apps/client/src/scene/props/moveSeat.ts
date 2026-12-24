/**
 * A chair with its legs cut down and its back left standing.
 *
 * A model fitted to a lower box is squashed all over, and a dining chair cut
 * for a raccoon's shins came out a footstool. Here the part under the seat
 * and the part over it are fitted apart (`seatLine`), so the seat is where he
 * sits and the back is still a chair's.
 */

import {
  BufferAttribute,
  Mesh,
  Vector3,
  type Box3,
  type BufferGeometry,
  type Object3D,
} from 'three';
import { onSeatLine } from '@roomate/content';
import { withRung, type Rung } from './chairRung.ts';

interface Line {
  readonly from: number;
  readonly to: number;
}

/** One moved geometry for every chair of a size: a table's worth share it. */
const moved = new WeakMap<BufferGeometry, Map<string, BufferGeometry>>();

/** Gives every mesh under `root` its seat at `line.to`. `box` is the whole of it, in the world. */
export function moveSeat(root: Object3D, box: Box3, line: Line, rung: Rung | null): void {
  root.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    const mesh = child as Mesh<BufferGeometry>;
    const sizes = moved.get(mesh.geometry) ?? new Map<string, BufferGeometry>();
    moved.set(mesh.geometry, sizes);
    const key = `${mesh.name}/${line.from.toFixed(3)}/${line.to.toFixed(3)}/${rung?.key ?? ''}`;
    const geometry = sizes.get(key) ?? movedCopy(mesh, box, line, rung);
    sizes.set(key, geometry);
    mesh.geometry = geometry;
  });
}

function movedCopy(
  mesh: Mesh<BufferGeometry>,
  box: Box3,
  line: Line,
  rung: Rung | null,
): BufferGeometry {
  const source = mesh.geometry.getAttribute('position');
  const position = new Float32Array(source.count * 3);
  const back = mesh.matrixWorld.clone().invert();
  const tall = Math.max(box.max.y - box.min.y, 1e-4);
  const v = new Vector3();
  for (let i = 0; i < source.count; i += 1) {
    v.fromBufferAttribute(source, i).applyMatrix4(mesh.matrixWorld);
    v.y = box.min.y + onSeatLine((v.y - box.min.y) / tall, line) * tall;
    v.applyMatrix4(back).toArray(position, i * 3);
  }
  const copy = mesh.geometry.clone();
  copy.setAttribute('position', new BufferAttribute(position, 3));
  const whole = rung === null ? copy : withRung(copy, rung, box, back);
  whole.computeBoundingBox();
  whole.computeBoundingSphere();
  return whole;
}
