/**
 * How deep the glasses stand, so the eye is drawn on the lens and not again
 * on the fur behind it.
 *
 * The features are thrown straight along the forward axis and land on
 * everything in their way: seen from above, the Freeloader had one pair of
 * eyes in his glasses and another looking over them (22 December). A lens is
 * near enough flat, so a plane through it tells the two apart: skin more than
 * `w` behind the plane wears no eye.
 */

import { type BufferGeometry, MathUtils, Vector4 } from 'three';
import type { FaceRig } from '@roomate/content';

/** Two surfaces nearer than this are one, with a crease in it, in metres. */
const ONE_SURFACE_M = 0.006;
/** The eye is off the skin by this share of the way from the lens back to the fur, and starts to go at `FADES_FROM` of that. */
const CLEAR_OF_LENS = 0.6;
const FADES_FROM = 0.7;
/** Samples to each side of the eye's middle, across and up. */
const REACH = 3;
/** The features go on what faces forward; this is as edge on as that gets, in square metres. */
const FACING = 1e-9;

interface Sample {
  readonly x: number;
  readonly y: number;
  /** The surfaces facing forward here, the nearest to us first. */
  readonly depths: readonly number[];
}

/** Every forward surface under each sample point of one eye. */
export function surfacesUnder(
  geometry: BufferGeometry,
  eye: FaceRig['eye'],
  side: 1 | -1,
): readonly Sample[] {
  const position = geometry.getAttribute('position');
  const index = geometry.getIndex();
  const points: { x: number; y: number; depths: number[] }[] = [];
  for (let i = -REACH; i <= REACH; i += 1) {
    for (let j = -REACH; j <= REACH; j += 1) {
      const [u, v] = [i / REACH, j / REACH];
      if (Math.hypot(u, v) > 1) continue;
      points.push({ x: side * eye.x + u * eye.rx, y: eye.y + v * eye.ry, depths: [] });
    }
  }
  const corners = index === null ? position.count : index.count;
  for (let c = 0; c + 2 < corners; c += 3) {
    const at = (n: number): number => (index === null ? c + n : index.getX(c + n));
    const [i, j, k] = [at(0), at(1), at(2)];
    const [ax, ay, az] = [position.getX(i), position.getY(i), position.getZ(i)];
    if (Math.abs(ax - side * eye.x) > 0.25 || Math.abs(ay - eye.y) > 0.25 || az < 0) continue;
    const [bx, by] = [position.getX(j) - ax, position.getY(j) - ay];
    const [cx, cy] = [position.getX(k) - ax, position.getY(k) - ay];
    const area = bx * cy - cx * by;
    if (area <= FACING) continue;
    for (const point of points) {
      const [px, py] = [point.x - ax, point.y - ay];
      const v = (px * cy - cx * py) / area;
      const w = (bx * py - px * by) / area;
      if (v < 0 || w < 0 || v + w > 1) continue;
      point.depths.push(az + v * (position.getZ(j) - az) + w * (position.getZ(k) - az));
    }
  }
  for (const { depths } of points) depths.sort((a, b) => b - a);
  return points;
}

/** The plane z = a + b x + c y nearest to these points, by least squares; null when they are in a line. */
function planeThrough(points: readonly (readonly [number, number, number])[]): Vector4 | null {
  const n = points.length;
  if (n < 3) return null;
  const mean = [0, 1, 2].map((axis) => points.reduce((sum, p) => sum + (p[axis] ?? 0), 0) / n);
  const [mx = 0, my = 0, mz = 0] = mean;
  let [xx, xy, yy, xz, yz] = [0, 0, 0, 0, 0];
  for (const [x, y, z] of points) {
    xx += (x - mx) ** 2;
    xy += (x - mx) * (y - my);
    yy += (y - my) ** 2;
    xz += (x - mx) * (z - mz);
    yz += (y - my) * (z - mz);
  }
  const det = xx * yy - xy * xy;
  if (Math.abs(det) < 1e-12) return null;
  const b = (xz * yy - yz * xy) / det;
  const c = (yz * xx - xz * xy) / det;
  return new Vector4(mz - b * mx - c * my, b, c, 0);
}

/** The lens over one eye, for the shader. */
interface LensDepth {
  /** `z = x + y·px + z·py`, and in `w` how far behind it the fur begins: nought when there is no telling. */
  readonly plane: Vector4;
  /** Over this height the eye is on the fur, clear of the lens, and is left there. */
  readonly rim: number;
}

const NO_LENS: LensDepth = { plane: new Vector4(0, 0, 0, 0), rim: 0 };
/** Laid this many times, each time without what the last one found off the lens. */
const LAYINGS = 4;

function measure(geometry: BufferGeometry, rig: FaceRig, side: 1 | -1): LensDepth {
  if (rig.eye.style === 'hidden') return NO_LENS;
  const under = surfacesUnder(geometry, rig.eye, side);
  const front = under.flatMap(({ x, y, depths }): (readonly [number, number, number])[] =>
    depths[0] === undefined ? [] : [[x, y, depths[0]]],
  );
  const middle = front.map(([, , z]) => z).sort((a, b) => a - b)[Math.floor(front.length / 2)] ?? 0;
  let on = front.filter(([, , z]) => Math.abs(z - middle) < 3 * ONE_SURFACE_M);
  let plane = planeThrough(on);
  const over = (x: number, y: number, z: number): number =>
    plane === null ? 0 : z - (plane.x + plane.y * x + plane.z * y);
  for (let n = 1; n < LAYINGS && plane !== null; n += 1) {
    on = front.filter(([x, y, z]) => Math.abs(over(x, y, z)) < 2 * ONE_SURFACE_M);
    plane = planeThrough(on);
  }
  if (plane === null) return NO_LENS;
  /* Where the lens stops short of the top of the eye, the fur over it keeps its part. */
  const bare = front.filter(([x, y, z]) => over(x, y, z) < -2 * ONE_SURFACE_M).map(([, y]) => y);
  const step = rig.eye.ry / REACH;
  const rim = Math.min(...bare, rig.eye.y + 2 * rig.eye.ry) - step / 2;
  if (rim < rig.eye.y) return NO_LENS;
  const behind = under
    .filter(({ y }) => y < rim)
    .flatMap(({ x, y, depths }) => depths.map((z) => -over(x, y, z)));
  const gap = Math.min(...behind.filter((back) => back > 2 * ONE_SURFACE_M));
  return Number.isFinite(gap)
    ? { plane: new Vector4(plane.x, plane.y, plane.z, gap * CLEAR_OF_LENS), rim }
    : NO_LENS;
}

/** The lens over each eye, his right (+x) first. */
export type BothLenses = readonly [LensDepth, LensDepth];
const MEASURED = new WeakMap<BufferGeometry, BothLenses>();

/** Both lenses of a body, measured the first time it is asked for: every copy of him wears the same skin. */
export function lensesOf(geometry: BufferGeometry, rig: FaceRig): BothLenses {
  const known = MEASURED.get(geometry);
  if (known !== undefined) return known;
  const both: BothLenses = [measure(geometry, rig, 1), measure(geometry, rig, -1)];
  MEASURED.set(geometry, both);
  return both;
}

/** How bare of an eye a point of his skin is for lying behind the lens: 0 it wears the eye, 1 it does not. */
export function behindLens({ plane, rim }: LensDepth, x: number, y: number, z: number): number {
  if (plane.w <= 0 || y >= rim) return 0;
  return MathUtils.smoothstep(
    plane.x + plane.y * x + plane.z * y - z,
    plane.w * FADES_FROM,
    plane.w,
  );
}

/** The same rule for the shader, at `p` and `vRoomateFace.z` on the side `side`. */
export const BEHIND_LENS = `
    vec4 lensPlane = side > 0.0 ? roomateFaceDeepA : roomateFaceDeepB;
    float lensRim = side > 0.0 ? roomateFaceRim.x : roomateFaceRim.y;
    float behindLens = lensPlane.w <= 0.0 || p.y >= lensRim ? 0.0
      : smoothstep(lensPlane.w * ${String(FADES_FROM)}, lensPlane.w, dot(lensPlane.xyz, vec3(1.0, p)) - vRoomateFace.z);`;
