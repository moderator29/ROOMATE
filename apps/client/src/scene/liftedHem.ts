/**
 * The end of a trouser leg, made for whoever wears it.
 *
 * Cloth lifted off a raccoon ends crumpled over his own shoes, and that
 * crumple fits nobody else: stretched to another's ankle it stood out like a
 * torn bell. So the garment's file stops just under the knee, in one clean
 * ring, and the rest of the leg is built here: straight down from that ring
 * to a level edge, standing clear of the wearer's own shoe or paw all round,
 * closed inside, and moved as one with his ankle so that it cannot open in a
 * stride. It carries the colour of the cloth it hangs from.
 */

import { weld } from './clothGrid.ts';
import { jointAt, type SkinnedSurface } from './liftedReach.ts';

/** Cloth as it is drawn: everything a vertex has, and the triangles. */
export interface ClothMesh {
  readonly position: ArrayLike<number>;
  readonly normal: ArrayLike<number>;
  readonly uv: ArrayLike<number>;
  /** Four joint places a vertex, into `joints` as given to `hemLegs`. */
  readonly skinIndex: ArrayLike<number>;
  readonly skinWeight: ArrayLike<number>;
  readonly index: ArrayLike<number>;
}

/** A trouser leg is cut no higher over the knee joint than this; a jacket's hem is. */
const KNEE_OVER = 0.06;
/** Rings from the cut to the hem. */
const ROWS = 6;
/** A hem hangs as low as this against the ankle joint, and is taken up as far as this if his foot is broad. */
const LOWEST = -0.05;
const HIGHEST = 0.12;
const STEP = 0.01;
/** It may stand this much wider than the leg it hangs from before it is taken up instead. */
const WIDER = 0.035;
/** And over a sloping shoe or a broad paw no more than this. */
const WIDEST = 0.028;
/** The shoe is measured from this far under the hem: its top slopes in under it, and must not come through. */
const UNDER_IT = 0.03;
/** Clear of the shoe by this. */
const CLEAR = 0.016;
/** The front of a hem rests on the instep: higher than the back by this, the one break it has. */
const BREAK = 0.018;
/** His foot is measured round the ankle this many ways, out to this far from its joint: a tail hangs further. */
const SIDES = 24;
const NEAR = 0.32;
/** A shoe's heel, whichever joint moves it, comes no higher over the ankle joint than this. */
const HEEL = 0.03;
/** The dark inside: this far up, and this much smaller. */
const INSIDE_UP = 0.05;
const INSIDE_IN = 0.3;
/** Its rim lies just inside the hem's own edge, or the two would show through each other. */
const RIM_IN = 0.05;

/**
 * The cloth with its trouser legs finished on this wearer. `joints` names the
 * joints `skinIndex` counts in. Cloth with no open leg comes back as it was.
 * `dark` is the place on the map the inside of a sleeve is coloured from.
 */
export function hemLegs(
  cloth: ClothMesh,
  joints: readonly string[],
  body: SkinnedSurface,
  clothes: ArrayLike<number> | undefined,
  dark: readonly [number, number] | null,
): ClothMesh {
  const out = {
    position: Array.from(cloth.position),
    normal: Array.from(cloth.normal),
    uv: Array.from(cloth.uv),
    skinIndex: Array.from(cloth.skinIndex),
    skinWeight: Array.from(cloth.skinWeight),
    index: Array.from(cloth.index),
  };
  const before = out.index.length;
  for (const side of ['Left', 'Right'] as const) {
    const ankle = jointAt(body, `${side}Foot`);
    const shin = joints.indexOf(`${side}Leg`);
    const foot = joints.indexOf(`${side}Foot`);
    const knee = jointAt(body, `${side}Leg`);
    const loop = openLeg(cloth, ankle?.[0] ?? 0, (knee?.[1] ?? -Infinity) + KNEE_OVER);
    if (ankle === null || shin < 0 || foot < 0 || loop.length < 3) continue;
    const shoe = measure(body, clothes, side, ankle);
    finish(out, loop, ankle, shoe, shin, foot, dark);
  }
  return out.index.length === before ? cloth : out;
}

/** The open edge of a trouser leg, corner to corner: pairs of vertices as their own triangle has them. */
function openLeg(cloth: ClothMesh, aside: number, under: number): (readonly [number, number])[] {
  const welded = weld(cloth.position);
  const uses = new Map<string, number>();
  const key = (a: number, b: number): string => {
    const wa = welded[a] ?? 0;
    const wb = welded[b] ?? 0;
    return wa < wb ? `${String(wa)},${String(wb)}` : `${String(wb)},${String(wa)}`;
  };
  const edges: (readonly [number, number])[] = [];
  for (let t = 0; t < cloth.index.length; t += 3)
    for (let e = 0; e < 3; e += 1) {
      const a = cloth.index[t + e] ?? 0;
      const b = cloth.index[t + ((e + 1) % 3)] ?? 0;
      uses.set(key(a, b), (uses.get(key(a, b)) ?? 0) + 1);
      edges.push([a, b]);
    }
  /* By place, not by joint: the rigging gave the inside of a leg to the hips and the other leg. */
  const ofLeg = (v: number): boolean =>
    (cloth.position[v * 3 + 1] ?? 0) < under && (cloth.position[v * 3] ?? 0) * aside > 0;
  return edges.filter(([a, b]) => uses.get(key(a, b)) === 1 && ofLeg(a) && ofLeg(b));
}

interface Shoe {
  /** The middle of his ankle at a height. */
  readonly middle: (y: number) => readonly [number, number];
  /** How far from a middle his foot reaches this way round, anywhere at or over a height. */
  readonly reach: (y: number, middle: readonly [number, number]) => Float32Array;
}

/** His foot and shin near the ankle, without his own trousers. */
function measure(
  body: SkinnedSurface,
  clothes: ArrayLike<number> | undefined,
  side: string,
  ankle: readonly number[],
): Shoe {
  const points: (readonly [number, number, number])[] = [];
  /** His ankle with his own trousers on it: enough of it on every raccoon to find its middle. */
  const all: (readonly [number, number, number])[] = [];
  const footed = (v: number): boolean => {
    let share = 0;
    for (let k = 0; k < 4; k += 1) {
      const name = body.joints[body.skinIndex[v * 4 + k] ?? 0] ?? '';
      if (name.startsWith(side) && /tLeg$|Foot|Toe/.test(name))
        share += body.skinWeight[v * 4 + k] ?? 0;
    }
    return share > 0.5;
  };
  const shod = (v: number): boolean => {
    let share = 0;
    for (let k = 0; k < 4; k += 1)
      if (/Foot|Toe/.test(body.joints[body.skinIndex[v * 4 + k] ?? 0] ?? ''))
        share += body.skinWeight[v * 4 + k] ?? 0;
    return share > 0.5;
  };
  for (let t = 0; t < body.index.length / 3; t += 1) {
    const c = [0, 1, 2].map((k) => body.index[t * 3 + k] ?? 0);
    if (!c.every(footed)) continue;
    const at = (k: number, axis: number): number => body.position[(c[k] ?? 0) * 3 + axis] ?? 0;
    for (const [a, b, d] of SPREAD) {
      const p = [0, 1, 2].map((axis) => at(0, axis) * a + at(1, axis) * b + at(2, axis) * d);
      const [x = 0, y = 0, z = 0] = p;
      if (y < (ankle[1] ?? 0) + LOWEST - UNDER_IT || y > (ankle[1] ?? 0) + 2 * HIGHEST) continue;
      if (Math.hypot(x - (ankle[0] ?? 0), z - (ankle[2] ?? 0)) > NEAR) continue;
      all.push([x, y, z]);
      /* Shin fur is taken in under the cloth; a shoe is not, nor a heel the shin moves. */
      if (clothes?.[t] === 1 || (y > (ankle[1] ?? 0) + HEEL && !c.some(shod))) continue;
      points.push([x, y, z]);
    }
  }
  return {
    middle: (y) => {
      const level = all.filter((p) => p[1] >= y && p[1] < y + 0.06);
      if (level.length === 0) return [ankle[0] ?? 0, ankle[2] ?? 0];
      /* Between the outermost tenths: a tuft of tail the rigging gave to the shin is not his ankle. */
      const span = (axis: 0 | 2): number => {
        const sorted = level.map((p) => p[axis]).sort((p, q) => p - q);
        const at = (share: number): number => sorted[Math.floor(share * (sorted.length - 1))] ?? 0;
        return (at(0.1) + at(0.9)) / 2;
      };
      return [span(0), span(2)];
    },
    reach: (y, middle) => {
      const out = new Float32Array(SIDES);
      for (const [x, py, z] of points) {
        if (py < y) continue;
        const s = sideOf(x - middle[0], z - middle[1]);
        out[s] = Math.max(out[s] ?? 0, Math.hypot(x - middle[0], z - middle[1]));
      }
      return out;
    },
  };
}

/** Places over a triangle to measure it at. */
const SPREAD: readonly (readonly [number, number, number])[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [0.5, 0.5, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
  [1 / 3, 1 / 3, 1 / 3],
];

const turnOf = (x: number, z: number): number =>
  ((Math.atan2(z, x) / (2 * Math.PI) + 1) % 1) * SIDES;
const sideOf = (x: number, z: number): number => Math.floor(turnOf(x, z)) % SIDES;

/** Never less than was asked anywhere, and round: no step from one side to the next. */
function rounded(asked: Float32Array): Float32Array {
  const at = (from: Float32Array, s: number): number => from[(s + SIDES) % SIDES] ?? 0;
  const over = (reach: number, from: Float32Array, take: (a: number, b: number) => number) =>
    from.map((_, s) => {
      let sum = 0;
      for (let d = -reach; d <= reach; d += 1) sum = take(sum, at(from, s + d));
      return sum;
    });
  return over(3, over(3, asked, Math.max), (a, b) => a + b).map((sum) => sum / 7);
}

/** A value read between two sides. */
function between(from: Float32Array, turn: number): number {
  const a = Math.floor(turn - 0.5);
  const share = turn - 0.5 - a;
  return (
    (from[(a + SIDES) % SIDES] ?? 0) * (1 - share) + (from[(a + 1 + SIDES) % SIDES] ?? 0) * share
  );
}

interface Arrays {
  position: number[];
  normal: number[];
  uv: number[];
  skinIndex: number[];
  skinWeight: number[];
  index: number[];
}

function finish(
  out: Arrays,
  loop: readonly (readonly [number, number])[],
  ankle: readonly number[],
  shoe: Shoe,
  shin: number,
  foot: number,
  dark: readonly [number, number] | null,
): void {
  const corners = [...new Set(loop.flat())];
  const place = (v: number, axis: number): number => out.position[v * 3 + axis] ?? 0;
  const mean = (axis: number): number =>
    corners.reduce((sum, v) => sum + place(v, axis), 0) / corners.length;
  const top = [mean(0), mean(2)] as const;
  const girth =
    corners.reduce((sum, v) => sum + Math.hypot(place(v, 0) - top[0], place(v, 2) - top[1]), 0) /
    corners.length;

  /* As low as it can hang without standing wider than a straight leg: a broad foot takes it up. */
  let low = (ankle[1] ?? 0) + LOWEST;
  while (low < (ankle[1] ?? 0) + HIGHEST) {
    const most = Math.max(...shoe.reach(low, shoe.middle(low)));
    if (most + CLEAR <= girth + WIDER) break;
    low += STEP;
  }
  const middle = shoe.middle(low);
  const wide = rounded(
    shoe
      .reach(low - UNDER_IT, middle)
      .map((far) => Math.max(girth, Math.min(far + CLEAR, girth + WIDEST))),
  );

  /** A corner of the ring at `row`, hung from corner `v` of the cut. */
  const hang = (v: number, row: number): { at: number[]; out: number[] } => {
    const share = row / ROWS;
    const ease = share * share * (3 - 2 * share);
    const x = place(v, 0) - top[0];
    const z = place(v, 2) - top[1];
    const far = Math.hypot(x, z) || 1e-6;
    const wider = far + (between(wide, turnOf(x, z)) - far) * ease;
    /* Resting on the instep in front, and level behind it. */
    const front = Math.max(0, z / far);
    const y = place(v, 1) + (low + BREAK * front * front - place(v, 1)) * share;
    return {
      at: [
        top[0] + (middle[0] - top[0]) * ease + (x / far) * wider,
        y,
        top[1] + (middle[1] - top[1]) * ease + (z / far) * wider,
      ],
      out: [x / far, 0, z / far],
    };
  };
  const add = (
    at: readonly number[],
    normal: readonly number[],
    uv: readonly number[],
    weights: readonly (readonly [number, number])[],
  ): number => {
    const made = out.position.length / 3;
    out.position.push(at[0] ?? 0, at[1] ?? 0, at[2] ?? 0);
    out.normal.push(normal[0] ?? 0, normal[1] ?? 0, normal[2] ?? 0);
    out.uv.push(uv[0] ?? 0, uv[1] ?? 0);
    for (let k = 0; k < 4; k += 1) {
      out.skinIndex.push(weights[k]?.[0] ?? 0);
      out.skinWeight.push(weights[k]?.[1] ?? 0);
    }
    return made;
  };
  /** The ankle moves the hem, all of it alike; the cut keeps what moved it. */
  const pull = (v: number, share: number): (readonly [number, number])[] => {
    const sum = new Map<number, number>([
      [shin, 0.5 * share],
      [foot, 0.5 * share],
    ]);
    for (let k = 0; k < 4; k += 1) {
      const joint = out.skinIndex[v * 4 + k] ?? 0;
      sum.set(joint, (sum.get(joint) ?? 0) + (out.skinWeight[v * 4 + k] ?? 0) * (1 - share));
    }
    const four = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 4);
    const total = four.reduce((all, [, weight]) => all + weight, 0) || 1;
    return four.map(([joint, weight]) => [joint, weight / total] as const);
  };

  const centre =
    dark === null
      ? -1
      : add([middle[0], low + INSIDE_UP, middle[1]], [0, -1, 0], dark, [
          [shin, 0.5],
          [foot, 0.5],
        ]);
  for (const [a, b] of loop) {
    /* Each side of the loop keeps the two places on the map its own triangle had: a seam stays a seam. */
    const column = (v: number): number[] => {
      const uv = [out.uv[v * 2] ?? 0, out.uv[v * 2 + 1] ?? 0];
      const own = [0, 1, 2].map((axis) => out.normal[v * 3 + axis] ?? 0);
      return Array.from({ length: ROWS + 1 }, (_, row) => {
        const share = row / ROWS;
        const { at, out: away } = hang(v, row);
        const n = away.map((o, axis) => (own[axis] ?? 0) * (1 - share) + o * share);
        const length = Math.hypot(...n) || 1;
        return add(
          at,
          n.map((one) => one / length),
          uv,
          pull(v, share),
        );
      });
    };
    const left = column(a);
    const right = column(b);
    for (let row = 0; row < ROWS; row += 1) {
      const [la = 0, lb = 0] = left.slice(row, row + 2);
      const [ra = 0, rb = 0] = right.slice(row, row + 2);
      /* The open edge ran a to b; what hangs from it runs b to a, as its neighbour would. */
      out.index.push(ra, la, lb, ra, lb, rb);
    }
    if (dark === null) continue;
    const inside = (v: number, up: number, share: number): number => {
      const { at, out: away } = hang(v, ROWS);
      return add(
        [
          (at[0] ?? 0) + (middle[0] - (at[0] ?? 0)) * share,
          (at[1] ?? 0) + up,
          (at[2] ?? 0) + (middle[1] - (at[2] ?? 0)) * share,
        ],
        away.map((one) => -one),
        dark,
        pull(v, 1),
      );
    };
    const [ea, eb] = [inside(a, 0, RIM_IN), inside(b, 0, RIM_IN)];
    const [fa, fb] = [inside(a, INSIDE_UP, INSIDE_IN), inside(b, INSIDE_UP, INSIDE_IN)];
    out.index.push(eb, ea, fa, eb, fa, fb, fb, fa, centre);
  }
}
