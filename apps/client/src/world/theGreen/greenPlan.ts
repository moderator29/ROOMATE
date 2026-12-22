/**
 * The Green's plan, turned into what the client draws and walks on: the
 * shore and the paths as curves, the height of the ground, what a raccoon
 * cannot walk through, where the trees stand and where the people, the tubs
 * and the ducks are at any second. Pure: the same on every device, and
 * tested without a renderer.
 */

import {
  GREEN_BENCHES,
  GREEN_DUCKS,
  GREEN_PATROL,
  GREEN_PLAN,
  GREEN_SEAT,
  GREEN_TREES,
  GREEN_TUBS,
  greenBearing,
  greenPoint,
  type GreenPoint,
  type SpeciesId,
  type TowerFacade,
} from '@roomate/content';
import type { Bounds, Obstacles } from '@roomate/sim';
import {
  towerBoxes,
  type CameraBlocker,
  type CityTower,
  type PlantRecord,
  type TowerBox,
} from '@roomate/world';
import { fbm2, hash2 } from '../districts/noise.ts';

const G = GREEN_PLAN;

export interface P {
  readonly x: number;
  readonly z: number;
}

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** A Catmull-Rom curve through the points, `each` pieces between two of them. */
export function curve(points: readonly P[], closed: boolean, each = 8): P[] {
  const n = points.length;
  const at = (i: number): P => {
    const index = closed ? ((i % n) + n) % n : Math.min(n - 1, Math.max(0, i));
    return points[index] ?? { x: 0, z: 0 };
  };
  const out: P[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let k = 0; k < each; k++) {
      const t = k / each;
      const blend = (p: number, q: number, r: number, s: number): number =>
        0.5 *
        (2 * q +
          (r - p) * t +
          (2 * p - 5 * q + 4 * r - s) * t * t +
          (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: blend(a.x, b.x, c.x, d.x), z: blend(a.z, b.z, c.z, d.z) });
    }
  }
  if (!closed) out.push(at(n - 1));
  return out;
}

/** Metres from a point to a line of points. */
export function distanceTo(line: readonly P[], closed: boolean, x: number, z: number): number {
  let best = Infinity;
  const last = closed ? line.length : line.length - 1;
  for (let i = 0; i < last; i++) {
    const a = line[i];
    const b = line[(i + 1) % line.length];
    if (a === undefined || b === undefined) continue;
    const dx = b.x - a.x;
    const dz = b.z - a.z;
    const length = dx * dx + dz * dz;
    const t =
      length === 0 ? 0 : Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / length));
    const ex = x - a.x - dx * t;
    const ez = z - a.z - dz * t;
    best = Math.min(best, ex * ex + ez * ez);
  }
  return Math.sqrt(best);
}

function inside(line: readonly P[], x: number, z: number): boolean {
  let odd = false;
  for (let i = 0, j = line.length - 1; i < line.length; j = i++) {
    const a = line[i];
    const b = line[j];
    if (a === undefined || b === undefined) continue;
    if (a.z > z !== b.z > z && x < ((b.x - a.x) * (z - a.z)) / (b.z - a.z) + a.x) odd = !odd;
  }
  return odd;
}

export const SHORE: readonly P[] = curve(
  G.shore.map((point) => greenPoint(point)),
  true,
);

/** The path round the lake: the shore, pushed outward and smoothed. */
export const LOOP: readonly P[] = (() => {
  const pushed = SHORE.map((p, i): P => {
    const a = SHORE[(i + SHORE.length - 5) % SHORE.length] ?? p;
    const b = SHORE[(i + 5) % SHORE.length] ?? p;
    const length = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    const nx = (b.z - a.z) / length;
    const nz = -(b.x - a.x) / length;
    const out = inside(SHORE, p.x + nx, p.z + nz) ? -1 : 1;
    return { x: p.x + nx * out * G.loop.out, z: p.z + nz * out * G.loop.out };
  });
  /* Behind the boathouse, not through it: the path takes the landward side. */
  const h = house();
  const kept = pushed.filter((p) => {
    const l = h.local(p.x, p.z);
    return !(Math.abs(l.x) < 7.6 && l.z < 7 && l.z > -13);
  });
  const back = curve(
    [
      [9.6, -3],
      [8.3, -6.6],
      [7.8, -10.4],
      [6.3, -13.8],
      [3.6, -15.8],
      [1.4, -17.2],
    ].map(([x = 0, z = 0]) => h.world(x, z)),
    false,
    4,
  );
  /* Put the detour where the shore's own points were taken out. */
  let cut = 0;
  let widest = 0;
  kept.forEach((p, i) => {
    const next = kept[(i + 1) % kept.length] ?? p;
    const gap = Math.hypot(next.x - p.x, next.z - p.z);
    if (gap > widest) {
      widest = gap;
      cut = i;
    }
  });
  const from = kept[cut];
  const first = back[0];
  const last = back[back.length - 1];
  if (from === undefined || first === undefined || last === undefined) return kept;
  const forward =
    Math.hypot(from.x - first.x, from.z - first.z) < Math.hypot(from.x - last.x, from.z - last.z);
  const detour = forward ? back : [...back].reverse();
  const coarse = [...kept.slice(0, cut + 1), ...detour, ...kept.slice(cut + 1)];
  let line: P[] = coarse;
  for (let pass = 0; pass < 3; pass++) {
    line = line.map((p, i) => {
      const a = line[(i + line.length - 1) % line.length] ?? p;
      const b = line[(i + 1) % line.length] ?? p;
      return { x: (a.x + 2 * p.x + b.x) / 4, z: (a.z + 2 * p.z + b.z) / 4 };
    });
  }
  return line;
})();

export const WALK: readonly P[] = curve(
  G.walk.through.map((point) => greenPoint(point)),
  false,
);

/** The boathouse's own frame: +x to its right, +z out over the lake from its front. */
export function house(): {
  readonly at: P;
  readonly turn: number;
  readonly world: (x: number, z: number) => P;
  readonly local: (x: number, z: number) => P;
} {
  const at = greenPoint(G.boathouse.at);
  const turn = greenBearing(Math.PI + G.boathouse.turn);
  const sin = Math.sin(turn);
  const cos = Math.cos(turn);
  return {
    at,
    turn,
    world: (x, z) => ({ x: at.x + x * cos + z * sin, z: at.z - x * sin + z * cos }),
    local: (x, z) => {
      const dx = x - at.x;
      const dz = z - at.z;
      return { x: dx * cos - dz * sin, z: dx * sin + dz * cos };
    },
  };
}

const ISLET = greenPoint(G.islet.at);

/** Metres from the shore: over the water negative, on land (the islet too) positive. */
export function shoreDistance(x: number, z: number): number {
  const lake = distanceTo(SHORE, true, x, z) * (inside(SHORE, x, z) ? -1 : 1);
  return Math.max(lake, G.islet.radius - Math.hypot(x - ISLET.x, z - ISLET.z));
}

/** Ahead and to the right of the arrival, for a point of the district. */
export function ahead(x: number, z: number): { readonly ahead: number; readonly right: number } {
  const { x: ax, z: az, facing } = G.arrival;
  const sin = Math.sin(facing);
  const cos = Math.cos(facing);
  return {
    ahead: (x - ax) * sin + (z - az) * cos,
    right: -(x - ax) * cos + (z - az) * sin,
  };
}

/** The ground's height before it is sampled: the rise, the banks, the shore, the lake bed. */
function shaped(x: number, z: number): number {
  const d = shoreDistance(x, z);
  if (d < 0) return lerp(-0.12, G.water.bed, ease(0, 5, -d));
  const view = ahead(x, z);
  const rise = G.rise.height * (1 - ease(G.rise.from, G.rise.to, view.ahead));
  const bank = G.banks.height * ease(G.banks.from, G.banks.to, d) * ease(24, 60, view.ahead);
  const side = 2.2 * ease(14, 40, Math.abs(view.right)) * (1 - ease(20, 50, view.ahead));
  const roll = (fbm2(x * 0.045 + 3, z * 0.045 + 7, 2) - 0.5) * 0.9 * ease(4, 16, d);
  const islet = Math.hypot(x - ISLET.x, z - ISLET.z) < G.islet.radius ? G.islet.height : 0;
  const land =
    Math.max(rise + side, bank) + roll * ease(3, 9, distanceTo(WALK, false, x, z)) + 0.12;
  return lerp(-0.12, Math.max(land, islet), ease(0, 2.6, d));
}

/** The ground is a grid: even over the park, opening out towards the horizon. */
export const GRID = (() => {
  const step = 2;
  const axis = (min: number, max: number): number[] => {
    const out: number[] = [];
    for (let v = min; v <= max; v += step) out.push(v);
    let gap = 5;
    let low = min;
    let high = out[out.length - 1] ?? max;
    while (gap < 260) {
      low -= gap;
      high += gap;
      out.unshift(low);
      out.push(high);
      gap *= 2;
    }
    return out;
  };
  const xs = axis(-100, 94);
  const zs = axis(-100, 94);
  const heights = new Float32Array(xs.length * zs.length);
  const shores = new Float32Array(xs.length * zs.length);
  zs.forEach((z, j) => {
    xs.forEach((x, i) => {
      heights[j * xs.length + i] = shaped(x, z);
      shores[j * xs.length + i] = shoreDistance(x, z);
    });
  });
  return { xs, zs, heights, shores };
})();

function cell(line: readonly number[], v: number): { readonly i: number; readonly t: number } {
  let low = 0;
  let high = line.length - 2;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if ((line[middle] ?? Infinity) <= v) low = middle;
    else high = middle - 1;
  }
  const a = line[low] ?? 0;
  const b = line[low + 1] ?? a + 1;
  return { i: low, t: Math.min(1, Math.max(0, (v - a) / (b - a))) };
}

/** The height of the ground as it is drawn: on the grid's own triangles, so nothing floats. */
export function groundAt(x: number, z: number): number {
  const u = cell(GRID.xs, x);
  const v = cell(GRID.zs, z);
  const w = GRID.xs.length;
  const h = (i: number, j: number): number => GRID.heights[j * w + i] ?? 0;
  const a = h(u.i, v.i);
  const b = h(u.i + 1, v.i);
  const c = h(u.i, v.i + 1);
  const d = h(u.i + 1, v.i + 1);
  return u.t + v.t <= 1
    ? a + (b - a) * u.t + (c - a) * v.t
    : d + (c - d) * (1 - u.t) + (b - d) * (1 - v.t);
}

/** Metres from the shore, read off the grid: quick enough to ask thousands of times. */
export function shoreAt(x: number, z: number): number {
  const u = cell(GRID.xs, x);
  const v = cell(GRID.zs, z);
  const w = GRID.xs.length;
  const s = (i: number, j: number): number => GRID.shores[j * w + i] ?? 0;
  return lerp(
    lerp(s(u.i, v.i), s(u.i + 1, v.i), u.t),
    lerp(s(u.i, v.i + 1), s(u.i + 1, v.i + 1), u.t),
    v.t,
  );
}

/** Metres from the middle of the nearest path. */
export function pathDistance(x: number, z: number): number {
  return Math.min(distanceTo(WALK, false, x, z), distanceTo(LOOP, true, x, z));
}

/** The deck, the jetty and the bridge stand over the water: where they are, and how high. */
export function floorAt(x: number, z: number): number {
  const h = house().local(x, z);
  const b = G.boathouse;
  if (Math.abs(h.x) < b.width / 2 && h.z <= 0 && h.z > -b.depth) return b.floor;
  if (Math.abs(h.x) < b.deck.width / 2 && h.z > 0 && h.z < b.deck.depth) return b.floor;
  return groundAt(x, z);
}

/** Where one of a set going round an oval is, and the way it is heading. */
function onOval(
  at: GreenPoint,
  round: readonly [number, number],
  turn: number,
): { readonly x: number; readonly z: number; readonly facing: number } {
  const here = greenPoint([at[0] + Math.cos(turn) * round[0], at[1] + Math.sin(turn) * round[1]]);
  const next = greenPoint([
    at[0] + Math.cos(turn + 0.05) * round[0],
    at[1] + Math.sin(turn + 0.05) * round[1],
  ]);
  return { ...here, facing: Math.atan2(next.x - here.x, next.z - here.z) };
}

export function tubAt(index: number, seconds: number): ReturnType<typeof onOval> {
  const tub = GREEN_TUBS[index];
  if (tub === undefined) return { x: 0, z: 0, facing: 0 };
  return onOval(tub.at, tub.round, tub.start + (seconds / tub.seconds) * Math.PI * 2);
}

export interface DuckAt {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly lead: boolean;
}

/** Every duck: a leader, and the rest in a line behind it that is never quite straight. */
export function ducksAt(seconds: number): DuckAt[] {
  return GREEN_DUCKS.flatMap((family, f) =>
    Array.from({ length: family.count }, (_, k): DuckAt => {
      const radius = (family.round[0] + family.round[1]) / 2;
      const turn = f * 2 + (seconds / family.seconds) * Math.PI * 2 - (k * 0.62) / radius;
      const p = onOval(family.at, family.round, turn);
      const drift = k === 0 ? 0 : Math.sin(seconds * 0.7 + k * 2.1) * 0.1;
      return {
        x: p.x + Math.cos(p.facing) * drift,
        z: p.z - Math.sin(p.facing) * drift,
        facing: p.facing + drift,
        lead: k === 0,
      };
    }),
  );
}

/** The ducks on foot. */
export function patrolAt(seconds: number): DuckAt[] {
  return Array.from({ length: GREEN_PATROL.count }, (_, k): DuckAt => {
    const turn = 1.9 + (seconds / GREEN_PATROL.seconds) * Math.PI * 2 - k * 1.05;
    return { ...onOval(GREEN_PATROL.at, GREEN_PATROL.round, turn), lead: k === 0 };
  });
}

export const DUCK_COUNT = GREEN_DUCKS.reduce((sum, family) => sum + family.count, 0);

/** A point some metres along the lake path, and the way it runs there. */
const LOOP_LENGTHS = (() => {
  const out = [0];
  LOOP.forEach((p, i) => {
    const next = LOOP[(i + 1) % LOOP.length] ?? p;
    out.push((out[i] ?? 0) + Math.hypot(next.x - p.x, next.z - p.z));
  });
  return out;
})();
export const LOOP_METRES = LOOP_LENGTHS[LOOP_LENGTHS.length - 1] ?? 1;

export function onLoop(metres: number): {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
} {
  const m = ((metres % LOOP_METRES) + LOOP_METRES) % LOOP_METRES;
  let i = 0;
  while (i < LOOP.length - 1 && (LOOP_LENGTHS[i + 1] ?? Infinity) < m) i += 1;
  const a = LOOP[i] ?? { x: 0, z: 0 };
  const b = LOOP[(i + 1) % LOOP.length] ?? a;
  const from = LOOP_LENGTHS[i] ?? 0;
  const span = (LOOP_LENGTHS[i + 1] ?? from + 1) - from;
  const t = span <= 0 ? 0 : (m - from) / span;
  return {
    x: lerp(a.x, b.x, t),
    z: lerp(a.z, b.z, t),
    facing: Math.atan2(b.x - a.x, b.z - a.z),
  };
}

const plant = (
  species: SpeciesId,
  x: number,
  z: number,
  height: number,
  spread: number,
  seed: number,
): PlantRecord => ({
  id: `the-green-${species}-${String(seed)}`,
  species,
  x,
  z,
  y: groundAt(x, z) - 0.04,
  rotationY: hash2(seed, 0.5) * Math.PI * 2,
  height,
  spread,
  lean: 0.03 * hash2(seed, 6.5),
  leanToward: hash2(seed, 1.5) * Math.PI * 2,
  tint: hash2(seed, 2.5) * 2 - 1,
});

/** Every tree: the ones that make the first view, then the wooded banks, thicker as they climb. */
export function greenTrees(): PlantRecord[] {
  const out = GREEN_TREES.map((tree, i) => {
    const at = greenPoint(tree.at);
    return plant(tree.species, at.x, at.z, tree.height, tree.spread, i);
  });
  const wood: readonly SpeciesId[] = [
    'avenue-lime',
    'avenue-oak',
    'field-maple',
    'avenue-oak',
    'scots-pine',
    'young-birch',
  ];
  /* The far bank first: two staggered rows behind the lake path, so the water ends in trees. */
  let since = 0;
  LOOP.forEach((p, i) => {
    const next = LOOP[(i + 1) % LOOP.length] ?? p;
    since += Math.hypot(next.x - p.x, next.z - p.z);
    const view = ahead(p.x, p.z);
    if (since < 5.2 || view.ahead < 64) return;
    since = 0;
    const from = greenPoint([68, 0]);
    const length = Math.hypot(p.x - from.x, p.z - from.z);
    for (const [row, off] of [
      [0, 5.5 + hash2(i, 1.2) * 3],
      [1, 15 + hash2(i, 2.2) * 6],
    ] as const) {
      const x = p.x + ((p.x - from.x) / length) * off;
      const z = p.z + ((p.z - from.z) / length) * off;
      const pick = hash2(i, row + 4.2);
      const species: SpeciesId =
        row === 1
          ? pick > 0.5
            ? 'avenue-lime'
            : 'avenue-oak'
          : pick > 0.6
            ? 'field-maple'
            : pick > 0.25
              ? 'avenue-oak'
              : 'flowering-cherry';
      const tall = row === 1 ? 14 : species === 'avenue-oak' ? 10.5 : 6.6;
      out.push(
        plant(
          species,
          x,
          z,
          tall * (0.85 + pick * 0.3),
          tall * 0.86 * (0.85 + pick * 0.3),
          2000 + i * 2 + row,
        ),
      );
    }
  });
  const h = house();
  const most = out.length + 46;
  for (let i = 0; i < 900 && out.length < most; i++) {
    const x = lerp(-128, 96, hash2(i, 11.3));
    const z = lerp(-128, 96, hash2(i, 29.7));
    const d = shoreDistance(x, z);
    const view = ahead(x, z);
    if (d < 9 || d > 62) continue;
    /* The rise keeps its view: no tree between the arrival and the water. */
    if (view.ahead < 34 && view.ahead > -6 && Math.abs(view.right) < 7 + view.ahead * 0.42)
      continue;
    if (view.ahead > 92) continue;
    if (view.ahead < -4 && Math.abs(view.right) < 7) continue;
    /* Nor on the side the afternoon sun comes from: he arrives in the light. */
    if (view.ahead > -13 && view.ahead < 14 && view.right > 0 && view.right < 24) continue;
    if (hash2(i, 3.1) > ease(6, 30, d) * 0.85 + 0.1) continue;
    if (pathDistance(x, z) < 3.4) continue;
    const l = h.local(x, z);
    if (Math.abs(l.x) < 9 && l.z > -17 && l.z < 9) continue;
    if (out.some((other) => Math.hypot(other.x - x, other.z - z) < 5.6)) continue;
    const species = wood[Math.floor(hash2(i, 7.7) * wood.length)] ?? 'avenue-oak';
    const big = species === 'avenue-lime' || species === 'avenue-oak';
    const size = 0.86 + hash2(i, 5.9) * 0.28;
    out.push(
      plant(
        species,
        x,
        z,
        (big ? 12.5 : species === 'scots-pine' ? 12 : 6.4) * size,
        (big ? 11 : species === 'scots-pine' ? 4 : 4) * size,
        100 + i,
      ),
    );
  }
  return out;
}

/** The flower beds along the walk: which side, and from how far ahead to how far. */
export const BEDS = [
  { side: -1, from: 2.2, to: 6.6 },
  { side: 1, from: 4.4, to: 7.4 },
  { side: 1, from: 9.4, to: 13.4 },
  { side: -1, from: 9, to: 14 },
] as const;

/** A point beside the walk: this far ahead of the arrival, this far right of the walk's middle. */
export function beside(aheadBy: number, right: number): P {
  const near = WALK.reduce((best, p) =>
    Math.abs(ahead(p.x, p.z).ahead - aheadBy) < Math.abs(ahead(best.x, best.z).ahead - aheadBy)
      ? p
      : best,
  );
  const at = ahead(near.x, near.z);
  return greenPoint([aheadBy, at.right + right]);
}

/** Everything low: beds beside the walk, reeds at the water, shrubs at the boathouse. */
export function greenBeds(): PlantRecord[] {
  const out: PlantRecord[] = [];
  let seed = 4000;
  const add = (species: SpeciesId, p: P, height: number, spread: number): void => {
    seed += 1;
    const grown = 0.82 + hash2(seed, 8.8) * 0.36;
    out.push(plant(species, p.x, p.z, height * grown, spread * grown, seed));
  };
  /* Behind the flowers of each bed: lavender, then something taller and looser. */
  for (const bed of BEDS) {
    for (let a = bed.from + 0.1; a < bed.to; a += 0.5) {
      const off = G.walk.width / 2 + 1.25;
      add('lavender', beside(a, bed.side * off), 0.5, 0.6);
      add(
        hash2(a, 4.4) > 0.4 ? 'hydrangea' : 'feather-grass',
        beside(a + 0.2, bed.side * (off + 0.55)),
        0.8,
        0.95,
      );
    }
  }
  /* Reeds and rushes in clumps along the water, left open where people come down to it. */
  SHORE.forEach((p, i) => {
    const view = ahead(p.x, p.z);
    if (view.ahead < 32 && view.right > -9 && view.right < 5) return;
    const l = house().local(p.x, p.z);
    if (Math.abs(l.x) < 7.4 && l.z > -4) return;
    if (fbm2(i * 0.16, 2.2, 2) < 0.47) return;
    for (let k = 0; k < 2; k++) {
      add(
        k === 0 ? 'feather-grass' : 'fountain-grass',
        { x: p.x + (hash2(i, k) - 0.5) * 1.6, z: p.z + (hash2(k, i) - 0.5) * 1.6 },
        1.05,
        0.9,
      );
    }
  });
  /* Round the boathouse's landward sides. */
  const h = house();
  for (let k = 0; k < 9; k++) {
    add(k % 2 === 0 ? 'hydrangea' : 'round-box', h.world(5.1, -2.2 - k * 1.02), 0.72, 0.8);
  }
  return out;
}

export interface GreenPerson extends P {
  readonly facing: number;
  readonly activity: 'standing' | 'sitting' | 'talking' | 'queuing';
  readonly seatY?: number;
  readonly floorY: number;
}

/** The rug on the lawn: a picnic for two, off the walk to the left. */
export const RUG = { ...greenPoint([15.4, -5.6]), turn: 0.5 } as const;

/** Tables on the deck, in the boathouse's own frame. */
export const DECK_TABLES: readonly P[] = [
  { x: -4.4, z: 2.3 },
  { x: -1.5, z: 3 },
  { x: 1.7, z: 2.3 },
  { x: 4.5, z: 2.9 },
];

/** Everybody who stays where they are: on the benches, the rug, the deck and the bandstand. */
export function greenPeople(): GreenPerson[] {
  const out: GreenPerson[] = [];
  GREEN_BENCHES.forEach((bench, i) => {
    const at = greenPoint(bench.at);
    const facing = greenBearing(bench.look);
    for (const side of i === 0 ? [-0.42, 0.42] : [0.38]) {
      out.push({
        x: at.x + Math.cos(facing) * side,
        z: at.z - Math.sin(facing) * side,
        facing: facing + side * -0.5,
        activity: 'sitting',
        seatY: GREEN_SEAT.top,
        floorY: groundAt(at.x, at.z),
      });
    }
  });
  for (const [dx, dz, look] of [
    [-0.45, 0.1, 1.2],
    [0.5, -0.1, -1.4],
  ] as const) {
    out.push({
      x: RUG.x + dx,
      z: RUG.z + dz,
      facing: look,
      activity: 'sitting',
      seatY: 0.06,
      floorY: groundAt(RUG.x, RUG.z),
    });
  }
  const h = house();
  DECK_TABLES.forEach((table, i) => {
    for (const side of i === 1 ? [-1] : [-1, 1]) {
      const p = h.world(table.x + side * 0.74, table.z);
      out.push({
        ...p,
        facing: h.turn - (side * Math.PI) / 2,
        activity: 'sitting',
        seatY: GREEN_SEAT.top,
        floorY: G.boathouse.floor,
      });
    }
  });
  const door = h.world(0.2, 1);
  out.push({ ...door, facing: h.turn, activity: 'standing', floorY: G.boathouse.floor });
  return out;
}

/** How far along the lake path its nearest point to somewhere is. */
function alongLoop(point: GreenPoint): number {
  const at = greenPoint(point);
  let best = 0;
  let least = Infinity;
  LOOP.forEach((p, i) => {
    const away = Math.hypot(p.x - at.x, p.z - at.z);
    if (away < least) {
      least = away;
      best = LOOP_LENGTHS[i] ?? 0;
    }
  });
  return best;
}

/** People out walking round the water: how far along they start, how fast, which way round. */
export const WALKERS: readonly { readonly from: number; readonly speed: number }[] = (
  [
    /* Two together and a jogger, crossing the foot of the walk about when he arrives. */
    [[21, 9], 1.0, 0],
    [[21, 9], 1.0, -1.1],
    [[24, -14], -2.3, 0],
    [[60, -34], 1.1, 0],
    [[112, 10], -0.95, 0],
    [[70, 24], 1.05, 0],
    [[100, -30], -1.2, 0],
  ] as const
).map(([point, speed, behind]) => ({ from: alongLoop(point) + behind, speed }));

/** Solid things, and the lake as a stack of strips a raccoon slides along. */
export function greenObstacles(): Obstacles {
  const boxes: Bounds[] = [];
  const strip = 1;
  for (let z = -90; z < 60; z += strip) {
    let start: number | null = null;
    for (let x = -90; x <= 60; x += 0.5) {
      const wet = wetAt(x, z + strip / 2);
      if (wet && start === null) start = x;
      if ((!wet || x >= 60) && start !== null) {
        boxes.push({ minX: start, maxX: x - 0.5, minZ: z, maxZ: z + strip });
        start = null;
      }
    }
  }
  const post = (p: P, r: number): void => {
    boxes.push({ minX: p.x - r, maxX: p.x + r, minZ: p.z - r, maxZ: p.z + r });
  };
  for (const tree of greenTrees()) post(tree, 0.34);
  for (const bench of GREEN_BENCHES) post(greenPoint(bench.at), 0.55);
  const h = house();
  const b = G.boathouse;
  /* The boathouse stands at an angle: its walls are a run of small boxes. */
  const wall = (ax: number, az: number, bx: number, bz: number): void => {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let i = 0; i <= steps; i++) {
      post(h.world(lerp(ax, bx, i / steps), lerp(az, bz, i / steps)), 0.14);
    }
  };
  const w = b.width / 2;
  wall(-w, 0, -1.2, 0);
  wall(1.2, 0, w, 0);
  wall(-w, 0, -w, -b.depth);
  wall(w, 0, w, -b.depth);
  wall(-w, -b.depth, w, -b.depth);
  return { boxes, arena: { ...G.bounds } };
}

/** What the lens keeps out of: the boathouse, as boxes along its length. */
export function greenCameraBlockers(): readonly CameraBlocker[] {
  const h = house();
  const b = G.boathouse;
  return [-1.5, -4, -6.5, -9.2].map((z) => {
    const p = h.world(0, z);
    return { minX: p.x - 3.4, maxX: p.x + 3.4, minZ: p.z - 3.4, maxZ: p.z + 3.4, top: b.floor + 6 };
  });
}

/** True where a raccoon would be in the water: not on land, nor the deck. */
export function wetAt(x: number, z: number): boolean {
  if (shoreAt(x, z) > -0.25) return false;
  const l = house().local(x, z);
  const b = G.boathouse;
  return !(Math.abs(l.x) < b.deck.width / 2 - 0.35 && l.z < b.deck.depth - 0.35 && l.z > -b.depth);
}

/** The city past the trees: how far off the first view's middle, how far away, how big. */
const SKYLINE: readonly (readonly [
  off: number,
  away: number,
  width: number,
  floors: number,
  facade: TowerFacade,
  stepped: boolean,
])[] = [
  [-0.62, 667, 34, 25, 'curtain', false],
  [-0.44, 754, 38, 36, 'stoneglass', true],
  [-0.3, 624, 30, 21, 'curtain', false],
  [-0.17, 783, 36, 42, 'curtain', true],
  [-0.085, 682, 30, 26, 'fins', false],
  [-0.01, 812, 40, 49, 'diagrid', true],
  [0.07, 725, 32, 30, 'curtain', false],
  [0.13, 856, 38, 40, 'stoneglass', true],
  [0.2, 652, 30, 22, 'curtain', false],
  [0.3, 783, 40, 38, 'curtain', true],
  [0.45, 696, 34, 27, 'fins', false],
  [0.62, 812, 38, 35, 'curtain', true],
];

export function greenTowers(): readonly TowerBox[] {
  const storey = 3.5;
  return SKYLINE.flatMap(([off, away, width, floors, facade, stepped], i) => {
    const bearing = greenBearing(-off);
    const x = G.arrival.x + Math.sin(bearing) * away;
    const z = G.arrival.z + Math.cos(bearing) * away;
    const tier = (inset: number, base: number, top: number): CityTower['tiers'][number] => ({
      minX: x - width / 2 + inset,
      maxX: x + width / 2 - inset,
      minZ: z - width * 0.42 + inset,
      maxZ: z + width * 0.42 - inset,
      base,
      top,
      chamfer: width * 0.1,
    });
    const waist = Math.round(floors * 0.68) * storey;
    const top = floors * storey;
    return towerBoxes({
      id: `green-tower-${String(i)}`,
      facade,
      tint: ['#e6eef2', '#efe6d8', '#d9e6ea'][i % 3] ?? '#e6eef2',
      tiers: stepped ? [tier(0, 0, waist), tier(width * 0.13, waist, top)] : [tier(0, 0, top)],
      crown: stepped ? 'spire' : 'plant',
      shift: i * 3 + 1,
      near: false,
      storey,
    });
  });
}
