/**
 * The Green's plan, turned into what the client draws and walks on: the
 * shore and the paths as curves, the height of the ground, what a raccoon
 * cannot walk through, where the trees stand and where the people, the tubs
 * and the ducks are at any second. Pure: the same on every device, and
 * tested without a renderer.
 */

import {
  cafeSeat,
  GREEN_BENCHES,
  GREEN_CAFE,
  GREEN_CAFE_STANDS,
  GREEN_CAFE_TABLES,
  GREEN_DUCKS,
  GREEN_JETTY,
  GREEN_LOOP,
  GREEN_PATROL,
  GREEN_PLAN,
  GREEN_SEAT,
  GREEN_SHORE,
  GREEN_TREES,
  GREEN_TUBS,
  GREEN_WALK,
  GREEN_WINTER,
  greenBearing,
  greenCurve,
  greenDistance,
  greenHouse,
  greenInside,
  greenPoint,
  type GreenPoint,
  type GreenSpot,
  type SpeciesId,
  type TowerFacade,
} from '@roomate/content';
import type { Bounds, Obstacles } from '@roomate/sim';
import type { Plume } from './Smoke.tsx';
import {
  towerBoxes,
  type CameraBlocker,
  type CityTower,
  type PlantRecord,
  type TowerBox,
} from '@roomate/world';
import { fbm2, hash2 } from '../districts/noise.ts';

const G = GREEN_PLAN;

/** A point on the ground. */
export type P = GreenSpot;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const ease = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/* The park's lines come from content, so the map draws the paths that are here. */
export const curve = greenCurve;
export const distanceTo = greenDistance;
export const house = greenHouse;
export const SHORE = GREEN_SHORE;
export const LOOP = GREEN_LOOP;
export const WALK = GREEN_WALK;

const ISLET = greenPoint(G.islet.at);

/** Metres from the shore: over the water negative, on land (the islet too) positive. */
export function shoreDistance(x: number, z: number): number {
  const lake = distanceTo(SHORE, true, x, z) * (greenInside(SHORE, x, z) ? -1 : 1);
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
  const step = 3;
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

/** Whether a point of the boathouse's frame is on the jetty, `inset` metres in from its edges. */
function onJetty(l: P, inset = 0): boolean {
  return (
    Math.abs(l.x - GREEN_JETTY.x) < GREEN_JETTY.width / 2 - inset &&
    l.z >= GREEN_JETTY.from - 0.6 &&
    l.z < GREEN_JETTY.to - inset
  );
}

/** The deck, the jetty and the bridge stand over the water: where they are, and how high. */
export function floorAt(x: number, z: number): number {
  const h = house().local(x, z);
  const b = G.boathouse;
  if (Math.abs(h.x) < b.width / 2 && h.z <= 0 && h.z > -b.depth) return b.floor;
  if (Math.abs(h.x) < b.deck.width / 2 && h.z > 0 && h.z < b.deck.depth) return b.floor;
  if (onJetty(h)) return b.floor - 0.13;
  return groundAt(x, z);
}

/** Whether a spot is inside the boathouse's walls. */
export function indoors(x: number, z: number): boolean {
  const h = house().local(x, z);
  const b = G.boathouse;
  return Math.abs(h.x) < b.width / 2 && h.z <= 0 && h.z > -b.depth;
}

/** The gravel and the snow lie this far over the ground they are drawn on. */
const LAID = 0.05;

/** The height his feet are at: on top of what lies on the ground, or on the boards themselves. */
export function standAt(x: number, z: number): number {
  const h = house().local(x, z);
  const b = G.boathouse;
  const boarded =
    indoors(x, z) ||
    (Math.abs(h.x) < b.deck.width / 2 && h.z > 0 && h.z < b.deck.depth) ||
    onJetty(h);
  return floorAt(x, z) + (boarded ? 0 : LAID);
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

export function tubAt(index: number, seconds: number, winter = false): ReturnType<typeof onOval> {
  const tub = GREEN_TUBS[index];
  if (tub === undefined) return { x: 0, z: 0, facing: 0 };
  if (winter) {
    const quick = seconds * GREEN_WINTER.skates.quicker;
    return onOval(tub.at, tub.round, tub.start + (quick / tub.seconds) * Math.PI * 2);
  }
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

/** The hole in the ice, in the district's metres. */
export const HOLE = { ...greenPoint(GREEN_WINTER.hole.at), radius: GREEN_WINTER.hole.radius };

/** The queue for it: from the hole back to the walk. */
export const QUEUE: readonly P[] = curve(
  GREEN_WINTER.queue.line.map((point) => greenPoint(point)),
  false,
  6,
);

/** A place so many metres along the queue, facing the hole, and `aside` metres to the left of it. */
function inQueue(metres: number, aside = 0): { x: number; z: number; facing: number } {
  let left = Math.max(0, metres);
  for (let i = 0; i < QUEUE.length - 1; i++) {
    const a = QUEUE[i];
    const b = QUEUE[i + 1];
    if (a === undefined || b === undefined) break;
    const length = Math.hypot(b.x - a.x, b.z - a.z);
    if (left <= length || i === QUEUE.length - 2) {
      const t = left / length;
      const facing = Math.atan2(a.x - b.x, a.z - b.z);
      return {
        x: a.x + (b.x - a.x) * t + Math.cos(facing) * aside,
        z: a.z + (b.z - a.z) * t - Math.sin(facing) * aside,
        facing,
      };
    }
    left -= length;
  }
  return { ...HOLE, facing: 0 };
}

export interface QueueDuck extends DuckAt {
  /** In the bath, waiting (and maybe shuffling up), or running back to the end. */
  readonly doing: 'bathing' | 'waiting' | 'running';
  /** Ground speed, metres a second, for the waddle. */
  readonly pace: number;
}

/**
 * The ducks and their bath: one in it, one hurrying back to the end, the
 * rest in line. When a turn is up the head of the queue goes in and the
 * others close up one after another, front to back, as queues do. Nobody
 * ever appears or vanishes: the same ducks go round for as long as it runs.
 */
export function queueAt(seconds: number): QueueDuck[] {
  const { ducks, apart, turn, aside } = GREEN_WINTER.queue;
  const waiting = ducks - 2;
  const quick = (from: number, to: number, f: number, start: number, length: number): number =>
    lerp(from, to, ease(start, start + length, f));
  return Array.from({ length: ducks }, (_, k): QueueDuck => {
    const age = (((seconds / turn + k) % ducks) + ducks) % ducks;
    const stage = Math.floor(age);
    const f = age - stage;
    if (stage < waiting) {
      const slot = waiting - 1 - stage;
      const start = 0.05 + slot * 0.022;
      const at = inQueue(0.5 + quick(slot + 1, slot, f, start, 0.12) * apart);
      const moving = f > start && f < start + 0.12;
      return { ...at, lead: false, doing: 'waiting', pace: moving ? 1 : 0 };
    }
    if (stage === waiting) {
      /* In he goes, and round once, slowly, to be sure of both sides. */
      const edge = inQueue(0.5);
      /* Out on the far side: the next one is already standing where he went in. */
      const exit = inQueue(0.5, aside);
      const into = ease(0.02, 0.14, f);
      const out = ease(0.9, 1, f);
      const spin = edge.facing + f * Math.PI * 2;
      const middle = { x: HOLE.x + Math.sin(spin) * 0.35, z: HOLE.z + Math.cos(spin) * 0.35 };
      return {
        x: lerp(lerp(edge.x, middle.x, into), exit.x, out),
        z: lerp(lerp(edge.z, middle.z, into), exit.z, out),
        facing: edge.facing + ease(0.14, 0.9, f) * Math.PI * 2 + out * Math.PI,
        lead: true,
        doing: 'bathing',
        pace: into < 1 || out > 0 ? 1 : 0,
      };
    }
    /* Back to the end of the line, faster than he meant to. */
    const far = 0.5 + waiting * apart;
    const at = inQueue(lerp(0.5, far, ease(0, 1, f)), aside * (1 - ease(0.9, 1, f)));
    const turned = 1 - ease(0.95, 1, f);
    return { ...at, facing: at.facing + turned * Math.PI, lead: true, doing: 'running', pace: 2.4 };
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
  /* Low, because the board stands behind it and has to be read over it. */
  { side: -1, from: 2.2, to: 6.6, low: true },
  { side: 1, from: 4.4, to: 7.4, low: false },
  { side: 1, from: 9.4, to: 13.4, low: false },
  { side: -1, from: 9.6, to: 14, low: false },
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
export function greenBeds(winter = false): PlantRecord[] {
  const out: PlantRecord[] = [];
  let seed = 4000;
  const add = (species: SpeciesId, p: P, height: number, spread: number): void => {
    seed += 1;
    const grown = 0.82 + hash2(seed, 8.8) * 0.36;
    out.push(plant(species, p.x, p.z, height * grown, spread * grown, seed));
  };
  /* Behind the flowers of each bed: lavender, then something taller and looser. */
  for (const bed of winter ? [] : BEDS) {
    for (let a = bed.from + 0.1; a < bed.to; a += 0.5) {
      const off = G.walk.width / 2 + 1.25;
      add('lavender', beside(a, bed.side * off), 0.5, 0.6);
      if (!bed.low)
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
    add(
      k % 2 === 0 && !winter ? 'hydrangea' : 'round-box',
      h.world(5.1, -2.2 - k * 1.02),
      0.72,
      0.8,
    );
  }
  return out;
}

export interface GreenPerson extends P {
  readonly facing: number;
  readonly activity: 'standing' | 'sitting' | 'talking' | 'queuing';
  readonly seatY?: number;
  readonly floorY: number;
  /** Works here, and wears the apron. */
  readonly keeps?: boolean;
}

/** The park's board beside the walk. */
export const BOARD = { at: [8.2, -1.72], look: Math.PI - 0.16 } as const;

/** The bandstand: which way it opens, off the arrival's own bearing, and how high its floor is. */
export const BANDSTAND = { look: Math.PI, floor: G.islet.height + 0.53 } as const;

/** The rug on the lawn: a picnic for two, off the walk to the left. */
export const RUG = { ...greenPoint([15.4, -5.6]), turn: 0.5 } as const;

/** Tables on the deck, in the boathouse's own frame. */
export const DECK_TABLES: readonly P[] = [
  { x: -4.4, z: 2.3 },
  { x: -1.5, z: 3 },
  { x: 1.7, z: 2.3 },
  { x: 4.5, z: 2.9 },
];

/** The crowd's sitting pose carries the hips ahead of the spot it is given: how far back that spot goes, metres. */
const SIT_BACK = 0.17;

/** Who is in the cafe: the keeper, someone being served, the bench by the stove, and the taken stools. */
export function cafePeople(): GreenPerson[] {
  const h = house();
  const floorY = G.boathouse.floor;
  const out: GreenPerson[] = GREEN_CAFE_STANDS.map(({ id, at, look }) => {
    const spot = {
      ...h.world(at[0], at[1]),
      facing: h.turn + look,
      floorY: id === 'keeper' ? floorY + GREEN_CAFE.step : floorY,
    };
    return id === 'stove-seat'
      ? { ...spot, activity: 'sitting', seatY: GREEN_SEAT.top }
      : { ...spot, activity: 'standing', ...(id === 'keeper' ? { keeps: true } : {}) };
  });
  for (const table of GREEN_CAFE_TABLES) {
    (['left', 'right'] as const).forEach((side, i) => {
      if (table.taken[i] !== true) return;
      const { at, look } = cafeSeat(table, side);
      out.push({
        ...h.world(at[0] - Math.sin(look) * SIT_BACK, at[1] - Math.cos(look) * SIT_BACK),
        facing: h.turn + look,
        activity: 'sitting',
        seatY: GREEN_SEAT.top,
        floorY,
      });
    });
  }
  return out;
}

/** Everybody who stays where they are: on the benches, the rug, the deck and the bandstand. */
export function greenPeople(winter = false): GreenPerson[] {
  const out: GreenPerson[] = [];
  /* The band, standing as the frost found them. */
  if (winter) {
    const stage = greenPoint(G.islet.at);
    const turn = greenBearing(BANDSTAND.look);
    for (const player of GREEN_WINTER.band) {
      out.push({
        x: stage.x + player.x * Math.cos(turn) + player.z * Math.sin(turn),
        z: stage.z - player.x * Math.sin(turn) + player.z * Math.cos(turn),
        facing: turn,
        activity: 'standing',
        floorY: BANDSTAND.floor,
      });
    }
  }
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
  for (const [dx, dz, look] of winter
    ? []
    : ([
        [-0.45, 0.1, 1.2],
        [0.5, -0.1, -1.4],
      ] as const)) {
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
  const floorY = G.boathouse.floor;
  out.push({ ...h.world(1.7, 1), facing: h.turn, activity: 'standing', floorY });
  out.push(...cafePeople());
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
export function greenObstacles(winter = false): Obstacles {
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
  if (winter) post(greenPoint(GREEN_WINTER.snowcoon.at), 0.4);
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
  /* Indoors: the counter, the stove on its hearth, the bench, the tables and their stools. */
  const inside = GREEN_CAFE;
  const [cx, cz] = inside.counter.at;
  for (const dz of [-0.2, 0.2])
    wall(
      cx - inside.counter.width / 2 + 0.1,
      cz + dz,
      cx + inside.counter.width / 2 - 0.1,
      cz + dz,
    );
  const [sx, sz] = inside.stove.at;
  post(h.world(sx, sz), 0.45);
  post(h.world(sx + 0.9, sz), 0.4);
  const [bx, bz] = inside.bench.at;
  wall(bx, bz - inside.bench.long / 2 + 0.1, bx, bz + inside.bench.long / 2 - 0.1);
  for (const table of GREEN_CAFE_TABLES) {
    post(h.world(...table.at), 0.34);
    for (const side of ['left', 'right'] as const) post(h.world(...cafeSeat(table, side).at), 0.12);
  }
  return { boxes, arena: { ...G.bounds } };
}

/**
 * What the camera may not pass through: the boathouse's walls, open at the
 * doors, so the lens follows him in off the deck and stays in the room.
 */
export function greenCameraBlockers(): readonly CameraBlocker[] {
  const h = house();
  const b = G.boathouse;
  const w = b.width / 2;
  const out: CameraBlocker[] = [];
  const run = (ax: number, az: number, bx: number, bz: number): void => {
    const steps = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.5);
    for (let i = 0; i <= steps; i++) {
      const p = h.world(lerp(ax, bx, i / steps), lerp(az, bz, i / steps));
      const r = 0.12;
      out.push({
        minX: p.x - r,
        maxX: p.x + r,
        minZ: p.z - r,
        maxZ: p.z + r,
        top: b.floor + b.eaves,
      });
    }
  };
  run(-w, 0, -1.6, 0);
  run(1.6, 0, w, 0);
  run(-w, 0, -w, -b.depth);
  run(w, 0, w, -b.depth);
  run(-w, -b.depth, w, -b.depth);
  return out;
}

/** True where a raccoon would be in the water: not on land, nor the deck. */
export function wetAt(x: number, z: number): boolean {
  if (shoreAt(x, z) > -0.25) return false;
  const l = house().local(x, z);
  const b = G.boathouse;
  if (onJetty(l, 0.1)) return false;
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

/** What gives off smoke or steam: the chimney always; the cups, the coals and the bath in the cold. */
export function greenPlumes(winter: boolean): readonly Plume[] {
  const h = house();
  const b = G.boathouse;
  const half = b.width / 2;
  const top = b.floor + b.eaves + half * Math.tan(b.pitch) + 1.15;
  const chimney = h.world(GREEN_CAFE.stove.at[0], -b.depth + 1.6);
  const out: Plume[] = [
    {
      ...chimney,
      y: top,
      puffs: winter ? 26 : 12,
      life: 7,
      rise: 5.2,
      size: 1.5,
      thick: winter ? 0.62 : 0.3,
    },
  ];
  /* Indoors: the urn, the kettle, and every cup with somebody in front of it. */
  const [cx, cz] = GREEN_CAFE.counter.at;
  const [sx, sz] = GREEN_CAFE.stove.at;
  const steam = (x: number, z: number, y: number, more: Partial<Plume> = {}): void => {
    const soft = { puffs: 6, life: 2.6, rise: 0.6, size: 0.22, thick: 0.8 };
    out.push({ ...h.world(x, z), y: b.floor + y, ...soft, ...more });
  };
  steam(cx + 1.45, cz, 1.58, { puffs: 12, life: 3.6, rise: 1.7, size: 0.55, thick: 0.95 });
  steam(sx - 0.1, sz + 0.06, 1.1, { puffs: 9, rise: 1, size: 0.34, thick: 0.8 });
  for (const table of GREEN_CAFE_TABLES) {
    (['left', 'right'] as const).forEach((side, i) => {
      if (table.taken[i] !== true) return;
      const [x, z] = cafeSeat(table, side).at;
      steam(lerp(table.at[0], x, 0.32), lerp(table.at[1], z, 0.32), GREEN_SEAT.table + 0.08);
    });
  }
  if (!winter) return out;
  for (const [x, z] of GREEN_CAFE.boots) steam(x, z, 0.32, { puffs: 3, thick: 0.18 });
  for (const table of DECK_TABLES) {
    const p = h.world(table.x + 0.2, table.z);
    out.push({ ...p, y: b.floor + 0.68, puffs: 5, life: 2.6, rise: 0.75, size: 0.26, thick: 0.5 });
  }
  for (const x of [-2.9, 3.1]) {
    out.push({
      ...h.world(x, 1.5),
      y: b.floor + 0.62,
      puffs: 5,
      life: 3,
      rise: 1.3,
      size: 0.4,
      thick: 0.22,
    });
  }
  out.push({
    x: HOLE.x,
    z: HOLE.z,
    y: G.water.level,
    puffs: 16,
    life: 5,
    rise: 1.7,
    size: 1.15,
    thick: 0.42,
  });
  return out;
}
