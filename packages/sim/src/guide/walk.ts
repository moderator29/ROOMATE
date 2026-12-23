/**
 * The way on foot: the cheapest line over the walkable ground, pulled tight.
 *
 * `ai/navigate.ts` already finds a raccoon's way round a flat, and indoors it
 * is still the one to use. It counts squares, so to it a road is as good as a
 * pavement. A street needs the ground weighed: this keeps to the pavement and
 * crosses where a crossing is painted.
 *
 * Deterministic: squares are visited in a fixed order and a tie goes to the
 * lower square, never to a map's own order.
 */

import { GUIDE_WALK, MOVEMENT } from '@roomate/content';
import { isWalkable, type Obstacles } from '../world/collision.js';
import { guideSolids, lengthOf, apartM, type GuideArea, type GuidePoint } from './area.js';
import { middleOf, squareAt, walkGround, type WalkGround } from './ground.js';

export interface FootRoute {
  readonly kind: 'foot';
  readonly area: string;
  readonly points: readonly GuidePoint[];
  readonly metres: number;
}

export interface WalkGuide {
  readonly area: string;
  readonly ground: WalkGround;
  readonly solids: Obstacles;
}

export function walkGuide(area: GuideArea): WalkGuide {
  return { area: area.id, ground: walkGround(area), solids: guideSolids(area) };
}

/** Closer than this the body is touching: a player leaning on a wall is still on the ground. */
const TOUCH_M = 0.01;
const SAMPLE_M = 0.05;

/** Whether a raccoon can walk this straight line without meeting anything. */
export function lineIsClear(
  solids: Obstacles,
  a: GuidePoint,
  b: GuidePoint,
  radius: number = MOVEMENT.radius,
): boolean {
  const steps = Math.max(1, Math.ceil(apartM(a, b) / SAMPLE_M));
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const x = a.x + (b.x - a.x) * t;
    const z = a.z + (b.z - a.z) * t;
    if (!isWalkable(x, z, radius - TOUCH_M, solids)) return false;
  }
  return true;
}

/**
 * The open square a point joins the ground at: its own, or the nearest one a
 * raccoon can walk straight to. Null when there is none in reach.
 */
export function joinSquare(guide: WalkGuide, at: GuidePoint): number | null {
  const { ground } = guide;
  const own = squareAt(ground, at);
  if (own >= 0 && (ground.cost[own] ?? 0) > 0) return own;
  const reach = Math.ceil(GUIDE_WALK.joinM / ground.cell);
  const col0 = Math.floor((at.x - ground.minX) / ground.cell);
  const row0 = Math.floor((at.z - ground.minZ) / ground.cell);
  const near: { square: number; metres: number }[] = [];
  for (
    let row = Math.max(0, row0 - reach);
    row <= Math.min(ground.rows - 1, row0 + reach);
    row += 1
  )
    for (
      let col = Math.max(0, col0 - reach);
      col <= Math.min(ground.cols - 1, col0 + reach);
      col += 1
    ) {
      const square = row * ground.cols + col;
      if ((ground.cost[square] ?? 0) === 0) continue;
      const metres = apartM(at, middleOf(ground, square));
      if (metres <= GUIDE_WALK.joinM) near.push({ square, metres });
    }
  near.sort((a, b) => a.metres - b.metres || a.square - b.square);
  return (
    near.find((entry) => lineIsClear(guide.solids, at, middleOf(ground, entry.square)))?.square ??
    null
  );
}

/** The nearest open ground to any point at all, for a pin dropped on a roof. */
export function nearestOpen(guide: WalkGuide, at: GuidePoint): GuidePoint | null {
  const { ground } = guide;
  const own = squareAt(ground, at);
  if (own >= 0 && (ground.cost[own] ?? 0) > 0) return at;
  let best: GuidePoint | null = null;
  let least = Number.POSITIVE_INFINITY;
  for (let square = 0; square < ground.cost.length; square += 1) {
    if ((ground.cost[square] ?? 0) === 0) continue;
    const middle = middleOf(ground, square);
    const metres = apartM(at, middle);
    if (metres < least) {
      least = metres;
      best = middle;
    }
  }
  return best;
}

/** What it costs to walk a straight line, or null if any of it is shut. */
function lineCost(ground: WalkGround, a: GuidePoint, b: GuidePoint): number | null {
  const metres = apartM(a, b);
  if (metres === 0) return 0;
  /* Every square the line enters, in order: step to each grid line it crosses. */
  const cuts: number[] = [0, 1];
  const cross = (from: number, to: number, origin: number): void => {
    const start = (from - origin) / ground.cell;
    const end = (to - origin) / ground.cell;
    if (start === end) return;
    for (let line = Math.ceil(Math.min(start, end)); line <= Math.max(start, end); line += 1) {
      const t = (line - start) / (end - start);
      if (t > 0 && t < 1) cuts.push(t);
    }
  };
  cross(a.x, b.x, ground.minX);
  cross(a.z, b.z, ground.minZ);
  cuts.sort((p, q) => p - q);
  let total = 0;
  for (let k = 1; k < cuts.length; k += 1) {
    const from = cuts[k - 1] ?? 0;
    const to = cuts[k] ?? 0;
    if (to - from < 1e-9) continue;
    const mid = (from + to) / 2;
    const square = squareAt(ground, { x: a.x + (b.x - a.x) * mid, z: a.z + (b.z - a.z) * mid });
    const price = square < 0 ? 0 : (ground.cost[square] ?? 0);
    if (price === 0) return null;
    total += price * (to - from) * metres;
  }
  return total;
}

const STEPS: readonly (readonly [number, number])[] = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
  [1, -1],
  [1, 1],
  [-1, 1],
  [-1, -1],
];

/** A smallest-first queue of squares; equal scores leave lowest square first. */
class SquareQueue {
  private readonly squares: number[] = [];
  private readonly scores: number[] = [];

  get size(): number {
    return this.squares.length;
  }

  private before(i: number, j: number): boolean {
    const a = this.scores[i] ?? 0;
    const b = this.scores[j] ?? 0;
    return a < b || (a === b && (this.squares[i] ?? 0) < (this.squares[j] ?? 0));
  }

  private swap(i: number, j: number): void {
    const square = this.squares[i] ?? 0;
    const score = this.scores[i] ?? 0;
    this.squares[i] = this.squares[j] ?? 0;
    this.scores[i] = this.scores[j] ?? 0;
    this.squares[j] = square;
    this.scores[j] = score;
  }

  push(square: number, score: number): void {
    let at = this.squares.push(square) - 1;
    this.scores.push(score);
    while (at > 0) {
      const up = (at - 1) >> 1;
      if (!this.before(at, up)) break;
      this.swap(at, up);
      at = up;
    }
  }

  pop(): number {
    const top = this.squares[0] ?? -1;
    this.swap(0, this.squares.length - 1);
    this.squares.pop();
    this.scores.pop();
    let at = 0;
    for (;;) {
      const left = at * 2 + 1;
      const right = left + 1;
      let least = at;
      if (left < this.squares.length && this.before(left, least)) least = left;
      if (right < this.squares.length && this.before(right, least)) least = right;
      if (least === at) return top;
      this.swap(at, least);
      at = least;
    }
  }
}

function cheapestSquares(ground: WalkGround, start: number, goal: number): number[] | null {
  const { cols, rows, cell, cost } = ground;
  const spent = new Float64Array(cost.length).fill(Number.POSITIVE_INFINITY);
  const from = new Int32Array(cost.length).fill(-1);
  const done = new Uint8Array(cost.length);
  const goalCol = goal % cols;
  const goalRow = (goal - goalCol) / cols;
  const least = GUIDE_WALK.cost.pavement;
  const ahead = (col: number, row: number): number => {
    const dx = Math.abs(col - goalCol);
    const dz = Math.abs(row - goalRow);
    return (Math.max(dx, dz) + (Math.SQRT2 - 1) * Math.min(dx, dz)) * cell * least;
  };
  const queue = new SquareQueue();
  spent[start] = 0;
  queue.push(start, 0);
  while (queue.size > 0) {
    const square = queue.pop();
    if (square === goal) break;
    if (done[square] === 1) continue;
    done[square] = 1;
    const col = square % cols;
    const row = (square - col) / cols;
    const here = cost[square] ?? 0;
    for (const [dCol, dRow] of STEPS) {
      const nextCol = col + dCol;
      const nextRow = row + dRow;
      if (nextCol < 0 || nextRow < 0 || nextCol >= cols || nextRow >= rows) continue;
      const next = nextRow * cols + nextCol;
      const price = cost[next] ?? 0;
      if (price === 0 || done[next] === 1) continue;
      const diagonal = dCol !== 0 && dRow !== 0;
      if (diagonal && (cost[row * cols + nextCol] === 0 || cost[nextRow * cols + col] === 0)) {
        continue;
      }
      const step = ((here + price) / 2) * cell * (diagonal ? Math.SQRT2 : 1);
      const total = (spent[square] ?? 0) + step;
      if (total >= (spent[next] ?? 0)) continue;
      spent[next] = total;
      from[next] = square;
      queue.push(next, total + ahead(nextCol, nextRow));
    }
  }
  if (goal !== start && (from[goal] ?? -1) < 0) return null;
  const path = [goal];
  for (let at = goal; at !== start;) {
    at = from[at] ?? start;
    path.push(at);
  }
  return path.reverse();
}

/** Keeps the bends of a path and lets out every one a straight line does as well as. */
function pullTight(ground: WalkGround, path: readonly GuidePoint[]): GuidePoint[] {
  const bends = path.filter((point, k) => {
    const before = path[k - 1];
    const after = path[k + 1];
    if (before === undefined || after === undefined) return true;
    return (
      Math.abs(
        (point.x - before.x) * (after.z - point.z) - (point.z - before.z) * (after.x - point.x),
      ) > 1e-9
    );
  });
  const spent = [0];
  for (let k = 1; k < bends.length; k += 1) {
    const a = bends[k - 1];
    const b = bends[k];
    const step = a === undefined || b === undefined ? null : lineCost(ground, a, b);
    spent.push((spent[k - 1] ?? 0) + (step ?? 0));
  }
  const kept: GuidePoint[] = [];
  let at = 0;
  while (at < bends.length) {
    const here = bends[at];
    if (here === undefined) break;
    kept.push(here);
    if (at === bends.length - 1) break;
    let next = at + 1;
    for (let far = bends.length - 1; far > at + 1; far -= 1) {
      const there = bends[far];
      const straight = there === undefined ? null : lineCost(ground, here, there);
      if (straight !== null && straight <= (spent[far] ?? 0) - (spent[at] ?? 0) + 0.05) {
        next = far;
        break;
      }
    }
    at = next;
  }
  return kept;
}

/** The way on foot from one point to another, or null when there is none to offer. */
export function footRoute(guide: WalkGuide, from: GuidePoint, to: GuidePoint): FootRoute | null {
  const start = joinSquare(guide, from);
  const goal = joinSquare(guide, to);
  if (start === null || goal === null) return null;
  if (apartM(from, to) < 0.01) {
    return { kind: 'foot', area: guide.area, points: [from, to], metres: 0 };
  }
  const { ground } = guide;
  const squares = cheapestSquares(ground, start, goal);
  if (squares === null) return null;
  const middles = squares.map((square) => middleOf(ground, square));
  /* An end inside an open square stands in for that square's middle, so no route starts with a hook. */
  const own = (point: GuidePoint, square: number): boolean => squareAt(ground, point) === square;
  const body = [...(own(from, start) ? [from, ...middles.slice(1)] : middles)];
  if (own(to, goal)) {
    if (body.length > 1) body.pop();
    body.push(to);
  }
  const points = pullTight(ground, body);
  if (!own(from, start)) points.unshift(from);
  if (!own(to, goal)) points.push(to);
  return { kind: 'foot', area: guide.area, points, metres: lengthOf(points) };
}
