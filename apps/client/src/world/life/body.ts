/**
 * The body everybody on the street is built from.
 *
 * It was a capsule. `docs/world/WHY-EVERYTHING-IS-A-BOX.md` is the district's
 * version of the same fault — twenty of twenty-one kit parts are one cube —
 * and the crowd's version was worse, because a person is the thing a player
 * looks at: a pill with a ball on top, which is what the proof crop of
 * 8 December honestly showed.
 *
 * What a silhouette costs here is nothing. Batching is by shape **and**
 * material together, so one geometry shared by three hundred people is one
 * `InstancedMesh` and one draw call, exactly as the capsule was. A better
 * shape in the same batch is free.
 *
 * So this is a figure: feet, legs that part, hips, a tapered torso with
 * shoulders narrower than the hips, arms that hang where arms hang, and a
 * neck for the head to sit on rather than sink into.
 *
 * **Flat colour, no second material.** The trousers read darker than the
 * coat because the parts carry vertex colours, which three multiplies by the
 * per-instance colour — so a person still costs one matrix and one colour,
 * and the figure still has two tones. No texture, no second mesh, no map.
 *
 * Matching, as `CLAUDE.md` §5 asks: references 05 and 11, where a figure at
 * street distance reads as chunky, matte and flat-shaded with a clear
 * shoulder line; and our own cast, whose proportions are short-legged and
 * broad rather than heroic.
 *
 * Everything here is in the body's own metres, centred on the origin the way
 * the capsule was, so `Crowd.tsx` places and scales it exactly as before.
 */

import {
  BoxGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  Matrix4,
  type BufferGeometry,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The figure, in metres, at scale 1.
 *
 * Local y runs from the soles at -0.46 to the base of the skull at +0.36,
 * which is the span the capsule had: nobody changes height, they change
 * shape. Widths are half-widths where a cylinder takes a radius.
 */
const BODY = {
  /** Soles to crown of the hips. */
  foot: { width: 0.075, height: 0.07, depth: 0.23, y: -0.425, x: 0.105, z: 0.035 },
  leg: { top: 0.075, bottom: 0.055, height: 0.33, y: -0.225, x: 0.095, sides: 6 },
  /** The widest part of the figure, and the only square one. */
  hips: { width: 0.34, height: 0.14, depth: 0.22, y: -0.02 },
  /** Shoulders narrower than the hips: the line that says this is a person. */
  torso: { bottom: 0.165, top: 0.14, height: 0.27, y: 0.185, sides: 8 },
  arm: { top: 0.05, bottom: 0.04, height: 0.3, y: 0.11, x: 0.15, lean: 0.07, sides: 5 },
  neck: { radius: 0.058, height: 0.09, y: 0.33, sides: 6 },
} as const;

/**
 * How much of the instance's own colour each part keeps.
 *
 * One colour per person is a uniform. Two tones out of one colour is a
 * person dressed: the legs are the darker half, the arms a shade under the
 * body so they read against it from the front, and the feet darker again.
 */
const SHADE = { coat: 1, arm: 0.88, legs: 0.68, feet: 0.52 } as const;

/** A part, shifted into place and given its shade. */
function place(
  geometry: BufferGeometry,
  x: number,
  y: number,
  z: number,
  shade: number,
  lean = 0,
): BufferGeometry {
  const flat = geometry.index ? geometry.toNonIndexed() : geometry;
  if (lean !== 0) flat.applyMatrix4(new Matrix4().makeRotationZ(lean));
  flat.applyMatrix4(new Matrix4().makeTranslation(x, y, z));
  const count = flat.getAttribute('position').count;
  const colours = new Float32Array(count * 3).fill(shade);
  flat.setAttribute('color', new Float32BufferAttribute(colours, 3));
  return flat;
}

/**
 * The whole figure as one geometry.
 *
 * Built once and shared: the crowd draws it as a single `InstancedMesh`, so
 * the cost of the shape is its triangles, not a draw call per person.
 */
export function crowdBodyGeometry(): BufferGeometry {
  const parts: BufferGeometry[] = [];

  for (const side of [-1, 1]) {
    parts.push(
      place(
        new BoxGeometry(BODY.foot.width * 2, BODY.foot.height, BODY.foot.depth),
        side * BODY.foot.x,
        BODY.foot.y,
        BODY.foot.z,
        SHADE.feet,
      ),
    );
    parts.push(
      place(
        new CylinderGeometry(BODY.leg.top, BODY.leg.bottom, BODY.leg.height, BODY.leg.sides),
        side * BODY.leg.x,
        BODY.leg.y,
        0,
        SHADE.legs,
      ),
    );
    parts.push(
      place(
        new CylinderGeometry(BODY.arm.top, BODY.arm.bottom, BODY.arm.height, BODY.arm.sides),
        side * BODY.arm.x,
        BODY.arm.y,
        0,
        SHADE.arm,
        side * -BODY.arm.lean,
      ),
    );
  }

  parts.push(
    place(
      new BoxGeometry(BODY.hips.width, BODY.hips.height, BODY.hips.depth),
      0,
      BODY.hips.y,
      0,
      SHADE.legs,
    ),
  );
  parts.push(
    place(
      new CylinderGeometry(BODY.torso.top, BODY.torso.bottom, BODY.torso.height, BODY.torso.sides),
      0,
      BODY.torso.y,
      0,
      SHADE.coat,
    ),
  );
  parts.push(
    place(
      new CylinderGeometry(BODY.neck.radius, BODY.neck.radius, BODY.neck.height, BODY.neck.sides),
      0,
      BODY.neck.y,
      0,
      SHADE.coat,
    ),
  );

  const merged = mergeGeometries(parts, false);
  for (const part of parts) part.dispose();
  if (merged === null) throw new Error('the crowd body failed to merge');
  merged.computeVertexNormals();
  return merged;
}
