/**
 * Collision for a walking raccoon: a circle against axis-aligned boxes, with
 * sliding along whatever it hits.
 *
 * Pure and deterministic. The client runs it to predict its own movement and
 * the server runs it to validate; both must agree exactly, so there is no
 * randomness, no wall-clock and no floating-point trickery here.
 */

export interface Box {
  /** Centre of the box on the floor plane. */
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly depth: number;
  /** Rotation about Y in degrees. Only right angles are supported. */
  readonly rotation: number;
}

export interface Bounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** A box's footprint as an axis-aligned rectangle, after a right-angle turn. */
export function boxBounds(box: Box): Bounds {
  const quarterTurns = Math.round(box.rotation / 90) % 2;
  const halfW = (quarterTurns === 0 ? box.width : box.depth) / 2;
  const halfD = (quarterTurns === 0 ? box.depth : box.width) / 2;
  return {
    minX: box.x - halfW,
    maxX: box.x + halfW,
    minZ: box.z - halfD,
    maxZ: box.z + halfD,
  };
}

/** True when a circle of `radius` at (x, z) overlaps the rectangle. */
export function circleHitsBounds(x: number, z: number, radius: number, b: Bounds): boolean {
  const nearestX = Math.min(Math.max(x, b.minX), b.maxX);
  const nearestZ = Math.min(Math.max(z, b.minZ), b.maxZ);
  const dx = x - nearestX;
  const dz = z - nearestZ;
  return dx * dx + dz * dz < radius * radius;
}

export interface Obstacles {
  readonly boxes: readonly Bounds[];
  /** The flat's outer limits; the raccoon never leaves them. */
  readonly arena: Bounds;
}

function blocked(x: number, z: number, radius: number, obstacles: Obstacles): boolean {
  const a = obstacles.arena;
  if (x - radius < a.minX || x + radius > a.maxX) return true;
  if (z - radius < a.minZ || z + radius > a.maxZ) return true;
  for (const box of obstacles.boxes) {
    if (circleHitsBounds(x, z, radius, box)) return true;
  }
  return false;
}

export interface Position {
  readonly x: number;
  readonly z: number;
}

/**
 * Moves from `from` by (dx, dz), stopping at obstacles and sliding along them.
 * Each axis is tried on its own, which is what makes a raccoon slide along a
 * wall instead of sticking to it.
 */
export function moveWithCollision(
  from: Position,
  dx: number,
  dz: number,
  radius: number,
  obstacles: Obstacles,
): Position {
  let { x, z } = from;

  if (dx !== 0 && !blocked(x + dx, z, radius, obstacles)) x += dx;
  if (dz !== 0 && !blocked(x, z + dz, radius, obstacles)) z += dz;

  return { x, z };
}

/** Metres from this spot to the nearest thing it would bump into. */
export function clearanceAt(x: number, z: number, obstacles: Obstacles): number {
  const a = obstacles.arena;
  let least = Math.min(x - a.minX, a.maxX - x, z - a.minZ, a.maxZ - z);
  for (const box of obstacles.boxes) {
    const nearestX = Math.min(Math.max(x, box.minX), box.maxX);
    const nearestZ = Math.min(Math.max(z, box.minZ), box.maxZ);
    least = Math.min(least, Math.hypot(x - nearestX, z - nearestZ));
  }
  return least;
}

/** Squared distance from a point to the segment from `a` to `b`. */
function toSegmentSq(px: number, pz: number, a: Position, b: Position): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const lengthSq = dx * dx + dz * dz;
  const along = lengthSq === 0 ? 0 : ((px - a.x) * dx + (pz - a.z) * dz) / lengthSq;
  const t = Math.min(1, Math.max(0, along));
  const ex = a.x + dx * t - px;
  const ez = a.z + dz * t - pz;
  return ex * ex + ez * ez;
}

/** True when the segment from `a` to `b` passes through the rectangle. */
function crossesBounds(a: Position, b: Position, box: Bounds): boolean {
  let from = 0;
  let to = 1;
  for (const [start, end, min, max] of [
    [a.x, b.x, box.minX, box.maxX],
    [a.z, b.z, box.minZ, box.maxZ],
  ] as const) {
    const run = end - start;
    if (run === 0) {
      if (start < min || start > max) return false;
      continue;
    }
    const one = (min - start) / run;
    const two = (max - start) / run;
    from = Math.max(from, Math.min(one, two));
    to = Math.min(to, Math.max(one, two));
    if (from > to) return false;
  }
  return true;
}

/**
 * True when a circle of `radius` can go straight from `a` to `b` and touch
 * nothing on the way. Exact, not sampled: the answer does not depend on how
 * long the line is or how fast anybody walks it.
 */
export function clearLine(a: Position, b: Position, radius: number, obstacles: Obstacles): boolean {
  if (blocked(a.x, a.z, radius, obstacles) || blocked(b.x, b.z, radius, obstacles)) return false;
  const radiusSq = radius * radius;
  for (const box of obstacles.boxes) {
    if (crossesBounds(a, b, box)) return false;
    /* Both ends are clear, so only a corner can be nearer than the radius. */
    if (
      toSegmentSq(box.minX, box.minZ, a, b) < radiusSq ||
      toSegmentSq(box.minX, box.maxZ, a, b) < radiusSq ||
      toSegmentSq(box.maxX, box.minZ, a, b) < radiusSq ||
      toSegmentSq(box.maxX, box.maxZ, a, b) < radiusSq
    )
      return false;
  }
  return true;
}

/** The eight headings a wedged raccoon tries, in a fixed order. */
const COMPASS: readonly Position[] = [
  { x: 0, z: 1 },
  { x: 1, z: 0 },
  { x: 0, z: -1 },
  { x: -1, z: 0 },
  { x: 0.7071, z: 0.7071 },
  { x: 0.7071, z: -0.7071 },
  { x: -0.7071, z: -0.7071 },
  { x: -0.7071, z: 0.7071 },
];

/**
 * Which way to step when the way the raccoon wants to go is shut.
 *
 * Collision slides along one axis at a time, which leaves a pocket in the
 * inside corner of a chair: both axes are blocked, every step is refused and
 * nothing the steering does helps. A roommate found one on the way to bed,
 * stood in it until the walk timed out, blacklisted his own bed for the rest
 * of the day and slept on the sofa instead.
 *
 * So a raccoon that is getting nowhere steps towards open floor first: of
 * the eight compass headings, whichever legal one leaves it with the most
 * room. Deterministic — fixed order, fixed step, no randomness — so the
 * client's prediction and the server's answer still agree. Null when it is
 * properly walled in, which is the caller's cue to give up.
 */
export function clearingStep(
  from: Position,
  radius: number,
  obstacles: Obstacles,
  step = radius,
): Position | null {
  let best: { dir: Position; room: number } | null = null;
  for (const dir of COMPASS) {
    const x = from.x + dir.x * step;
    const z = from.z + dir.z * step;
    if (blocked(x, z, radius, obstacles)) continue;
    const room = clearanceAt(x, z, obstacles);
    if (best === null || room > best.room + 1e-6) best = { dir, room };
  }
  return best === null ? null : best.dir;
}

/** True when a position is somewhere a raccoon could legally stand. */
export function isWalkable(x: number, z: number, radius: number, obstacles: Obstacles): boolean {
  return !blocked(x, z, radius, obstacles);
}
