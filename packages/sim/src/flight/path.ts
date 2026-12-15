/**
 * Moving along a ground path: polylines with rounded corners, and the speed
 * along them, eased on and off like a real vehicle. Pure geometry, no clock:
 * `airfield.ts` turns sim minutes into seconds and asks where along a path
 * something is.
 */

export interface Point {
  readonly x: number;
  readonly z: number;
}

/** A path with its length measured at every point. */
export interface Path {
  readonly points: readonly Point[];
  /** Distance from the start to each point. */
  readonly at: readonly number[];
  readonly length: number;
}

/** How many straight pieces each rounded corner is drawn with. */
const CORNER_STEPS = 8;

/**
 * Rounds every corner of a polyline with an arc-like curve of the given
 * radius, never more than half of either leg, so a vehicle turns instead of
 * pivoting on the spot.
 */
export function roundCorners(points: readonly Point[], radius: number): Point[] {
  if (points.length < 3) return [...points];
  const first = points[0];
  if (first === undefined) return [];
  const out: Point[] = [first];
  for (let i = 1; i < points.length - 1; i += 1) {
    const a = points[i - 1];
    const b = points[i];
    const c = points[i + 1];
    if (a === undefined || b === undefined || c === undefined) continue;
    const inLength = Math.hypot(b.x - a.x, b.z - a.z);
    const outLength = Math.hypot(c.x - b.x, c.z - b.z);
    const r = Math.min(radius, inLength / 2, outLength / 2);
    if (r < 0.01 || inLength < 0.01 || outLength < 0.01) {
      out.push(b);
      continue;
    }
    const p0 = { x: b.x + ((a.x - b.x) / inLength) * r, z: b.z + ((a.z - b.z) / inLength) * r };
    const p2 = { x: b.x + ((c.x - b.x) / outLength) * r, z: b.z + ((c.z - b.z) / outLength) * r };
    for (let s = 0; s <= CORNER_STEPS; s += 1) {
      const t = s / CORNER_STEPS;
      const u = 1 - t;
      out.push({
        x: u * u * p0.x + 2 * u * t * b.x + t * t * p2.x,
        z: u * u * p0.z + 2 * u * t * b.z + t * t * p2.z,
      });
    }
  }
  const last = points[points.length - 1];
  if (last !== undefined) out.push(last);
  return out;
}

/** Measures a polyline, dropping points that repeat. */
export function makePath(points: readonly Point[]): Path {
  const kept: Point[] = [];
  const at: number[] = [];
  let length = 0;
  for (const point of points) {
    const previous = kept[kept.length - 1];
    if (previous !== undefined) {
      const step = Math.hypot(point.x - previous.x, point.z - previous.z);
      if (step < 1e-6) continue;
      length += step;
    }
    kept.push(point);
    at.push(length);
  }
  return { points: kept, at, length };
}

/** Where along a path a distance lands, and which way the path runs there (radians, 0 is +z). */
export function pointAlong(
  path: Path,
  distance: number,
): { readonly x: number; readonly z: number; readonly heading: number } {
  const { points, at } = path;
  const d = Math.min(Math.max(distance, 0), path.length);
  let i = 1;
  while (i < points.length - 1 && (at[i] ?? 0) < d) i += 1;
  const a = points[i - 1] ?? points[0] ?? { x: 0, z: 0 };
  const b = points[i] ?? a;
  const from = at[i - 1] ?? 0;
  const span = (at[i] ?? from) - from;
  const t = span > 0 ? (d - from) / span : 0;
  return {
    x: a.x + (b.x - a.x) * t,
    z: a.z + (b.z - a.z) * t,
    heading: Math.atan2(b.x - a.x, b.z - a.z),
  };
}

/**
 * A run along a path in pieces of steady acceleration: each piece covers a
 * distance going from one speed to another.
 */
export interface SpeedPiece {
  readonly metres: number;
  readonly from: number;
  readonly to: number;
}

/** Seconds a piece takes. A piece with no speed at either end takes none. */
export function pieceSeconds(piece: SpeedPiece): number {
  const mean = (piece.from + piece.to) / 2;
  return mean > 0 ? piece.metres / mean : 0;
}

export function profileSeconds(pieces: readonly SpeedPiece[]): number {
  return pieces.reduce((sum, piece) => sum + pieceSeconds(piece), 0);
}

/** Distance covered and the speed reached, a number of seconds into a profile. */
export function along(
  pieces: readonly SpeedPiece[],
  seconds: number,
): { readonly metres: number; readonly speed: number } {
  let metres = 0;
  let left = Math.max(0, seconds);
  for (const piece of pieces) {
    const time = pieceSeconds(piece);
    if (left < time) {
      const accel = (piece.to - piece.from) / time;
      return {
        metres: metres + piece.from * left + 0.5 * accel * left * left,
        speed: piece.from + accel * left,
      };
    }
    metres += piece.metres;
    left -= time;
  }
  const last = pieces[pieces.length - 1];
  return { metres, speed: last?.to ?? 0 };
}

/** Pull away, run at speed, and stop: the shape of every taxi. */
export function taxiProfile(metres: number, speed: number, ease: number): SpeedPiece[] {
  const e = Math.min(ease, metres / 2);
  return [
    { metres: e, from: 0.6, to: speed },
    { metres: Math.max(0, metres - 2 * e), from: speed, to: speed },
    { metres: e, from: speed, to: 0.6 },
  ].filter((piece) => piece.metres > 0);
}
