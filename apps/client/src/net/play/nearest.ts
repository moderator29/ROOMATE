/**
 * Who is standing in front of you: the nearest other raccoon within reach.
 * Pure, so the reach is tested without a scene.
 */

export interface Spot {
  readonly id: string;
  readonly x: number;
  readonly z: number;
}

export function nearestWithin(
  self: { readonly x: number; readonly z: number },
  others: readonly Spot[],
  reach: number,
): string | null {
  let best: string | null = null;
  let bestDistance = reach;
  for (const other of others) {
    const distance = Math.hypot(other.x - self.x, other.z - self.z);
    if (distance <= bestDistance) {
      best = other.id;
      bestDistance = distance;
    }
  }
  return best;
}
