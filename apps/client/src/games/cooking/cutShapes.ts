/**
 * What is on the board and what comes off it, as shapes: each food lies
 * along x with its front towards +x, at the knife, and any stretch of it can be asked
 * for, so a slice is truly that bit of that carrot.
 *
 * Every point knows how near it is to the edge of its cut face and which end
 * of the piece it is at, for the browning (`cutLook.ts`).
 */

import { BufferAttribute, BufferGeometry, Vector3 } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { CutForm } from '@roomate/content';
import { faces, strand, type At } from '../../scene/props/food/form.ts';
import { leaf } from '../../scene/props/food/produce.ts';
import { painted } from './kitchenShapes.ts';
import { KITCHEN } from './look.ts';

/** A point of the outline a knife leaves: across, then up, each about 1 at most. */
type Point = readonly [number, number];

interface Form {
  /** How many of them lie end to end in a load. */
  readonly each: number;
  /** Metres through, half way. */
  readonly thick: number;
  /** How thick at `u` along one of them, 0 its front and 1 its far end. */
  readonly along: (u: number) => number;
  readonly outline: readonly Point[];
  /** Nothing inside this share of it. */
  readonly hollow?: number;
  /** Where each strand of a bundle lies, metres across and up. */
  readonly strands?: readonly Point[];
}

const ring = (points: number, wobble: (a: number) => number = () => 1): readonly Point[] =>
  Array.from({ length: points }, (_, i) => {
    const a = (i / points) * Math.PI * 2;
    return [Math.sin(a) * wobble(a), Math.cos(a) * wobble(a)] as const;
  });

/** Full for most of it and round at each end, that much of it. */
const ends =
  (front: number, back: number) =>
  (u: number): number => {
    const near = Math.min(1, u / front);
    const far = Math.min(1, (1 - u) / back);
    return Math.sqrt(Math.max(0, near * (2 - near) * far * (2 - far)));
  };

const HALF_MUSHROOM: readonly Point[] = [
  [0, 0.78],
  [0.42, 0.7],
  [0.78, 0.42],
  [0.98, 0.04],
  [0.94, -0.18],
  [0.7, -0.24],
  [0.3, -0.22],
  [0.26, -0.6],
  [0.32, -0.92],
  [0, -0.95],
];
const MUSHROOM: readonly Point[] = [
  ...HALF_MUSHROOM,
  ...HALF_MUSHROOM.slice(1, -1)
    .reverse()
    .map(([x, y]): Point => [-x, y]),
];

const FORMS: Readonly<Record<CutForm, Form>> = {
  taper: {
    each: 1,
    thick: 0.039,
    along: (u) => ends(0.03, 0.05)(u) * (0.52 + 0.48 * u ** 0.6),
    outline: ring(16, (a) => 1 + Math.sin(a * 3) * 0.02),
  },
  log: { each: 1, thick: 0.037, along: ends(0.08, 0.08), outline: ring(16) },
  round: { each: 3, thick: 0.043, along: ends(0.5, 0.5), outline: ring(18) },
  pepper: {
    each: 3,
    thick: 0.044,
    along: ends(0.2, 0.26),
    outline: ring(24, (a) => 0.84 + 0.16 * Math.abs(Math.sin(a * 1.5)) ** 0.6),
    hollow: 0.8,
  },
  mushroom: { each: 4, thick: 0.043, along: ends(0.5, 0.5), outline: MUSHROOM },
  tuber: {
    each: 2,
    thick: 0.042,
    along: ends(0.42, 0.36),
    outline: ring(16, (a) => 1 + Math.sin(a * 2 + 1) * 0.07 + Math.sin(a * 3) * 0.04),
  },
  spindle: {
    each: 1,
    thick: 0.043,
    along: (u) => 0.12 + 0.88 * Math.sin(Math.PI * (0.06 + u * 0.88)) ** 0.7,
    outline: ring(16, (a) => 1 + Math.sin(a * 2) * 0.05),
  },
  stalks: {
    each: 1,
    thick: 0.0145,
    along: (u) => ends(0.03, 0.02)(u) * (u < 0.14 ? 1.12 : 1 - u * 0.12),
    outline: ring(9),
    strands: [
      [-0.029, -0.021],
      [0, -0.021],
      [0.029, -0.021],
      [-0.0145, 0.004],
      [0.0145, 0.004],
      [0, 0.027],
    ],
  },
  /* Whole along their length, pinched at both ends, and no green left on. */
  pods: {
    each: 1,
    thick: 0.0155,
    along: (u) => 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0, u))) ** 0.5,
    outline: ring(10, (a) => 1 + Math.abs(Math.cos(a * 2.5)) * 0.12),
    strands: [
      [-0.032, -0.02],
      [0, -0.02],
      [0.032, -0.02],
      [-0.016, 0.008],
      [0.016, 0.008],
    ],
  },
  /* Rolled up in themselves, ruffled at the edge. */
  leaves: {
    each: 1,
    thick: 0.04,
    along: (u) => ends(0.06, 0.3)(u) * (0.86 + 0.14 * Math.sin(u * 23)),
    outline: ring(36, (a) => 0.9 + 0.12 * Math.sin(a * 9) + 0.05 * Math.sin(a * 4 + 1)),
  },
  bulb: {
    each: 3,
    thick: 0.043,
    along: (u) => ends(0.42, 0.5)(u) * (u > 0.86 ? 0.8 : 1),
    outline: ring(24, (a) => 0.8 + 0.2 * Math.abs(Math.cos(a * 3)) ** 0.7),
  },
  /* Blunt where the leaf was, pointed at the other end. */
  berry: {
    each: 4,
    thick: 0.036,
    along: (u) => Math.sqrt(Math.min(1, u * 1.35)) * ends(0.02, 0.22)(u),
    outline: ring(14),
  },
  knob: {
    each: 1,
    thick: 0.04,
    along: (u) => ends(0.12, 0.14)(u) * (0.72 + 0.28 * Math.abs(Math.sin(u * 8.5 + 0.6))),
    outline: ring(16, (a) => 1 + Math.sin(a * 2 + 1) * 0.12),
  },
  banana: {
    each: 1,
    thick: 0.035,
    along: (u) => ends(0.1, 0.05)(u) * (u > 0.9 ? 0.42 : 1),
    outline: ring(15, (a) => 1 + Math.cos(a * 5) * 0.05),
  },
  block: {
    each: 1,
    thick: 0.036,
    along: () => 1,
    outline: ring(
      20,
      (a) => 1 / (Math.abs(Math.sin(a)) ** 7 + Math.abs(Math.cos(a)) ** 7) ** (1 / 7),
    ),
  },
};

/** How far through one is from the board to the top of it, halved. */
export function thickOf(form: CutForm): number {
  return FORMS[form].strands === undefined ? FORMS[form].thick : KITCHEN.food;
}

/** How wide the cut is there, metres: nothing at the very end of one. */
function wideAt({ each, thick, along }: Form, at: number, length: number): number {
  const one = length / each;
  const u = at / one - Math.floor(Math.min(at / one, each - 1e-6));
  return thick * along(Math.max(0, Math.min(1, u)));
}

/** Whether a slice took the end of one and the start of the next: two bits, which cannot stand up. */
export function isTwoBits(form: CutForm, from: number, to: number, length: number): boolean {
  const one = length / FORMS[form].each;
  return Math.floor((to - 0.08) / one) > Math.floor((from + 0.08) / one);
}

/** Whether the better cut of a slice is at its far end: that one goes up. */
export function farFaceUp(form: CutForm, from: number, to: number, length: number): boolean {
  return wideAt(FORMS[form], to, length) > wideAt(FORMS[form], from, length) * 1.1;
}

const STEP = 0.24;

/**
 * The stretch of a load from `from` to `to`, in perfect slices, `length`
 * being all of it. In metres, its middle at the origin.
 */
export function cutShape(form: CutForm, from: number, to: number, length: number): BufferGeometry {
  const { each, outline, hollow, strands } = FORMS[form];
  const one = length / each;
  const middle = (from + to) / 2;
  /* Close enough to be round, and always one exactly where two meet. */
  const stops = [from, to];
  for (let at = Math.ceil(from / STEP) * STEP; at < to; at += STEP) stops.push(at);
  for (let k = 1; k < each; k += 1) stops.push(k * one - 0.02, k * one, k * one + 0.02);
  const xs = [...new Set(stops.filter((at) => at >= from && at <= to))].sort((a, b) => a - b);

  const spots: number[] = [];
  const uvs: number[] = [];
  /** Nearness to the edge of the cut, and which end: -1 to 1. */
  const where: number[] = [];
  const turns: number[] = [];
  const point = (at: number, dx: number, dy: number, u: number, v: number, rim: number): number => {
    spots.push((middle - at) * KITCHEN.slice, dy, dx);
    uvs.push(u, v);
    where.push(rim, ((middle - at) * 2) / Math.max(0.01, to - from));
    return spots.length / 3 - 1;
  };
  const n = outline.length;
  const wide = (at: number): number => wideAt(FORMS[form], at, length);
  /** The food's own picture: its left half is the cut, its right half the skin. */
  const skin = (at: number, i: number): Point => [0.505 + 0.49 * ((at / one) % 1.0001), i / n];

  for (const [sx, sy] of strands ?? [[0, 0] as const]) {
    const shell = (share: number, inside: boolean): void => {
      const first = spots.length / 3;
      for (const at of xs) {
        const r = wide(at) * share;
        for (let i = 0; i <= n; i += 1) {
          const [px, py] = outline[i % n] ?? [0, 0];
          const [u, v] = inside ? [0.25 + px * 0.2, 0.5 + py * 0.4] : skin(at, i);
          point(at, sx + px * r, sy + py * r, u, v, inside ? 0.4 : 1);
        }
      }
      for (let k = 0; k + 1 < xs.length; k += 1) {
        for (let i = 0; i < n; i += 1) {
          const a = first + k * (n + 1) + i;
          const [b, c, d] = [a + 1, a + n + 1, a + n + 2];
          if (inside) turns.push(a, c, b, b, c, d);
          else turns.push(a, b, c, b, d, c);
        }
      }
    };
    shell(1, false);
    if (hollow !== undefined) shell(hollow, true);

    for (const [at, faces] of [
      [from, -1],
      [to, 1],
    ] as const) {
      const r = wide(at);
      if (r < 0.002) continue;
      /* The rim, a ring just inside it that stands a hair proud, and the middle. */
      const shares = hollow === undefined ? [1, 0.88, 0] : [1, (1 + hollow) / 2, hollow];
      const rows = shares.map((share, row) =>
        Array.from({ length: n }, (_, i) => {
          const [px, py] = outline[i] ?? [0, 0];
          const proud = row === 0 ? 0 : faces * 0.03;
          return point(
            at + proud,
            sx + px * r * share,
            sy + py * r * share,
            0.25 + px * share * 0.245,
            0.5 + py * share * 0.49,
            share,
          );
        }),
      );
      for (let row = 0; row + 1 < rows.length; row += 1) {
        const [out, into] = [rows[row] ?? [], rows[row + 1] ?? []];
        for (let i = 0; i < n; i += 1) {
          const j = (i + 1) % n;
          const [a, b, c, d] = [out[i] ?? 0, out[j] ?? 0, into[i] ?? 0, into[j] ?? 0];
          if (faces === 1) turns.push(a, b, d, ...(shares[row + 1] === 0 ? [] : [a, d, c]));
          else turns.push(a, d, b, ...(shares[row + 1] === 0 ? [] : [a, c, d]));
        }
      }
    }
  }
  const shape = new BufferGeometry();
  shape.setAttribute('position', new BufferAttribute(new Float32Array(spots), 3));
  shape.setAttribute('uv', new BufferAttribute(new Float32Array(uvs), 2));
  shape.setAttribute('where', new BufferAttribute(new Float32Array(where), 2));
  /* It was built facing the other way along x. */
  for (let i = 0; i < turns.length; i += 3) {
    [turns[i + 1], turns[i + 2]] = [turns[i + 2] ?? 0, turns[i + 1] ?? 0];
  }
  shape.setIndex(turns);
  shape.computeVertexNormals();
  smoothSeams(shape);
  return shape;
}

/** Skin meets skin with no crease where its picture wraps round. */
function smoothSeams(shape: BufferGeometry): void {
  const [spots, out, where] = ['position', 'normal', 'where'].map((name) =>
    shape.getAttribute(name),
  );
  if (spots === undefined || out === undefined || where === undefined) return;
  const sums = new Map<string, Vector3>();
  const key = (i: number): string =>
    [spots.getX(i), spots.getY(i), spots.getZ(i)].map((v) => v.toFixed(5)).join() +
    /* Two faces of an edge stay two faces: only like-facing points are joined. */
    [out.getX(i) > 0.75, out.getX(i) < -0.75].join();
  for (let i = 0; i < spots.count; i += 1) {
    const at = key(i);
    const sum = sums.get(at) ?? new Vector3();
    sums.set(at, sum.add(new Vector3(out.getX(i), out.getY(i), out.getZ(i))));
  }
  const keys = Array.from({ length: spots.count }, (_, i) => key(i));
  keys.forEach((at, i) => {
    const sum = sums.get(at)?.clone().normalize();
    if (sum !== undefined) out.setXYZ(i, sum.x, sum.y, sum.z);
  });
}

/**
 * What is still on the far end of it: a carrot's leaves, a spring onion's
 * blades, a stalk. From the origin away along -x. Null for what has none.
 */
export function crownShape(itemId: string, form: CutForm): BufferGeometry | null {
  if (itemId === 'carrot-bunch') {
    const stems: BufferGeometry[] = [];
    const leaves: (readonly At[])[] = [];
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const tip: At = [-0.1 - (i % 3) * 0.012, Math.sin(a) * 0.028 + 0.012, Math.cos(a) * 0.034];
      stems.push(strand([[0, 0, 0], [-0.04, tip[1] * 0.35, tip[2] * 0.35], tip], 0.0032, 4, 5));
      for (let k = 0; k < 5; k += 1) {
        const root = new Vector3(...tip).multiplyScalar(0.45 + k * 0.13);
        for (const hand of [-1, 1]) {
          const end = root
            .clone()
            .add(new Vector3(-0.024, Math.cos(a) * 0.022 * hand, -Math.sin(a) * 0.022 * hand));
          leaves.push(...leaf(root, end, new Vector3(0.005, 0.005 * hand, 0.005)));
        }
      }
    }
    return merged([
      ...stems.map((one) => painted(one, '#6fa03a')),
      painted(faces(leaves), '#4a9434'),
    ]);
  }
  if (form === 'stalks') {
    const blades = [-2, -1, 0, 1, 2, 3].flatMap((k) =>
      leaf(
        new Vector3(0.004, (k % 2) * 0.012 - 0.004, k * 0.009),
        new Vector3(-0.12 - (k % 3) * 0.02, 0.01 + (k % 2) * 0.02, k * 0.018),
        new Vector3(0, 0.003, 0.0075),
      ),
    );
    return painted(faces(blades), '#4c9440');
  }
  if (form !== 'pepper' && itemId !== 'chilli-pepper') return null;
  return painted(
    strand(
      [
        [0.012, 0, 0],
        [-0.012, 0.003, 0],
        [-0.03, 0.012, 0.004],
      ],
      0.0055,
      5,
      7,
    ),
    '#5d9238',
  );
}

/** One shape of several: corners and colours only, unindexed as `painted` leaves them. */
function merged(parts: readonly BufferGeometry[]): BufferGeometry {
  for (const part of parts) if (part.getAttribute('uv') !== undefined) part.deleteAttribute('uv');
  return mergeGeometries([...parts]);
}
