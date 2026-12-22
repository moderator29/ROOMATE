/**
 * How the shop's goods are shaped: turned on a wheel, pressed into a soft
 * box, cut from a sheet, bent from wire and sewn from cloth.
 *
 * Every shape carries its own smooth shading, with a hard line kept only
 * where the outline really turns a corner (a rim, a base, a shoulder), and
 * its own 0 to 1 texture square. Metres, standing on zero, front to +z.
 */

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Path,
  Shape,
  TubeGeometry,
  Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

export type At = readonly [number, number, number];
/** An outline to turn: radius, then height. */
export type Outline = readonly (readonly [number, number])[];
/** A corner of an outline, and how far its rounding reaches along each side. */
export type Corner = readonly [radius: number, height: number, round?: number];

/** A small seeded dice, so a plant is the same plant every time. */
export function dice(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

/**
 * Rounds the corners of an outline. A corner with no `round` stays sharp;
 * one with it is eased over that many metres of each side it joins.
 */
export function eased(corners: readonly Corner[], steps: number): Outline {
  const out: [number, number][] = [];
  corners.forEach((corner, i) => {
    const [x, y, round = 0] = corner;
    const before = corners[i - 1];
    const after = corners[i + 1];
    if (round <= 0 || before === undefined || after === undefined || steps < 1) {
      out.push([x, y]);
      return;
    }
    const [ax, ay] = [before[0] - x, before[1] - y];
    const [bx, by] = [after[0] - x, after[1] - y];
    const [al, bl] = [Math.hypot(ax, ay), Math.hypot(bx, by)];
    const reach = Math.min(round, al * 0.5, bl * 0.5);
    const from: [number, number] = [x + (ax / al) * reach, y + (ay / al) * reach];
    const to: [number, number] = [x + (bx / bl) * reach, y + (by / bl) * reach];
    for (let s = 0; s <= steps; s += 1) {
      const t = s / steps;
      const [p, q, r] = [(1 - t) ** 2, 2 * t * (1 - t), t ** 2];
      out.push([p * from[0] + q * x + r * to[0], p * from[1] + q * y + r * to[1]]);
    }
  });
  return out;
}

/** How a turned shape departs from a plain circle. */
export interface Section {
  /** Depth over width: a flask is 0.6, a round bottle 1. */
  readonly deep?: number;
  /** 2 is round; 4 and up is a box with soft corners. */
  readonly square?: number;
  /** Only this much of the way round, radians, centred on +z: a patch for a label. */
  readonly arc?: number;
}

/** Radians two neighbouring sides of an outline may differ by and still be one smooth surface. */
const CREASE = 0.62;

const sway = (v: number, power: number): number => Math.sign(v) * Math.abs(v) ** power;

/**
 * Turns an outline about the upright. Runs up the outside, then down the
 * inside for anything hollow. Smooth where the outline is, creased where it
 * corners, closed at the middle with a single point.
 */
export function spun(outline: Outline, around: number, section: Section = {}): BufferGeometry {
  const { deep = 1, square = 2, arc } = section;
  /* Each row is one ring; a creased corner is two rings in one place. */
  const rows: { r: number; y: number; v: number }[] = [];
  const turn = (i: number): number => {
    const [a, b, c] = [outline[i - 1], outline[i], outline[i + 1]];
    if (a === undefined || b === undefined || c === undefined) return 0;
    const first = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const second = Math.atan2(c[1] - b[1], c[0] - b[0]);
    const gap = Math.abs(second - first);
    return Math.min(gap, Math.PI * 2 - gap);
  };
  let run = 0;
  const lengths = outline.map((point, i) => {
    const before = outline[i - 1];
    if (before !== undefined) run += Math.hypot(point[0] - before[0], point[1] - before[1]);
    return run;
  });
  outline.forEach(([r, y], i) => {
    const v = run === 0 ? 0 : (lengths[i] ?? 0) / run;
    rows.push({ r, y, v });
    if (turn(i) > CREASE) rows.push({ r, y, v });
  });

  const full = arc === undefined;
  const sweep = arc ?? Math.PI * 2;
  /* Zero is the front; turning runs towards +x. */
  const ways = Array.from({ length: around + 1 }, (_, i): [number, number] => {
    const a = full ? (i / around) * sweep : -sweep / 2 + (i / around) * sweep;
    return [sway(Math.sin(a), 2 / square), sway(Math.cos(a), 2 / square) * deep];
  });
  /*
   * How far round the skin each point is: even steps of angle are uneven steps
   * along a squared side, and a label laid by angle has its letters pulled apart.
   */
  let walked = 0;
  const along = ways.map(([x, z], i) => {
    const [x0, z0] = ways[i - 1] ?? [x, z];
    walked += Math.hypot(x - x0, z - z0);
    return walked;
  });
  const spots: number[] = [];
  const uvs: number[] = [];
  for (const { r, y, v } of rows) {
    ways.forEach(([x, z], i) => {
      spots.push(x * r, y, z * r);
      uvs.push((along[i] ?? 0) / walked, v);
    });
  }
  const ring = around + 1;
  const index: number[] = [];
  for (let j = 0; j < rows.length - 1; j += 1) {
    const [low, high] = [rows[j], rows[j + 1]];
    if (low === undefined || high === undefined) continue;
    /* The two rings of a crease share a place: nothing to draw between them. */
    if (low.r === high.r && low.y === high.y) continue;
    for (let i = 0; i < around; i += 1) {
      const [a, b] = [j * ring + i, j * ring + i + 1];
      const [c, d] = [a + ring, b + ring];
      if (low.r > 1e-7) index.push(a, b, d);
      if (high.r > 1e-7) index.push(a, d, c);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(spots, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();

  const normal = shape.getAttribute('normal');
  const sum = new Vector3();
  const other = new Vector3();
  rows.forEach(({ r }, j) => {
    if (r <= 1e-7) {
      /* A point on the middle: every corner of it looks the same way. */
      sum.set(0, 0, 0);
      for (let i = 0; i <= around; i += 1) sum.add(other.fromBufferAttribute(normal, j * ring + i));
      sum.set(0, Math.sign(sum.y) || 1, 0);
      for (let i = 0; i <= around; i += 1) normal.setXYZ(j * ring + i, sum.x, sum.y, sum.z);
    } else if (full) {
      /* Where the turn closes, the first and last points are one. */
      sum.fromBufferAttribute(normal, j * ring);
      sum.add(other.fromBufferAttribute(normal, j * ring + around)).normalize();
      normal.setXYZ(j * ring, sum.x, sum.y, sum.z);
      normal.setXYZ(j * ring + around, sum.x, sum.y, sum.z);
    }
  });
  return shape;
}

/** A box with its edges taken off, middle at `at`. Far off, a plain box. */
export const block = (size: At, edge: number, at: At, fine = true, cuts = 2): BufferGeometry =>
  (fine
    ? new RoundedBoxGeometry(
        size[0],
        size[1],
        size[2],
        cuts,
        Math.min(edge, size[0] / 2, size[1] / 2, size[2] / 2),
      )
    : new BoxGeometry(size[0], size[1], size[2])
  ).translate(...at);

/** The line a rod runs along, for hanging things on it. */
export const run = (points: readonly At[], closed = false): CatmullRomCurve3 =>
  new CatmullRomCurve3(
    points.map((p) => new Vector3(...p)),
    closed,
    'catmullrom',
    0.5,
  );

/** A rod or a wire through points, round in section. */
export function rod(
  points: readonly At[],
  thick: number,
  along: number,
  around = 6,
  closed = false,
): BufferGeometry {
  return new TubeGeometry(run(points, closed), along, thick, around, closed);
}

/** A ring lying flat: a rim, a band, a coaster's edge. */
export function hoop(
  radius: number,
  thick: number,
  y: number,
  around: number,
  sides = 5,
): BufferGeometry {
  const points: At[] = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2;
    return [Math.sin(a) * radius, y, Math.cos(a) * radius];
  });
  return rod(points, thick, around, sides, true);
}

/**
 * A flat shape with thickness and softened edges, cut from its outline in x
 * and y and centred on z: a board, a blade, a guitar's body.
 */
export function cut(
  outline: readonly (readonly [number, number])[],
  thick: number,
  bevel: number,
  fine = true,
  holes: readonly (readonly (readonly [number, number])[])[] = [],
): BufferGeometry {
  const trace = <T extends Path>(path: T, points: readonly (readonly [number, number])[]): T => {
    points.forEach(([x, y], i) => {
      if (i === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    });
    path.closePath();
    return path;
  };
  const shape = trace(new Shape(), outline);
  for (const hole of holes) shape.holes.push(trace(new Path(), hole));
  const edge = fine ? Math.min(bevel, thick / 2.01) : 0;
  const made = new ExtrudeGeometry(shape, {
    depth: thick - edge * 2,
    bevelEnabled: edge > 0,
    bevelThickness: edge,
    bevelSize: edge,
    bevelOffset: -edge,
    bevelSegments: 2,
    curveSegments: 1,
  });
  return made.translate(0, 0, -(thick - edge * 2) / 2);
}

/** Points round a rectangle with rounded corners, for `cut`. */
export function roundedRect(
  wide: number,
  tall: number,
  corner: number,
  steps = 5,
): [number, number][] {
  const r = Math.min(corner, wide / 2, tall / 2);
  const out: [number, number][] = [];
  const centres: readonly (readonly [number, number, number])[] = [
    [wide / 2 - r, tall / 2 - r, 0],
    [-wide / 2 + r, tall / 2 - r, Math.PI / 2],
    [-wide / 2 + r, -tall / 2 + r, Math.PI],
    [wide / 2 - r, -tall / 2 + r, Math.PI * 1.5],
  ];
  for (const [cx, cy, from] of centres) {
    for (let s = 0; s <= steps; s += 1) {
      const a = from + (s / steps) * (Math.PI / 2);
      out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]);
    }
  }
  return out;
}

/** Points round an ellipse, for `cut`. */
export const oval = (rx: number, ry: number, steps: number): [number, number][] =>
  Array.from({ length: steps }, (_, i) => {
    const a = (i / steps) * Math.PI * 2;
    return [Math.cos(a) * rx, Math.sin(a) * ry];
  });

/** A sheet of rows and columns, placed point by point; `u` and `v` run 0 to 1. */
export function sheet(
  across: number,
  up: number,
  place: (u: number, v: number) => At,
): BufferGeometry {
  const spots: number[] = [];
  const uvs: number[] = [];
  for (let j = 0; j <= up; j += 1) {
    for (let i = 0; i <= across; i += 1) {
      const [u, v] = [i / across, j / up];
      spots.push(...place(u, v));
      uvs.push(u, v);
    }
  }
  const index: number[] = [];
  const row = across + 1;
  for (let j = 0; j < up; j += 1) {
    for (let i = 0; i < across; i += 1) {
      const a = j * row + i;
      index.push(a, a + 1, a + row + 1, a, a + row + 1, a + row);
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(spots, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/**
 * A stuffed cushion: two skins sewn at the edge, fullest in the middle, its
 * corners drawn in a little the way a real one's are. Lies in x and y, its
 * thickness along z, middle at zero.
 */
export function pillow(wide: number, tall: number, plump: number, fine: boolean): BufferGeometry[] {
  const n = fine ? 10 : 3;
  const skin = (side: 1 | -1): BufferGeometry =>
    sheet(n, n, (u, v) => {
      const [a, b] = [u * 2 - 1, v * 2 - 1];
      const fill = Math.max(0, (1 - a * a) * (1 - b * b)) ** 0.55;
      /* The corners pull in: the stuffing takes the cloth with it. */
      const draw = 1 - 0.07 * a * a * b * b - 0.035 * (a * a + b * b);
      return [((side * a * wide) / 2) * draw, ((b * tall) / 2) * draw, (side * fill * plump) / 2];
    });
  return [skin(1), skin(-1)];
}

/** The line a cushion's seam runs along, for its piping. */
export function seam(wide: number, tall: number, steps: number): At[] {
  const out: At[] = [];
  const edge = (a: number, b: number): At => {
    const draw = 1 - 0.07 * a * a * b * b - 0.035 * (a * a + b * b);
    return [((a * wide) / 2) * draw, ((b * tall) / 2) * draw, 0];
  };
  for (let i = 0; i < steps; i += 1) out.push(edge(-1 + (2 * i) / steps, -1));
  for (let i = 0; i < steps; i += 1) out.push(edge(1, -1 + (2 * i) / steps));
  for (let i = 0; i < steps; i += 1) out.push(edge(1 - (2 * i) / steps, 1));
  for (let i = 0; i < steps; i += 1) out.push(edge(-1, 1 - (2 * i) / steps));
  return out;
}

/** The same sheet seen from behind: its faces wound the other way, its shading turned. */
function turnedOver(shape: BufferGeometry): BufferGeometry {
  const back = shape.clone();
  const index = back.getIndex();
  if (index !== null) {
    for (let i = 0; i < index.count; i += 3) {
      const [b, c] = [index.getX(i + 1), index.getX(i + 2)];
      index.setX(i + 1, c);
      index.setX(i + 2, b);
    }
  }
  const normals = back.getAttribute('normal');
  for (let i = 0; i < normals.count; i += 1) {
    normals.setXYZ(i, -normals.getX(i), -normals.getY(i), -normals.getZ(i));
  }
  return back;
}

/**
 * A leaf: a blade that widens and comes to a point, creased along its rib
 * and drooping towards the tip. Grows from zero along +y and bends to +z.
 * Both faces are drawn.
 */
export function leaf(
  long: number,
  wide: number,
  droop: number,
  fine: boolean,
  fold = 0.28,
  rows = 6,
): BufferGeometry[] {
  const [across, up] = fine ? [2, rows] : [2, 2];
  const face = sheet(across, up, (u, v) => {
    const a = u * 2 - 1;
    const half = (wide / 2) * Math.sin(Math.PI * Math.min(1, v * 0.92 + 0.08)) ** 0.75;
    const bend = droop * v * v;
    return [
      a * half,
      long * v * Math.cos(bend * 0.6),
      long * bend * 0.6 + Math.abs(a) * half * fold,
    ];
  });
  return [face, turnedOver(face)];
}

/**
 * Moves every point of a shape, then works its shading out again. Points that
 * were one smooth place before (where a turned shape closes on itself) are
 * shaded as one again, so no line runs down the front of it.
 */
export function pushed(shape: BufferGeometry, move: (at: Vector3) => void): BufferGeometry {
  const spots = shape.getAttribute('position');
  const before = shape.getAttribute('normal');
  const at = new Vector3();
  const one = new Map<string, number[]>();
  for (let i = 0; i < spots.count; i += 1) {
    const key = [
      ...at.fromBufferAttribute(spots, i).toArray(),
      ...new Vector3().fromBufferAttribute(before, i).toArray(),
    ]
      .map((n) => Math.round(n * 2e4))
      .join(' ');
    const same = one.get(key);
    if (same === undefined) one.set(key, [i]);
    else same.push(i);
    move(at);
    spots.setXYZ(i, at.x, at.y, at.z);
  }
  shape.computeVertexNormals();
  const normals = shape.getAttribute('normal');
  const sum = new Vector3();
  for (const same of one.values()) {
    if (same.length === 1) continue;
    sum.set(0, 0, 0);
    for (const i of same) sum.add(at.fromBufferAttribute(normals, i));
    if (sum.lengthSq() < 1e-9) continue;
    sum.normalize();
    for (const i of same) normals.setXYZ(i, sum.x, sum.y, sum.z);
  }
  return shape;
}

/** Shades a shape from point to point; the part's own colour is multiplied in. */
export function toned(shape: BufferGeometry, tone: (at: Vector3) => number): BufferGeometry {
  const spots = shape.getAttribute('position');
  const data = new Float32Array(spots.count * 3);
  const at = new Vector3();
  const grey = new Color();
  for (let i = 0; i < spots.count; i += 1) {
    const k = Math.min(1, Math.max(0, tone(at.fromBufferAttribute(spots, i))));
    /* Stored the way the renderer works, so half is half as bright to the eye. */
    grey.setRGB(k, k, k).convertSRGBToLinear();
    data[i * 3] = grey.r;
    data[i * 3 + 1] = grey.g;
    data[i * 3 + 2] = grey.b;
  }
  shape.setAttribute('color', new BufferAttribute(data, 3));
  return shape;
}

/** Darker where a thing meets what it stands on: the shade that seats it. */
export const seated = (shape: BufferGeometry, tall: number, deep = 0.16): BufferGeometry =>
  toned(shape, (at) => 1 - deep * Math.max(0, 1 - at.y / (tall * 0.22)) ** 2);

/** A round face looking to +z, its picture laid square across it: a clock, a speaker. */
export function roundel(radius: number, around: number, at: At): BufferGeometry {
  const spots: number[] = [at[0], at[1], at[2]];
  const uvs: number[] = [0.5, 0.5];
  for (let i = 0; i <= around; i += 1) {
    const a = (i / around) * Math.PI * 2;
    spots.push(at[0] + Math.cos(a) * radius, at[1] + Math.sin(a) * radius, at[2]);
    uvs.push(0.5 + Math.cos(a) * 0.5, 0.5 + Math.sin(a) * 0.5);
  }
  const index: number[] = [];
  for (let i = 1; i <= around; i += 1) index.push(0, i, i + 1);
  const shape = new BufferGeometry();
  shape.setAttribute('position', new Float32BufferAttribute(spots, 3));
  shape.setAttribute('uv', new Float32BufferAttribute(uvs, 2));
  shape.setIndex(index);
  shape.computeVertexNormals();
  return shape;
}

/** A flat label facing +z; its own square runs 0 to 1. */
export function flat(wide: number, tall: number, at: At): BufferGeometry {
  return sheet(1, 1, (u, v) => [at[0] + (u - 0.5) * wide, at[1] + (v - 0.5) * tall, at[2]]);
}

/** Lifts a label clear of what it is stuck on, so the two never fight. */
export const PROUD = 0.0009;

/** A label round the front of something turned: `arc` radians, bottom to top. */
export function wrapped(
  radius: number,
  low: number,
  high: number,
  arc: number,
  steps: number,
  section: Section = {},
  topRadius = radius,
): BufferGeometry {
  return spun(
    [
      [radius + PROUD, low],
      [topRadius + PROUD, high],
    ],
    steps,
    { ...section, arc },
  );
}

/** Turns a shape and sets it down somewhere. Angles in radians, X then Y then Z. */
export function set(shape: BufferGeometry, at: At, turn: At = [0, 0, 0], size = 1): BufferGeometry {
  if (size !== 1) shape.scale(size, size, size);
  if (turn[0] !== 0) shape.rotateX(turn[0]);
  if (turn[1] !== 0) shape.rotateY(turn[1]);
  if (turn[2] !== 0) shape.rotateZ(turn[2]);
  return shape.translate(...at);
}
