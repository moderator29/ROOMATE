/**
 * Getting there.
 *
 * A walkability grid baked once per apartment from the same `isWalkable` the
 * player's own collision uses, then a breadth-first search over it. The
 * design document argues for hand-authored waypoints instead, and it is right
 * that a flat is small — but the flat is also being redressed every day, and
 * a graph of hand-placed coordinates goes stale the moment a sofa moves. The
 * grid is derived from the furniture, so it cannot.
 *
 * Determinism: neighbours are visited in a fixed order and ties break on cell
 * index, never on the iteration order of a map.
 */

import { MOVEMENT, type ApartmentDef } from '@roomate/content';
import { isWalkable } from '../world/collision.js';
import { buildObstacles } from '../world/obstacles.js';

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** How close is close enough to count a waypoint as reached, in metres. */
export const WAYPOINT_REACH = 0.45;

export interface NavGrid {
  readonly cell: number;
  readonly cols: number;
  readonly rows: number;
  /** One byte a cell: 1 walkable, 0 not. */
  readonly walkable: Uint8Array;
}

const GRIDS = new Map<string, NavGrid>();

/**
 * The grid is sampled at the same radius the collision uses, so a route the
 * search finds is a route the raccoon can actually walk. Sampling wider than
 * the body is tempting — it opens doorways that furniture has narrowed — but
 * it only moves the failure from the search to the wall.
 */
export function buildNavGrid(apartment: ApartmentDef): NavGrid {
  const cell = apartment.cellSize;
  const cols = Math.ceil(apartment.width / cell);
  const rows = Math.ceil(apartment.depth / cell);
  const obstacles = buildObstacles(apartment);
  const walkable = new Uint8Array(cols * rows);
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < cols; col += 1) {
      const x = (col + 0.5) * cell;
      const z = (row + 0.5) * cell;
      walkable[row * cols + col] = isWalkable(x, z, MOVEMENT.radius, obstacles) ? 1 : 0;
    }
  }
  return { cell, cols, rows, walkable };
}

/** The grid for this apartment, baked on first use and kept. */
export function navGridFor(apartment: ApartmentDef): NavGrid {
  const found = GRIDS.get(apartment.id);
  if (found) return found;
  const built = buildNavGrid(apartment);
  GRIDS.set(apartment.id, built);
  return built;
}

function cellIndex(grid: NavGrid, point: Point): number {
  const col = Math.min(grid.cols - 1, Math.max(0, Math.floor(point.x / grid.cell)));
  const row = Math.min(grid.rows - 1, Math.max(0, Math.floor(point.z / grid.cell)));
  return row * grid.cols + col;
}

function centreOf(grid: NavGrid, index: number): Point {
  const col = index % grid.cols;
  const row = Math.floor(index / grid.cols);
  return { x: (col + 0.5) * grid.cell, z: (row + 0.5) * grid.cell };
}

/** The nearest walkable cell, searched in rings so the answer is stable. */
function walkableNear(grid: NavGrid, point: Point, maxRings = 6): number | undefined {
  const start = cellIndex(grid, point);
  if (grid.walkable[start] === 1) return start;
  const col0 = start % grid.cols;
  const row0 = Math.floor(start / grid.cols);
  for (let ring = 1; ring <= maxRings; ring += 1) {
    for (let drow = -ring; drow <= ring; drow += 1) {
      for (let dcol = -ring; dcol <= ring; dcol += 1) {
        if (Math.max(Math.abs(drow), Math.abs(dcol)) !== ring) continue;
        const col = col0 + dcol;
        const row = row0 + drow;
        if (col < 0 || row < 0 || col >= grid.cols || row >= grid.rows) continue;
        const index = row * grid.cols + col;
        if (grid.walkable[index] === 1) return index;
      }
    }
  }
  return undefined;
}

/** Fixed order, so two machines expand the same cells in the same sequence. */
const NEIGHBOURS: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];

/**
 * The waypoints to walk through on the way from one point to another, not
 * including the destination. Empty means walk straight at it, or that there
 * is no route at all — the caller gives up either way, which is the right
 * behaviour for both.
 */
export function findPath(grid: NavGrid, from: Point, to: Point): readonly Point[] {
  const start = walkableNear(grid, from);
  const goal = walkableNear(grid, to);
  if (start === undefined || goal === undefined) return [];
  if (start === goal) return [];

  const cameFrom = new Int32Array(grid.cols * grid.rows).fill(-1);
  const seen = new Uint8Array(grid.cols * grid.rows);
  seen[start] = 1;
  const queue: number[] = [start];
  let head = 0;
  let found = false;

  while (head < queue.length) {
    const current = queue[head];
    head += 1;
    if (current === undefined) break;
    if (current === goal) {
      found = true;
      break;
    }
    const col = current % grid.cols;
    const row = Math.floor(current / grid.cols);
    for (const [dcol, drow] of NEIGHBOURS) {
      const nextCol = col + dcol;
      const nextRow = row + drow;
      if (nextCol < 0 || nextRow < 0 || nextCol >= grid.cols || nextRow >= grid.rows) continue;
      const index = nextRow * grid.cols + nextCol;
      if (seen[index] === 1 || grid.walkable[index] === 0) continue;
      // A diagonal is only taken when both of its sides are clear, so nobody
      // squeezes through the corner of a worktop.
      if (dcol !== 0 && drow !== 0) {
        if (grid.walkable[row * grid.cols + nextCol] === 0) continue;
        if (grid.walkable[nextRow * grid.cols + col] === 0) continue;
      }
      seen[index] = 1;
      cameFrom[index] = current;
      queue.push(index);
    }
  }

  if (!found) return [];

  const cells: number[] = [];
  let cursor = goal;
  while (cursor !== start) {
    cells.unshift(cursor);
    const previous = cameFrom[cursor];
    if (previous === undefined || previous < 0) return [];
    cursor = previous;
  }

  // Keep only the cells where the route changes direction: a raccoon should
  // cross the living room in one go, not in forty little steps.
  const corners: Point[] = [];
  for (let i = 0; i < cells.length; i += 1) {
    const cellAt = cells[i];
    const previous = i === 0 ? start : cells[i - 1];
    const next = cells[i + 1];
    if (cellAt === undefined || previous === undefined) continue;
    if (next === undefined) {
      corners.push(centreOf(grid, cellAt));
      continue;
    }
    const inDir = direction(grid, previous, cellAt);
    const outDir = direction(grid, cellAt, next);
    if (inDir !== outDir) corners.push(centreOf(grid, cellAt));
  }
  return corners;
}

function direction(grid: NavGrid, from: number, to: number): string {
  const dcol = Math.sign((to % grid.cols) - (from % grid.cols));
  const drow = Math.sign(Math.floor(to / grid.cols) - Math.floor(from / grid.cols));
  return `${dcol},${drow}`;
}

/** Convenience for callers that only have the apartment. */
export function routeBetween(apartment: ApartmentDef, from: Point, to: Point): readonly Point[] {
  return findPath(navGridFor(apartment), from, to);
}
