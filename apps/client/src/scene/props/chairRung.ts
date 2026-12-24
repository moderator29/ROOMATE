/**
 * The rung across a dining chair's front legs.
 *
 * Five of the cast have shins too short for any chair a table fits, and sat
 * on the edge of theirs on their toes. A chair with a stretcher gives their
 * feet somewhere to be (`REST.seat.rung`). It is made into the chair's own
 * mesh, in the colour of its legs, so it costs no draw of its own.
 */

import {
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  Quaternion,
  Vector3,
  type Box3,
  type Matrix4,
} from 'three';
import { REST, type FurnitureModel, type InteriorObjectDef } from '@roomate/content';

/** A rung in shares of the chair's box, from its left, its floor and its back. */
export interface Rung {
  /** The middle of each end, inside the leg that holds it. */
  readonly from: Vector3;
  readonly to: Vector3;
  /** How thick, as a share of the box each way. */
  readonly round: Vector3;
  readonly key: string;
}

const SIDES = 10;

/** The rung this chair has, its seat at the share `seatAt` of its height; null for a model with no legs to hold one. */
export function rungOf(
  { width, height, depth }: InteriorObjectDef,
  { frontLegs }: FurnitureModel,
  seatAt: number,
): Rung | null {
  if (frontLegs === undefined) return null;
  const { topM, radiusM } = REST.seat.rung;
  const up = (topM - radiusM) / height;
  const along = Math.min(1, up / seatAt);
  const { foot, seat } = frontLegs;
  const side = foot[0] + (seat[0] - foot[0]) * along;
  const ahead = foot[1] + (seat[1] - foot[1]) * along;
  return {
    from: new Vector3(side, up, ahead),
    to: new Vector3(1 - side, up, ahead),
    round: new Vector3(radiusM / width, radiusM / height, radiusM / depth),
    key: [width, height, depth].map((m) => m.toFixed(3)).join('x'),
  };
}

/** `geometry` with the rung added. `box` is the whole chair's, `back` takes that space to the mesh's own. */
export function withRung(
  geometry: BufferGeometry,
  { from, to, round }: Rung,
  box: Box3,
  back: Matrix4,
): BufferGeometry {
  const bar = new CylinderGeometry(1, 1, 1, SIDES, 1).applyQuaternion(
    new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), new Vector3(1, 0, 0)),
  );
  const [spots, normals] = [bar.getAttribute('position'), bar.getAttribute('normal')];
  const size = box.getSize(new Vector3());
  const legs = lowest(geometry);
  const own = geometry.getAttribute('position').count;
  const out = new BufferGeometry();
  const v = new Vector3();
  for (const [name, was] of Object.entries(geometry.attributes)) {
    const { itemSize } = was;
    const values = new Float32Array((own + spots.count) * itemSize);
    for (let i = 0; i < own + spots.count; i += 1) {
      /* Everything but its shape is the leg's: the same spot of the same picture. */
      const like = i < own ? i : legs;
      for (let c = 0; c < itemSize; c += 1) values[i * itemSize + c] = was.getComponent(like, c);
    }
    if (name === 'position' || name === 'normal')
      for (let i = 0; i < spots.count; i += 1) {
        if (name === 'position') {
          v.fromBufferAttribute(spots, i);
          v.set(
            from.x + (to.x - from.x) * (v.x + 0.5),
            v.y * round.y + from.y,
            v.z * round.z + from.z,
          );
          v.multiply(size).add(box.min).applyMatrix4(back);
        } else v.fromBufferAttribute(normals, i).transformDirection(back);
        v.toArray(values, (own + i) * itemSize);
      }
    out.setAttribute(name, new BufferAttribute(values, itemSize));
  }
  const faces = geometry.index;
  const first = faces === null ? Array.from({ length: own }, (_, i) => i) : Array.from(faces.array);
  out.setIndex([...first, ...Array.from(bar.index?.array ?? [], (i) => i + own)]);
  return out;
}

/** The vertex nearest the floor: a leg's. */
function lowest(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position');
  let low = 0;
  for (let i = 1; i < position.count; i += 1) if (position.getY(i) < position.getY(low)) low = i;
  return low;
}
