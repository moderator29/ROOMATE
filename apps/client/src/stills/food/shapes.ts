/** The few ways the pilot's foods are formed: turned, boxed and pushed about. */

import {
  type BufferGeometry,
  CatmullRomCurve3,
  LatheGeometry,
  type Material,
  Mesh,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Outline = readonly (readonly [number, number])[];

/** Rounds every corner of an outline (radius, height), so nothing turned has a knife edge. */
export function soften(outline: Outline, by: number): Vector2[] {
  const out: Vector2[] = [];
  outline.forEach((point, i) => {
    const at = new Vector2(...point);
    const [before, after] = [outline[i - 1], outline[i + 1]];
    if (before === undefined || after === undefined) {
      out.push(at);
      return;
    }
    const back = new Vector2(...before).sub(at);
    const on = new Vector2(...after).sub(at);
    const r = Math.min(by, back.length() / 2.2, on.length() / 2.2);
    const from = at.clone().add(back.setLength(r));
    const to = at.clone().add(on.setLength(r));
    for (const t of [0, 0.5, 1]) {
      const near = from.clone().lerp(at, t);
      out.push(near.lerp(at.clone().lerp(to, t), t));
    }
  });
  return out;
}

export function turned(outline: Outline, by: number, around: number, material: Material): Mesh {
  return new Mesh(new LatheGeometry(soften(outline, by), around), material);
}

/** Moves every point of a shape and works its shading out again. */
export function pushed(shape: BufferGeometry, move: (at: Vector3) => void): BufferGeometry {
  const spots = shape.getAttribute('position');
  const at = new Vector3();
  for (let i = 0; i < spots.count; i += 1) {
    move(at.fromBufferAttribute(spots, i));
    spots.setXYZ(i, at.x, at.y, at.z);
  }
  shape.computeVertexNormals();
  return shape;
}

/** Joins the points a box leaves apart, so a push does not open its seams. */
export function whole(shape: BufferGeometry): BufferGeometry {
  shape.deleteAttribute('normal');
  return mergeVertices(shape, 1e-5);
}

export function strand(
  points: readonly (readonly [number, number, number])[],
  thick: number,
  along: number,
  material: Material,
  around = 6,
): Mesh {
  const curve = new CatmullRomCurve3(points.map((p) => new Vector3(...p)));
  return new Mesh(new TubeGeometry(curve, along, thick, around), material);
}
