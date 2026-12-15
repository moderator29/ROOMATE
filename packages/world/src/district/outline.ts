/**
 * The plan of a tower stage: four corners, or eight where the corners are
 * cut. A chamfer is what turns a box into a tower from the pavement: the
 * cut corner catches a different sky from the faces either side of it.
 */

/** A stage's footprint, and how much is cut off each corner, metres. */
export interface TierPlan {
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  /** 0 for square corners. */
  readonly chamfer?: number;
}

/**
 * The corners of a footprint, `[x, z]`, in the order that keeps each wall's
 * outward normal at `(-dz, dx)` of its edge: the +z face first, then round.
 */
export function outlineOf(foot: TierPlan): readonly (readonly [number, number])[] {
  const { minX, maxX, minZ, maxZ } = foot;
  const most = Math.min(maxX - minX, maxZ - minZ) * 0.45;
  const c = Math.min(Math.max(0, foot.chamfer ?? 0), most);
  if (c <= 0) {
    return [
      [minX, maxZ],
      [maxX, maxZ],
      [maxX, minZ],
      [minX, minZ],
    ];
  }
  return [
    [minX + c, maxZ],
    [maxX - c, maxZ],
    [maxX, maxZ - c],
    [maxX, minZ + c],
    [maxX - c, minZ],
    [minX + c, minZ],
    [minX, minZ + c],
    [minX, maxZ - c],
  ];
}

/** The same footprint grown (or, negative, shrunk) by `by` metres on every side. */
export function grown<F extends TierPlan>(foot: F, by: number): F {
  return {
    ...foot,
    minX: foot.minX - by,
    maxX: foot.maxX + by,
    minZ: foot.minZ - by,
    maxZ: foot.maxZ + by,
    chamfer:
      foot.chamfer === undefined || foot.chamfer <= 0 ? foot.chamfer : foot.chamfer + by * 0.41,
  };
}
