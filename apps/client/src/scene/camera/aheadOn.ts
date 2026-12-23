/** Steering along a path as a person does, for the walk tests and the film tool (`tools/dev/shoot-follow.ts`). */

export interface Spot {
  readonly x: number;
  readonly z: number;
}

/** Where on a path somebody is nearest to: which stretch of it, how far along that, and the spot. */
function nearestOn(path: readonly Spot[], at: Spot): { leg: number; x: number; z: number } {
  let best = { leg: 0, x: path[0]?.x ?? at.x, z: path[0]?.z ?? at.z };
  let least = Number.POSITIVE_INFINITY;
  for (let i = 0; i + 1 < path.length; i += 1) {
    const a = path[i];
    const b = path[i + 1];
    if (a === undefined || b === undefined) continue;
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const long = dx * dx + dz * dz || 1;
    const t = Math.min(1, Math.max(0, ((at.x - a.x) * dx + (at.z - a.z) * dz) / long));
    const [x, z] = [a.x + dx * t, a.z + dz * t];
    const off = Math.hypot(at.x - x, at.z - z);
    if (off <= least) {
      least = off;
      best = { leg: i, x, z };
    }
  }
  return best;
}

/** The spot `metres` further along a path than where somebody is on it. */
export function aheadOn(path: readonly Spot[], at: Spot, metres: number): Spot {
  const from = nearestOn(path, at);
  let [x, z] = [from.x, from.z];
  let left = metres;
  for (let i = from.leg + 1; i < path.length; i += 1) {
    const next = path[i];
    if (next === undefined) break;
    const leg = Math.hypot(next.x - x, next.z - z);
    if (leg >= left)
      return { x: x + ((next.x - x) * left) / leg, z: z + ((next.z - z) * left) / leg };
    left -= leg;
    [x, z] = [next.x, next.z];
  }
  return { x, z };
}

/** How far it is to the end of a path. */
export function leftOn(path: readonly Spot[], at: Spot): number {
  const from = nearestOn(path, at);
  let [x, z] = [from.x, from.z];
  let sum = 0;
  for (const next of path.slice(from.leg + 1)) {
    sum += Math.hypot(next.x - x, next.z - z);
    [x, z] = [next.x, next.z];
  }
  return sum;
}
