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
  /** Of those, what is really there: `boxes` also shuts the gaps nobody fits through (`gapsTooNarrow`). */
  readonly solid?: readonly Bounds[];
  /** Of those, the walls. Where it is not said, anything may be one (`outOfThings`). */
  readonly walls?: readonly Bounds[];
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

/** What one step could touch: found once for the step, then asked by each try. Reused, never kept. */
const near: Bounds[] = [];

function findNear(from: Position, reach: number, boxes: readonly Bounds[]): void {
  near.length = 0;
  for (const box of boxes) {
    if (from.x < box.minX - reach || from.x > box.maxX + reach) continue;
    if (from.z < box.minZ - reach || from.z > box.maxZ + reach) continue;
    near.push(box);
  }
}

/** Walking all but straight at a corner he still goes round it at this share of his pace. */
const ROUND_AT_LEAST = 0.5;

/**
 * The way round a corner his shoulder has caught: of the corners in reach,
 * the one that lets him on furthest along the way he is going. The step runs
 * along his own round edge there, so it always leaves the corner a little
 * further off. Null when he is up against flat sides only.
 */
function roundCorner(
  from: Position,
  dx: number,
  dz: number,
  radius: number,
  arena: Bounds,
  won: number,
): Position | null {
  const step = Math.hypot(dx, dz);
  const reach = radius + step;
  let furthest = won;
  let best: Position | null = null;
  for (const box of near) {
    const outX = from.x < box.minX ? from.x - box.minX : from.x > box.maxX ? from.x - box.maxX : 0;
    if (outX === 0) continue;
    const outZ = from.z < box.minZ ? from.z - box.minZ : from.z > box.maxZ ? from.z - box.maxZ : 0;
    if (outZ === 0) continue;
    const apart = outX * outX + outZ * outZ;
    if (apart >= reach * reach) continue;
    const across = Math.sqrt(apart);
    const share = (dz * outX - dx * outZ) / across;
    const along = Math.sign(share) * Math.max(Math.abs(share), step * ROUND_AT_LEAST);
    const gained = share * along;
    if (gained <= furthest) continue;
    const to = { x: from.x - (outZ / across) * along, z: from.z + (outX / across) * along };
    if (!clearLine(from, to, radius, { boxes: near, arena })) continue;
    furthest = gained;
    best = to;
  }
  return best;
}

/** The least part of a step still worth taking to come right up to a thing. */
const LEAST_PART = 0.1;

/**
 * Moves from `from` by (dx, dz), stopping at obstacles and sliding along them.
 * Each axis is tried on its own, which is what makes a raccoon slide along a
 * wall instead of sticking to it. A corner caught by the shoulder is gone
 * round: walking past a table, or through a door a little off its middle,
 * used to stop him dead with the stick held. Where none of that fits he takes
 * the part of the step that does, so at ten frames a second he is not left
 * standing a stride short of the way on.
 */
export function moveWithCollision(
  from: Position,
  dx: number,
  dz: number,
  radius: number,
  obstacles: Obstacles,
): Position {
  const { arena } = obstacles;
  const step = Math.hypot(dx, dz);
  findNear(from, radius + step, obstacles.boxes);
  let to = stepAmongNear(from, dx, dz, radius, arena);
  for (let share = 0.5; to === from && share > LEAST_PART; share /= 2)
    to = stepAmongNear(from, dx * share, dz * share, radius, arena);
  return { x: to.x, z: to.z };
}

/** Whether he can slide along one axis and touch nothing of what is `near`, on the way or at the end of it. */
function slideClear(
  x0: number,
  x1: number,
  z0: number,
  z1: number,
  radius: number,
  arena: Bounds,
): boolean {
  if (x1 - radius < arena.minX || x1 + radius > arena.maxX) return false;
  if (z1 - radius < arena.minZ || z1 + radius > arena.maxZ) return false;
  const lowX = Math.min(x0, x1);
  const highX = Math.max(x0, x1);
  const lowZ = Math.min(z0, z1);
  const highZ = Math.max(z0, z1);
  for (const box of near) {
    const x = box.minX > highX ? box.minX - highX : lowX > box.maxX ? lowX - box.maxX : 0;
    if (x >= radius) continue;
    const z = box.minZ > highZ ? box.minZ - highZ : lowZ > box.maxZ ? lowZ - box.maxZ : 0;
    if (x * x + z * z >= radius * radius) continue;
    /* Stood in it already (a chair put down on him), he may always step out. */
    if (circleHitsBounds(x0, z0, radius, box) && !circleHitsBounds(x1, z1, radius, box)) continue;
    return false;
  }
  return true;
}

/** One step among what is `near`, or `from` itself when he cannot move. */
function stepAmongNear(
  from: Position,
  dx: number,
  dz: number,
  radius: number,
  arena: Bounds,
): Position {
  let { x, z } = from;
  if (dx !== 0 && slideClear(x, x + dx, z, z, radius, arena)) x += dx;
  if (dz !== 0 && slideClear(x, x, z, z + dz, radius, arena)) z += dz;
  if (x === from.x + dx && z === from.z + dz) return { x, z };

  /* What sliding won him, and a corner has to better. */
  const won = (x - from.x) * dx + (z - from.z) * dz;
  const round = roundCorner(from, dx, dz, radius, arena, won);
  if (round !== null) return round;
  return x === from.x && z === from.z ? from : { x, z };
}

/** How far off free floor is looked for, and in what steps, in metres. */
const OUT_OF_THINGS = { step: 0.01, reach: 3 } as const;

/** The ways out that are tried, straight ones first. Rounded, so every machine has the same ones. */
const WAYS_OUT: readonly Position[] = [0, 8, 16, 24]
  .concat(Array.from({ length: 32 }, (_, i) => i).filter((i) => i % 8 !== 0))
  .map((i) => {
    const angle = (i * Math.PI) / 16;
    return {
      x: Math.round(Math.sin(angle) * 1e4) / 1e4,
      z: Math.round(Math.cos(angle) * 1e4) / 1e4,
    };
  });

/**
 * Where he is stood when a thing is where he is: put down against a sofa, a
 * chair pushed onto him, a place he left before the room was changed. From
 * inside, every step along the thing is refused, and he stood there with the
 * stick held. He is on the nearest free floor instead, and at once, so the
 * client and the server agree whatever their time steps are.
 *
 * His middle never goes through a wall he is not standing in, so he is not put
 * into the next room. Whoever stands free is left alone:
 * the very same object comes back. So is he who has no way out within reach.
 */
export function outOfThings(from: Position, radius: number, obstacles: Obstacles): Position {
  if (!blocked(from.x, from.z, radius, obstacles)) return from;
  findNear(from, radius + OUT_OF_THINGS.reach, obstacles.boxes);
  const about = { boxes: near, arena: obstacles.arena };
  const across = (obstacles.walls ?? near).filter(
    (box) => from.x < box.minX || from.x > box.maxX || from.z < box.minZ || from.z > box.maxZ,
  );
  const steps = Math.round(OUT_OF_THINGS.reach / OUT_OF_THINGS.step);
  for (let i = 1; i <= steps; i += 1)
    for (const way of WAYS_OUT) {
      const far = i * OUT_OF_THINGS.step;
      const to = { x: from.x + way.x * far, z: from.z + way.z * far };
      if (blocked(to.x, to.z, radius, about)) continue;
      if (across.some((box) => crossesBounds(from, to, box))) continue;
      return to;
    }
  return from;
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
