/**
 * The small set of shapes every hero vehicle is modelled from.
 *
 * No physics and no React: points in, `BufferGeometry` out. A vehicle's
 * panels are lofted through cross-sections, the way a body is drawn on
 * paper, rather than assembled from boxes; its tubes follow curves; its
 * round parts are turned on a lathe. Everything that comes out of here is
 * non-indexed, smooth-normalled and carries a `color` attribute, so any
 * number of parts merge into one mesh per material slot
 * (`docs/design/VEHICLE-CONTRACT.md` §4).
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  Euler,
  LatheGeometry,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Pair = readonly [number, number];

/**
 * A smooth curve through points that never overshoots them.
 *
 * A body's profile is drawn through a handful of stations, and an ordinary
 * spline bulges past the ones either side of a sharp change (a windscreen
 * meeting a roof). This is the monotone cubic: flat where the points are
 * flat, and never higher than the highest of its two neighbours.
 */
export function profile(points: readonly Pair[]): (at: number) => number {
  const sorted = [...points].sort((a, b) => a[0] - b[0]);
  const n = sorted.length;
  const xs = sorted.map((p) => p[0]);
  const ys = sorted.map((p) => p[1]);
  const slopes: number[] = [];
  for (let i = 0; i < n - 1; i += 1) {
    slopes.push(((ys[i + 1] ?? 0) - (ys[i] ?? 0)) / ((xs[i + 1] ?? 1) - (xs[i] ?? 0)));
  }
  const tangents: number[] = [];
  for (let i = 0; i < n; i += 1) {
    const before = slopes[i - 1];
    const after = slopes[i];
    if (before === undefined) tangents.push(after ?? 0);
    else if (after === undefined) tangents.push(before);
    else if (before * after <= 0) tangents.push(0);
    else tangents.push((2 * before * after) / (before + after));
  }
  return (at: number): number => {
    const first = xs[0] ?? 0;
    const last = xs[n - 1] ?? 0;
    if (at <= first) return ys[0] ?? 0;
    if (at >= last) return ys[n - 1] ?? 0;
    let i = 0;
    while (i < n - 2 && at > (xs[i + 1] ?? 0)) i += 1;
    const x0 = xs[i] ?? 0;
    const x1 = xs[i + 1] ?? 1;
    const h = x1 - x0;
    const t = (at - x0) / h;
    const t2 = t * t;
    const t3 = t2 * t;
    return (
      (2 * t3 - 3 * t2 + 1) * (ys[i] ?? 0) +
      (t3 - 2 * t2 + t) * h * (tangents[i] ?? 0) +
      (-2 * t3 + 3 * t2) * (ys[i + 1] ?? 0) +
      (t3 - t2) * h * (tangents[i + 1] ?? 0)
    );
  };
}

const scratch = new Color();

/** Paint every vertex one colour. Returns the same geometry. */
export function tint(geometry: BufferGeometry, colour: string): BufferGeometry {
  scratch.set(colour);
  const count = geometry.getAttribute('position').count;
  const colours = new Float32Array(count * 3);
  for (let i = 0; i < count; i += 1) {
    colours[i * 3] = scratch.r;
    colours[i * 3 + 1] = scratch.g;
    colours[i * 3 + 2] = scratch.b;
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

/** Paint by where a vertex is: a white sidewall, a red rim stripe. */
export function tintBy(
  geometry: BufferGeometry,
  pick: (x: number, y: number, z: number) => string,
): BufferGeometry {
  const position = geometry.getAttribute('position');
  const colours = new Float32Array(position.count * 3);
  for (let i = 0; i < position.count; i += 1) {
    scratch.set(pick(position.getX(i), position.getY(i), position.getZ(i)));
    colours[i * 3] = scratch.r;
    colours[i * 3 + 1] = scratch.g;
    colours[i * 3 + 2] = scratch.b;
  }
  geometry.setAttribute('color', new BufferAttribute(colours, 3));
  return geometry;
}

/**
 * Make a part ready to merge: no index, no texture coordinates, a colour.
 *
 * Three's own shapes come indexed and with `uv`; a loft has neither. Merging
 * needs every part to agree, and nothing here is textured.
 */
export function part(geometry: BufferGeometry, colour = '#ffffff'): BufferGeometry {
  const plain = geometry.index === null ? geometry : geometry.toNonIndexed();
  plain.deleteAttribute('uv');
  if (plain.getAttribute('normal') === undefined) plain.computeVertexNormals();
  if (plain.getAttribute('color') === undefined) tint(plain, colour);
  return plain;
}

/** Many parts as one geometry. An empty list is an empty geometry. */
export function join(parts: readonly BufferGeometry[]): BufferGeometry {
  if (parts.length === 0) return new BufferGeometry();
  const merged = mergeGeometries(
    parts.map((piece) => part(piece)),
    false,
  );
  return merged ?? new BufferGeometry();
}

export interface Placement {
  readonly at?: readonly [number, number, number];
  /** Euler angles in radians, applied X then Y then Z. */
  readonly turn?: readonly [number, number, number];
  readonly scale?: readonly [number, number, number];
}

const matrix = new Matrix4();
const quaternion = new Quaternion();
const euler = new Euler();

/** Move, turn and scale a geometry in place. Returns it. */
export function put(geometry: BufferGeometry, placement: Placement): BufferGeometry {
  const [x, y, z] = placement.at ?? [0, 0, 0];
  const [rx, ry, rz] = placement.turn ?? [0, 0, 0];
  const [sx, sy, sz] = placement.scale ?? [1, 1, 1];
  quaternion.setFromEuler(euler.set(rx, ry, rz, 'XYZ'));
  matrix.compose(new Vector3(x, y, z), quaternion, new Vector3(sx, sy, sz));
  geometry.applyMatrix4(matrix);
  return geometry;
}

/** The same part on the other side of the centre line, facing out. */
export function mirrored(geometry: BufferGeometry): BufferGeometry {
  const copy = geometry.clone();
  copy.applyMatrix4(matrix.makeScale(-1, 1, 1));
  return flipped(copy, true);
}

/**
 * Turn a geometry inside out, so the other face is the lit one.
 *
 * `keepNormals` reverses the winding alone, for a part that has just been
 * mirrored and whose normals already point the right way.
 */
export function flipped(geometry: BufferGeometry, keepNormals = false): BufferGeometry {
  const plain = geometry.index === null ? geometry : geometry.toNonIndexed();
  for (const name of ['position', 'normal', 'color']) {
    const attribute = plain.getAttribute(name);
    if (attribute === undefined) continue;
    const array = attribute.array as Float32Array;
    const size = attribute.itemSize;
    for (let i = 0; i < attribute.count; i += 3) {
      for (let k = 0; k < size; k += 1) {
        const a = (i + 1) * size + k;
        const b = (i + 2) * size + k;
        const held = array[a] ?? 0;
        array[a] = array[b] ?? 0;
        array[b] = held;
      }
    }
  }
  const normal = plain.getAttribute('normal');
  if (normal !== undefined && !keepNormals) {
    const array = normal.array as Float32Array;
    for (let i = 0; i < array.length; i += 1) array[i] = -(array[i] ?? 0);
  }
  return plain;
}

/**
 * A ring of points round a rounded rectangle, in the plane across Z.
 *
 * `power` is the superellipse exponent: 2 is an ellipse, 5 is a box with
 * soft corners. Starts at the bottom and runs anticlockwise seen from +Z.
 */
export function ring(
  z: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  count: number,
  power = 2.6,
): Vector3[] {
  const out: Vector3[] = [];
  for (let i = 0; i < count; i += 1) {
    const angle = -Math.PI / 2 + (i / count) * Math.PI * 2;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    out.push(
      new Vector3(
        cx + rx * Math.sign(c) * Math.abs(c) ** (2 / power),
        cy + ry * Math.sign(s) * Math.abs(s) ** (2 / power),
        z,
      ),
    );
  }
  return out;
}

function signedVolume(position: ArrayLike<number>, index: readonly number[]): number {
  let volume = 0;
  for (let i = 0; i < index.length; i += 3) {
    const a = (index[i] ?? 0) * 3;
    const b = (index[i + 1] ?? 0) * 3;
    const c = (index[i + 2] ?? 0) * 3;
    const ax = position[a] ?? 0;
    const ay = position[a + 1] ?? 0;
    const az = position[a + 2] ?? 0;
    const bx = position[b] ?? 0;
    const by = position[b + 1] ?? 0;
    const bz = position[b + 2] ?? 0;
    const cx = position[c] ?? 0;
    const cy = position[c + 1] ?? 0;
    const cz = position[c + 2] ?? 0;
    volume += ax * (by * cz - bz * cy) - ay * (bx * cz - bz * cx) + az * (bx * cy - by * cx);
  }
  return volume;
}

export interface LoftOptions {
  /** Close the first and last ring with a cap. On by default. */
  readonly caps?: boolean;
}

/**
 * A skin stretched over rings of points, each ring the same length.
 *
 * Smooth normals across the whole skin. The winding is worked out from the
 * volume enclosed, so a caller never has to think about which way round a
 * ring was drawn.
 */
export function loft(rings: readonly (readonly Vector3[])[], options: LoftOptions = {}): BufferGeometry {
  const caps = options.caps ?? true;
  const perRing = rings[0]?.length ?? 0;
  const positions: number[] = [];
  for (const points of rings) for (const p of points) positions.push(p.x, p.y, p.z);
  const index: number[] = [];
  for (let k = 0; k < rings.length - 1; k += 1) {
    for (let i = 0; i < perRing; i += 1) {
      const a = k * perRing + i;
      const b = k * perRing + ((i + 1) % perRing);
      const c = (k + 1) * perRing + i;
      const d = (k + 1) * perRing + ((i + 1) % perRing);
      index.push(a, c, b, b, c, d);
    }
  }
  if (caps) {
    const ends: readonly [number, boolean][] = [
      [0, true],
      [rings.length - 1, false],
    ];
    for (const [k, first] of ends) {
      const points = rings[k] ?? [];
      const centre = new Vector3();
      for (const p of points) centre.add(p);
      centre.multiplyScalar(1 / Math.max(1, points.length));
      const hub = positions.length / 3;
      positions.push(centre.x, centre.y, centre.z);
      for (let i = 0; i < perRing; i += 1) {
        const a = k * perRing + i;
        const b = k * perRing + ((i + 1) % perRing);
        if (first) index.push(hub, a, b);
        else index.push(hub, b, a);
      }
    }
  }
  if (signedVolume(positions, index) < 0) {
    for (let i = 0; i < index.length; i += 3) {
      const held = index[i + 1] ?? 0;
      index[i + 1] = index[i + 2] ?? 0;
      index[i + 2] = held;
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return geometry.toNonIndexed();
}

/** One station of a pod: where along Z, and the section there. */
export interface Section {
  readonly z: number;
  readonly cx?: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly power?: number;
}

/**
 * A panel drawn through sections along Z, with extra sections eased in
 * between so the skin is smooth rather than faceted at each one.
 */
export function pod(sections: readonly Section[], around = 16, between = 3): BufferGeometry {
  const zs = sections.map((s) => s.z);
  const cx = profile(sections.map((s) => [s.z, s.cx ?? 0]));
  const cy = profile(sections.map((s) => [s.z, s.cy]));
  const rx = profile(sections.map((s) => [s.z, s.rx]));
  const ry = profile(sections.map((s) => [s.z, s.ry]));
  const power = profile(sections.map((s) => [s.z, s.power ?? 2.6]));
  const sorted = [...zs].sort((a, b) => a - b);
  const rings: Vector3[][] = [];
  for (let i = 0; i < sorted.length - 1; i += 1) {
    const from = sorted[i] ?? 0;
    const to = sorted[i + 1] ?? 0;
    for (let k = 0; k < between; k += 1) {
      const z = from + ((to - from) * k) / between;
      rings.push(ring(z, cx(z), cy(z), rx(z), ry(z), around, power(z)));
    }
  }
  const end = sorted[sorted.length - 1] ?? 0;
  rings.push(ring(end, cx(end), cy(end), rx(end), ry(end), around, power(end)));
  return loft(rings);
}

/** A box with soft edges and corners, centred on the origin. */
export function softBox(
  width: number,
  height: number,
  depth: number,
  around = 12,
  power = 4.5,
): BufferGeometry {
  const bevel = Math.min(depth * 0.28, Math.min(width, height) * 0.3);
  const half = depth / 2;
  return pod(
    [
      { z: -half, cy: 0, rx: (width / 2) * 0.86, ry: (height / 2) * 0.82, power },
      { z: -half + bevel, cy: 0, rx: width / 2, ry: height / 2, power },
      { z: half - bevel, cy: 0, rx: width / 2, ry: height / 2, power },
      { z: half, cy: 0, rx: (width / 2) * 0.86, ry: (height / 2) * 0.82, power },
    ],
    around,
    1,
  );
}

const UP = new Vector3(0, 1, 0);

/** A straight round bar from one point to another. */
export function rod(
  from: readonly [number, number, number],
  to: readonly [number, number, number],
  radius: number,
  around = 8,
  endRadius = radius,
): BufferGeometry {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const length = a.distanceTo(b);
  const geometry = new CylinderGeometry(endRadius, radius, length, around, 1, false);
  const direction = b.clone().sub(a).normalize();
  quaternion.setFromUnitVectors(UP, direction);
  matrix.compose(a.clone().add(b).multiplyScalar(0.5), quaternion, new Vector3(1, 1, 1));
  geometry.applyMatrix4(matrix);
  return geometry;
}

/** A round bar bent through points. */
export function pipe(
  through: readonly (readonly [number, number, number])[],
  radius: number,
  around = 8,
  along = 16,
): BufferGeometry {
  const curve = new CatmullRomCurve3(
    through.map((p) => new Vector3(...p)),
    false,
    'centripetal',
  );
  return new TubeGeometry(curve, along, radius, around, false);
}

/** A ball, squashed to any proportions. */
export function blob(
  width: number,
  height: number,
  depth: number,
  around = 14,
  up = 10,
): BufferGeometry {
  const geometry = new SphereGeometry(0.5, around, up);
  geometry.scale(width, height, depth);
  return geometry;
}

/** A box, centred. */
export function box(width: number, height: number, depth: number): BufferGeometry {
  return new BoxGeometry(width, height, depth);
}

/** A hoop lying across X: a steering wheel, a rim stripe, a lamp bezel. */
export function hoop(radius: number, tube: number, around = 24, section = 8): BufferGeometry {
  const geometry = new TorusGeometry(radius, tube, section, around);
  geometry.rotateY(Math.PI / 2);
  return geometry;
}

/**
 * A shape turned about the X axis from a profile of (radius, x) pairs.
 *
 * `sweep` is how much of the full turn is made, in radians, starting at
 * `start` measured from straight up and going towards the nose: a mudguard
 * is a part turn of the same lathe a tyre is a full turn of.
 */
export function turned(
  outline: readonly Pair[],
  around: number,
  start = 0,
  sweep = Math.PI * 2,
): BufferGeometry {
  const geometry = new LatheGeometry(
    outline.map(([radius, x]) => new Vector2(radius, x)),
    around,
    start,
    sweep,
  );
  /* The lathe turns about Y with its seam on +Z. Laid over, its axis is X,
     its seam is straight up and it sweeps towards the nose. */
  geometry.applyMatrix4(matrix.set(0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1));
  geometry.computeVertexNormals();
  return geometry;
}

/** How many triangles a non-indexed geometry holds. */
export function trianglesOf(geometry: BufferGeometry): number {
  const position = geometry.getAttribute('position');
  if (position === undefined) return 0;
  return geometry.index === null ? position.count / 3 : geometry.index.count / 3;
}
