/**
 * The walkable ground of a place, as a grid of costs.
 *
 * A square is open only when a raccoon standing anywhere in it is clear of
 * everything solid, everything shut and the edge of the world. So a line that
 * passes through open squares only is a line that can be walked: that is the
 * whole proof that no route goes through a building, and `walk.test.ts` checks
 * it again with the game's own collision.
 *
 * Only the largest joined-up piece of open ground is kept. A yard with no way
 * in is not somewhere the guide can send anybody, and leaving it out means a
 * search never has to find that out the slow way.
 */

import { GUIDE_WALK, MOVEMENT, ROAD_CLASSES } from '@roomate/content';
import type { Bounds } from '../world/collision.js';
import { guideSolids, type GuideArea, type GuidePoint } from './area.js';

export interface WalkGround {
  readonly cell: number;
  readonly cols: number;
  readonly rows: number;
  readonly minX: number;
  readonly minZ: number;
  /** What a metre costs in each square. Zero is shut. */
  readonly cost: Float32Array;
}

export function squareAt(ground: WalkGround, at: GuidePoint): number {
  const col = Math.floor((at.x - ground.minX) / ground.cell);
  const row = Math.floor((at.z - ground.minZ) / ground.cell);
  if (col < 0 || row < 0 || col >= ground.cols || row >= ground.rows) return -1;
  return row * ground.cols + col;
}

export function middleOf(ground: WalkGround, square: number): GuidePoint {
  const col = square % ground.cols;
  const row = (square - col) / ground.cols;
  return {
    x: ground.minX + (col + 0.5) * ground.cell,
    z: ground.minZ + (row + 0.5) * ground.cell,
  };
}

/** Runs `each` for every square whose middle is within `reach` of a box. */
function squaresNear(
  ground: Omit<WalkGround, 'cost'>,
  box: Bounds,
  reach: number,
  each: (square: number, metres: number) => void,
): void {
  const { cell, cols, rows, minX, minZ } = ground;
  const fromCol = Math.max(0, Math.floor((box.minX - reach - minX) / cell));
  const toCol = Math.min(cols - 1, Math.floor((box.maxX + reach - minX) / cell));
  const fromRow = Math.max(0, Math.floor((box.minZ - reach - minZ) / cell));
  const toRow = Math.min(rows - 1, Math.floor((box.maxZ + reach - minZ) / cell));
  for (let row = fromRow; row <= toRow; row += 1) {
    const z = minZ + (row + 0.5) * cell;
    const dz = z - Math.min(Math.max(z, box.minZ), box.maxZ);
    for (let col = fromCol; col <= toCol; col += 1) {
      const x = minX + (col + 0.5) * cell;
      const dx = x - Math.min(Math.max(x, box.minX), box.maxX);
      const metres = Math.sqrt(dx * dx + dz * dz);
      if (metres < reach) each(row * cols + col, metres);
    }
  }
}

/** Runs `each` for every square whose middle is within `half` of the line a to b. */
function squaresAlong(
  ground: Omit<WalkGround, 'cost'>,
  a: GuidePoint,
  b: GuidePoint,
  half: number,
  each: (square: number) => void,
): void {
  const { cell, cols, minX, minZ } = ground;
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  squaresNear(
    ground,
    {
      minX: Math.min(a.x, b.x),
      maxX: Math.max(a.x, b.x),
      minZ: Math.min(a.z, b.z),
      maxZ: Math.max(a.z, b.z),
    },
    half,
    (square) => {
      const col = square % cols;
      const x = minX + (col + 0.5) * cell;
      const z = minZ + ((square - col) / cols + 0.5) * cell;
      const along = lengthSq === 0 ? 0 : ((x - a.x) * dx + (z - a.z) * dz) / lengthSq;
      const t = Math.min(1, Math.max(0, along));
      const ox = x - (a.x + dx * t);
      const oz = z - (a.z + dz * t);
      if (ox * ox + oz * oz <= half * half) each(square);
    },
  );
}

/** Shuts every open square that is not in the largest joined-up piece. */
function keepLargestPiece(cost: Float32Array, cols: number, rows: number): void {
  const piece = new Int32Array(cost.length);
  const queue = new Int32Array(cost.length);
  let pieces = 0;
  let largest = 0;
  let largestSize = 0;
  for (let from = 0; from < cost.length; from += 1) {
    if (cost[from] === 0 || piece[from] !== 0) continue;
    pieces += 1;
    piece[from] = pieces;
    queue[0] = from;
    let head = 0;
    let tail = 1;
    while (head < tail) {
      const square = queue[head] ?? 0;
      head += 1;
      const col = square % cols;
      const row = (square - col) / cols;
      const next = [
        col > 0 ? square - 1 : -1,
        col < cols - 1 ? square + 1 : -1,
        row > 0 ? square - cols : -1,
        row < rows - 1 ? square + cols : -1,
      ];
      for (const other of next) {
        if (other < 0 || cost[other] === 0 || piece[other] !== 0) continue;
        piece[other] = pieces;
        queue[tail] = other;
        tail += 1;
      }
    }
    if (tail > largestSize) {
      largestSize = tail;
      largest = pieces;
    }
  }
  for (let square = 0; square < cost.length; square += 1) {
    if (piece[square] !== largest) cost[square] = 0;
  }
}

/** The ground of one place. A few milliseconds; make it once and keep it. */
export function walkGround(area: GuideArea): WalkGround {
  const cell = GUIDE_WALK.cellM;
  const { arena, boxes } = guideSolids(area);
  const shape = {
    cell,
    cols: Math.ceil((arena.maxX - arena.minX) / cell),
    rows: Math.ceil((arena.maxZ - arena.minZ) / cell),
    minX: arena.minX,
    minZ: arena.minZ,
  };
  const { cols, rows, minX, minZ } = shape;
  const price = GUIDE_WALK.cost;
  const cost = new Float32Array(cols * rows).fill(price.pavement);

  for (const segment of area.roads?.segments ?? []) {
    const nodes = area.roads?.nodes ?? [];
    const from = nodes.find((node) => node.id === segment.from);
    const to = nodes.find((node) => node.id === segment.to);
    if (from === undefined || to === undefined) continue;
    const half = ROAD_CLASSES[segment.classId].bands.reduce((sum, band) => sum + band.width, 0) / 2;
    const line = [from, ...segment.via, to];
    for (let k = 1; k < line.length; k += 1) {
      const a = line[k - 1];
      const b = line[k];
      if (a === undefined || b === undefined) continue;
      squaresAlong(shape, a, b, half + GUIDE_WALK.kerbM, (square) => {
        if (cost[square] === price.pavement) cost[square] = price.pavement + GUIDE_WALK.kerbCost;
      });
      squaresAlong(shape, a, b, half, (square) => {
        cost[square] = price.carriageway;
      });
    }
  }
  for (const crossing of area.crossings) {
    squaresAlong(shape, crossing.a, crossing.b, GUIDE_WALK.crossingHalfM, (square) => {
      cost[square] = Math.min(cost[square] ?? 0, price.crossing);
    });
  }

  /* Half a square's diagonal, so the whole square is clear and not just its middle. */
  const shutWithin = MOVEMENT.radius + cell * Math.SQRT1_2 + 1e-6;
  const nudged = new Uint8Array(cost.length);
  for (const box of boxes) {
    squaresNear(shape, box, Math.max(shutWithin, GUIDE_WALK.elbowRoomM), (square, metres) => {
      if (metres < shutWithin) cost[square] = 0;
      else nudged[square] = 1;
    });
  }
  for (let square = 0; square < cost.length; square += 1) {
    const col = square % cols;
    const x = minX + (col + 0.5) * cell;
    const z = minZ + ((square - col) / cols + 0.5) * cell;
    const edge = Math.min(x - arena.minX, arena.maxX - x, z - arena.minZ, arena.maxZ - z);
    if (edge < shutWithin) cost[square] = 0;
    else if (nudged[square] === 1 && cost[square] !== 0) {
      cost[square] = (cost[square] ?? 0) + GUIDE_WALK.elbowCost;
    }
  }
  keepLargestPiece(cost, cols, rows);
  return { ...shape, cost };
}
