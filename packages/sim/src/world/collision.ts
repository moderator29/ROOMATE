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

/** True when a position is somewhere a raccoon could legally stand. */
export function isWalkable(x: number, z: number, radius: number, obstacles: Obstacles): boolean {
  return !blocked(x, z, radius, obstacles);
}
