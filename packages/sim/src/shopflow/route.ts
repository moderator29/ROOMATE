/**
 * Ways across a place's floor round what stands on it (16 December 2026).
 * A place may declare the footprints of its counters, shelves and tables
 * (`PlaceFlowSpots.blocked`); a walk between two spots then goes straight
 * when the line is clear and round the fixtures when it is not: a grid
 * search over the floor, pulled tight into a few straight runs.
 *
 * A footprint a spot stands inside (a till's customer at the counter, a
 * shopper against a shelf) does not block the walks to and from that spot,
 * so a place can declare its spots right up against its fixtures.
 *
 * Pure and deterministic; every way asked for is kept, so a day asks each once.
 */

import type { FloorBlock, PlaceFlowSpots } from '@roomate/content';

export interface FloorPoint {
  readonly x: number;
  readonly z: number;
}

/** Room left round a fixture for a body going past: about half a shoulder width. */
const CLEAR_M = 0.2;
/** The search grid's cell, metres. */
const CELL_M = 0.2;
/** How far past a clearance's edge a spot steps out to. */
const STEP_M = 0.02;
/** Floor round the place's spots and fixtures the search may use. */
const MARGIN_M = 1;

export interface FloorPlan {
  /** The footprints as declared. */
  readonly footprints: readonly FloorBlock[];
  /** The footprints grown by the clearance a body needs going past. */
  readonly blocks: readonly FloorBlock[];
  readonly x0: number;
  readonly z0: number;
  readonly cols: number;
  readonly rows: number;
  /** Each grid cell: 1 where a fixture's clearance covers its centre. */
  readonly shut: Uint8Array;
  readonly cache: Map<string, readonly FloorPoint[]>;
}

/** Footprints with the ones wholly inside another left out: the goods on a table are the table. */
function outermost(all: readonly FloorBlock[]): FloorBlock[] {
  const within = (a: FloorBlock, b: FloorBlock): boolean =>
    a.x - a.halfX >= b.x - b.halfX &&
    a.x + a.halfX <= b.x + b.halfX &&
    a.z - a.halfZ >= b.z - b.halfZ &&
    a.z + a.halfZ <= b.z + b.halfZ;
  return all.filter(
    (a, i) => !all.some((b, j) => j !== i && within(a, b) && (!within(b, a) || j < i)),
  );
}

/** A place's floor, ready to find ways across. */
export function floorPlan(spots: PlaceFlowSpots): FloorPlan {
  const footprints = outermost(spots.blocked ?? []);
  const blocks = footprints.map((b) => ({
    x: b.x,
    z: b.z,
    halfX: b.halfX + CLEAR_M,
    halfZ: b.halfZ + CLEAR_M,
  }));
  const xs: number[] = [spots.door.x, spots.stockroom.x];
  const zs: number[] = [spots.door.z, spots.stockroom.z];
  for (const s of [...spots.shelves, ...spots.tills, ...spots.tills.flatMap((t) => t.queue)]) {
    xs.push(s.x);
    zs.push(s.z);
  }
  for (const b of blocks) xs.push(b.x - b.halfX, b.x + b.halfX);
  for (const b of blocks) zs.push(b.z - b.halfZ, b.z + b.halfZ);
  const x0 = Math.min(...xs) - MARGIN_M;
  const z0 = Math.min(...zs) - MARGIN_M;
  const cols = Math.ceil((Math.max(...xs) + MARGIN_M - x0) / CELL_M) + 1;
  const rows = Math.ceil((Math.max(...zs) + MARGIN_M - z0) / CELL_M) + 1;
  const shut = new Uint8Array(cols * rows);
  for (const b of blocks) {
    /* The cells whose centres fall strictly inside the clearance. */
    const c0 = Math.max(0, Math.floor((b.x - b.halfX - x0) / CELL_M));
    const c1 = Math.min(cols - 1, Math.ceil((b.x + b.halfX - x0) / CELL_M));
    const r0 = Math.max(0, Math.floor((b.z - b.halfZ - z0) / CELL_M));
    const r1 = Math.min(rows - 1, Math.ceil((b.z + b.halfZ - z0) / CELL_M));
    for (let r = r0; r <= r1; r += 1) {
      for (let c = c0; c <= c1; c += 1) {
        if (inside(b, { x: x0 + c * CELL_M, z: z0 + r * CELL_M })) shut[r * cols + c] = 1;
      }
    }
  }
  return { footprints, blocks, x0, z0, cols, rows, shut, cache: new Map() };
}

function inside(b: FloorBlock, p: FloorPoint): boolean {
  return Math.abs(p.x - b.x) < b.halfX && Math.abs(p.z - b.z) < b.halfZ;
}

/** Whether the run from `a` to `b` cuts through a footprint (slab test). */
function cuts(block: FloorBlock, a: FloorPoint, b: FloorPoint): boolean {
  let enter = 0;
  let leave = 1;
  for (const [from, d, lo, hi] of [
    [a.x, b.x - a.x, block.x - block.halfX, block.x + block.halfX],
    [a.z, b.z - a.z, block.z - block.halfZ, block.z + block.halfZ],
  ] as const) {
    if (Math.abs(d) < 1e-9) {
      if (from <= lo || from >= hi) return false;
      continue;
    }
    const t1 = (lo - from) / d;
    const t2 = (hi - from) / d;
    enter = Math.max(enter, Math.min(t1, t2));
    leave = Math.min(leave, Math.max(t1, t2));
    if (enter >= leave) return false;
  }
  return true;
}

function clear(blocks: readonly FloorBlock[], a: FloorPoint, b: FloorPoint): boolean {
  return blocks.every((block) => !cuts(block, a, b));
}

/** The length of a way, end to end. */
export function wayLength(way: readonly FloorPoint[]): number {
  let total = 0;
  for (let i = 1; i < way.length; i += 1) {
    const a = way[i - 1];
    const b = way[i];
    if (a !== undefined && b !== undefined) total += Math.hypot(b.x - a.x, b.z - a.z);
  }
  return total;
}

/**
 * The way from `a` to `b`, both ends included: straight when nothing stands
 * between, otherwise round the fixtures. A spot standing in a fixture's
 * clearance may go straight across it, never through the fixture itself;
 * otherwise it steps out of the clearance first, the shortest way, and back
 * in at the end. Straight when the search finds no way, so a badly declared
 * place still walks.
 */
export function wayBetween(plan: FloorPlan, a: FloorPoint, b: FloorPoint): readonly FloorPoint[] {
  const key = `${a.x.toFixed(3)},${a.z.toFixed(3)}>${b.x.toFixed(3)},${b.z.toFixed(3)}`;
  const kept = plan.cache.get(key);
  if (kept !== undefined) return kept;
  const away = (k: FloorBlock): boolean => !inside(k, a) && !inside(k, b);
  const straight =
    clear(plan.blocks.filter(away), a, b) && clear(plan.footprints.filter(away), a, b);
  let way: readonly FloorPoint[] = [a, b];
  if (!straight) {
    const out = stepOut(plan.blocks, a);
    const into = stepOut(plan.blocks, b);
    const found = clear(plan.blocks, out, into)
      ? [out, into]
      : search(plan, plan.blocks, out, into);
    if (found !== null) {
      way = [
        a,
        ...(out === a ? [] : [out]),
        ...found.slice(1, -1),
        ...(into === b ? [] : [into]),
        b,
      ];
    }
  }
  plan.cache.set(key, way);
  return way;
}

/** The nearest point clear of every fixture's clearance: the spot itself when it is clear. */
function stepOut(blocks: readonly FloorBlock[], p: FloorPoint): FloorPoint {
  let at = p;
  for (let tries = 0; tries < 4; tries += 1) {
    const holding = blocks.find((k) => inside(k, at));
    if (holding === undefined) return at;
    const edges = [
      { x: holding.x - holding.halfX - STEP_M, z: at.z },
      { x: holding.x + holding.halfX + STEP_M, z: at.z },
      { x: at.x, z: holding.z - holding.halfZ - STEP_M },
      { x: at.x, z: holding.z + holding.halfZ + STEP_M },
    ];
    const from = at;
    const dist = (q: FloorPoint): number => Math.hypot(q.x - from.x, q.z - from.z);
    at = edges.reduce((best, q) => (dist(q) < dist(best) ? q : best));
  }
  return blocks.some((k) => inside(k, at)) ? p : at;
}

/** A* over the grid, eight ways, then pulled tight. */
function search(
  plan: FloorPlan,
  blocks: readonly FloorBlock[],
  a: FloorPoint,
  b: FloorPoint,
): readonly FloorPoint[] | null {
  const { cols, rows } = plan;
  const centre = (i: number): FloorPoint => ({
    x: plan.x0 + (i % cols) * CELL_M,
    z: plan.z0 + Math.floor(i / cols) * CELL_M,
  });
  const cellOf = (p: FloorPoint): number => {
    const c = Math.min(cols - 1, Math.max(0, Math.round((p.x - plan.x0) / CELL_M)));
    const r = Math.min(rows - 1, Math.max(0, Math.round((p.z - plan.z0) / CELL_M)));
    return r * cols + c;
  };
  const start = cellOf(a);
  const goal = cellOf(b);
  const open = (i: number): boolean => i === start || i === goal || plan.shut[i] !== 1;
  const g = new Float64Array(cols * rows).fill(Infinity);
  const came = new Int32Array(cols * rows).fill(-1);
  const done = new Uint8Array(cols * rows);
  const goalAt = centre(goal);
  const h = (i: number): number => {
    const p = centre(i);
    const dx = Math.abs(p.x - goalAt.x);
    const dz = Math.abs(p.z - goalAt.z);
    return Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz);
  };
  /* A binary heap of [f, cell]. */
  const heap: [number, number][] = [];
  const push = (f: number, i: number): void => {
    heap.push([f, i]);
    let k = heap.length - 1;
    while (k > 0) {
      const up = (k - 1) >> 1;
      const parent = heap[up];
      const here = heap[k];
      if (parent === undefined || here === undefined || parent[0] <= here[0]) break;
      heap[up] = here;
      heap[k] = parent;
      k = up;
    }
  };
  const pop = (): number | undefined => {
    const top = heap[0];
    const last = heap.pop();
    if (top === undefined || last === undefined) return undefined;
    if (heap.length > 0) {
      heap[0] = last;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1;
        const r = l + 1;
        let least = k;
        const at = (n: number): number => heap[n]?.[0] ?? Infinity;
        if (l < heap.length && at(l) < at(least)) least = l;
        if (r < heap.length && at(r) < at(least)) least = r;
        if (least === k) break;
        const x = heap[k];
        const y = heap[least];
        if (x === undefined || y === undefined) break;
        heap[k] = y;
        heap[least] = x;
        k = least;
      }
    }
    return top[1];
  };
  g[start] = 0;
  push(h(start), start);
  for (let i = pop(); i !== undefined; i = pop()) {
    if (done[i] === 1) continue;
    done[i] = 1;
    if (i === goal) break;
    const c = i % cols;
    const r = Math.floor(i / cols);
    for (let dr = -1; dr <= 1; dr += 1) {
      for (let dc = -1; dc <= 1; dc += 1) {
        if (dr === 0 && dc === 0) continue;
        const nc = c + dc;
        const nr = r + dr;
        if (nc < 0 || nr < 0 || nc >= cols || nr >= rows) continue;
        const n = nr * cols + nc;
        if (done[n] === 1 || !open(n)) continue;
        /* No cutting a corner between two blocked cells. */
        if (dr !== 0 && dc !== 0 && (!open(r * cols + nc) || !open(nr * cols + c))) continue;
        const step = (dr !== 0 && dc !== 0 ? Math.SQRT2 : 1) * CELL_M;
        const next = (g[i] ?? Infinity) + step;
        if (next < (g[n] ?? Infinity)) {
          g[n] = next;
          came[n] = i;
          push(next + h(n), n);
        }
      }
    }
  }
  if (done[goal] !== 1) return null;
  const cells: FloorPoint[] = [];
  for (let i = goal; i !== start && i !== -1; i = came[i] ?? -1) cells.push(centre(i));
  cells.reverse();
  /* The grid's cells between the two real ends, pulled tight: each run as long as the floor allows. */
  const all = [a, ...cells.slice(0, -1), b];
  const way: FloorPoint[] = [a];
  let from = 0;
  while (from < all.length - 1) {
    let to = all.length - 1;
    const here = all[from];
    while (to > from + 1) {
      const there = all[to];
      if (here !== undefined && there !== undefined && clear(blocks, here, there)) break;
      to -= 1;
    }
    const next = all[to];
    if (next !== undefined) way.push(next);
    from = to;
  }
  return way;
}
