/**
 * How far back a lens may stand from him with nothing between them.
 *
 * The world is solid (23 December 2026): walls, doors and furniture are never
 * faded for the lens, so the lens has to stand where it can see. This is the
 * measuring. A place is a list of upright boxes on its floor plan (a stretch
 * of wall, the band over a doorway, a door leaf as it stands this frame, a
 * wardrobe), and a line from his chest to the lens is tried against them.
 *
 * It is exact, it needs no physics engine, and it allocates nothing: every
 * frame reuses the same numbers.
 */

/** An upright box: where its middle is, half its two sides, its turn about the vertical, its underside and its top. */
export interface SolidBox {
  x: number;
  z: number;
  halfWidth: number;
  halfDepth: number;
  cos: number;
  sin: number;
  base: number;
  top: number;
  /** A door leaf that is not hung now, or one that is folded away: not there. */
  off?: boolean;
}

export function solidBox(
  x: number,
  z: number,
  halfWidth: number,
  halfDepth: number,
  turn: number,
  base: number,
  top: number,
): SolidBox {
  return { x, z, halfWidth, halfDepth, cos: Math.cos(turn), sin: Math.sin(turn), base, top };
}

/** Where a level line enters and leaves a box's plan, `spare` metres bigger all round. */
const span = { from: 0, to: 0 };

/** Fills `span`; false where the line misses it, or starts inside it. */
function crosses(
  box: SolidBox,
  x: number,
  z: number,
  dx: number,
  dz: number,
  spare: number,
): boolean {
  const ex = x - box.x;
  const ez = z - box.z;
  const ox = ex * box.cos - ez * box.sin;
  const oz = ex * box.sin + ez * box.cos;
  const vx = dx * box.cos - dz * box.sin;
  const vz = dx * box.sin + dz * box.cos;
  const hw = box.halfWidth + spare;
  const hd = box.halfDepth + spare;
  let from = Number.NEGATIVE_INFINITY;
  let to = Number.POSITIVE_INFINITY;
  if (Math.abs(vx) < 1e-9) {
    if (Math.abs(ox) > hw) return false;
  } else {
    const a = (-hw - ox) / vx;
    const b = (hw - ox) / vx;
    from = Math.min(a, b);
    to = Math.max(a, b);
  }
  if (Math.abs(vz) < 1e-9) {
    if (Math.abs(oz) > hd) return false;
  } else {
    const a = (-hd - oz) / vz;
    const b = (hd - oz) / vz;
    from = Math.max(from, Math.min(a, b));
    to = Math.min(to, Math.max(a, b));
  }
  if (from > to || to <= 0) return false;
  span.from = from;
  span.to = to;
  return true;
}

/** How far along a level line a box begins, in metres, or null where the line misses it. */
export function enters(box: SolidBox, x: number, z: number, dx: number, dz: number): number | null {
  return crosses(box, x, z, dx, dz, 0) ? Math.max(0, span.from) : null;
}

/** True when a spot on the plan is inside the box. */
function within(box: SolidBox, x: number, z: number): boolean {
  const ex = x - box.x;
  const ez = z - box.z;
  return (
    Math.abs(ex * box.cos - ez * box.sin) < box.halfWidth &&
    Math.abs(ex * box.sin + ez * box.cos) < box.halfDepth
  );
}

/**
 * The furthest along the floor, up to `wanted`, a lens may stand from
 * (`x`, `y`, `z`) on the level bearing (`dx`, `dz`) at height `height`, with
 * the straight line back to him clear of every box by `spare`.
 *
 * A box stops the line where the line would go through it. A lens nearer than
 * the box is always clear of it; one further off may still see over a low
 * piece or under a door's head.
 */
export function clearReach(
  boxes: readonly SolidBox[],
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  height: number,
  wanted: number,
  spare: number,
): number {
  let reach = wanted;
  /* Coming in for one box can put another in the way; each pass only comes in, and few are needed. */
  for (let pass = 0; pass < 4; pass += 1) {
    const before = reach;
    for (let i = 0; i < boxes.length; i += 1) {
      const box = boxes[i];
      if (box === undefined || box.off === true) continue;
      reach = heldBy(box, x, y, z, dx, dz, height, reach, spare);
    }
    if (reach === before) break;
  }
  return Math.max(0, reach);
}

/** The furthest up to `reach` that this one box allows. */
function heldBy(
  box: SolidBox,
  x: number,
  y: number,
  z: number,
  dx: number,
  dz: number,
  height: number,
  reach: number,
  spare: number,
): number {
  const over = box.top + spare;
  const under = box.base - spare;
  const rise = height - y;
  /* The line climbs from his chest to the lens: what is wholly under or over both never stops it. */
  if (rise >= 0 ? over <= y || under >= height : over <= height || under >= y) return reach;
  if (!crosses(box, x, z, dx, dz, spare)) return reach;
  if (span.from <= 0) {
    /* He stands against it, nearer than the spare: measured as it is. On it or in it, it is his seat. */
    if (within(box, x, z) || !crosses(box, x, z, dx, dz, 0)) return reach;
  }
  const { from, to } = span;
  if (reach <= from) return reach;
  const slope = rise / reach;
  /* Heights of the line where it comes to the box and where it leaves it (or ends). */
  const near = y + slope * from;
  const far = y + slope * Math.min(to, reach);
  if (Math.min(near, far) >= over || Math.max(near, far) <= under) return reach;
  /* A steeper line goes over it: nearer in, the same height is steeper. */
  const overIt = rise > 0 && over > y ? (rise * from) / (over - y) : 0;
  return Math.max(Math.max(0, from), Math.min(reach, overIt));
}

/** Whether nothing stands in a straight line between two points, the boxes as big as they are. */
export function seesPast(
  boxes: readonly SolidBox[],
  x: number,
  y: number,
  z: number,
  eyeX: number,
  eyeY: number,
  eyeZ: number,
): boolean {
  const flat = Math.hypot(eyeX - x, eyeZ - z);
  if (flat < 1e-6) return true;
  const dx = (eyeX - x) / flat;
  const dz = (eyeZ - z) / flat;
  return clearReach(boxes, x, y, z, dx, dz, eyeY, flat, 0) >= flat - 1e-6;
}

/** Whether a point is inside any box, or within `spare` metres of one. */
export function insideAny(
  boxes: readonly SolidBox[],
  x: number,
  y: number,
  z: number,
  spare: number,
): boolean {
  for (let i = 0; i < boxes.length; i += 1) {
    const box = boxes[i];
    if (box === undefined || box.off === true) continue;
    if (y > box.top + spare || y < box.base - spare) continue;
    const ex = x - box.x;
    const ez = z - box.z;
    if (
      Math.abs(ex * box.cos - ez * box.sin) < box.halfWidth + spare &&
      Math.abs(ex * box.sin + ez * box.cos) < box.halfDepth + spare
    )
      return true;
  }
  return false;
}
