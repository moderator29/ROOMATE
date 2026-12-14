/**
 * Where a brand stands: the small slot interface Lane 11 builds against.
 *
 * R-31 gives the shopfront slot to Lane 10's building kit and the mall's
 * units to Lane 20. Neither had landed in this branch when the plaza, the
 * food court and the showrooms were built, so this is the seam, shaped like
 * theirs (a brand id, a size, a shopfront anchor and a sign zone) and named
 * for what it holds. When their slots arrive, a unit here is one of theirs
 * read through `unitFromSlot`, and nothing that draws a brand changes.
 */

/** Which way a front faces, in degrees about Y; 0 is +Z, as everywhere else. */
export type FrontFacing = 0 | 90 | 180 | 270;

/** A brand's unit in a place, in that place's own metres. */
export interface UnitSlot {
  /** Stable, unique in its place. */
  readonly id: string;
  readonly brandId: string;
  /** Centre of the unit's footprint on the floor. */
  readonly x: number;
  readonly z: number;
  /** Along the front, before the facing turns it. */
  readonly width: number;
  /** Front to back. */
  readonly depth: number;
  /** Floor to the top of the front. */
  readonly height: number;
  readonly facing: FrontFacing;
  /** The fascia band over the front: its underside, and how tall it is. */
  readonly sign: { readonly bottom: number; readonly height: number };
}

/** A point on the front edge of a slot, `along` metres from its middle, `out` metres in front. */
export function frontPoint(
  slot: UnitSlot,
  along: number,
  out: number,
): { readonly x: number; readonly z: number } {
  const angle = (slot.facing * Math.PI) / 180;
  const forward = { x: Math.sin(angle), z: Math.cos(angle) };
  const right = { x: Math.cos(angle), z: -Math.sin(angle) };
  const reach = slot.depth / 2 + out;
  return {
    x: Math.round((slot.x + forward.x * reach + right.x * along) * 1000) / 1000,
    z: Math.round((slot.z + forward.z * reach + right.z * along) * 1000) / 1000,
  };
}

/** The slot's footprint as `[minX, maxX, minZ, maxZ]`, turned by its facing. */
export function slotBounds(slot: UnitSlot): readonly [number, number, number, number] {
  const across = slot.facing === 90 || slot.facing === 270;
  const w = across ? slot.depth : slot.width;
  const d = across ? slot.width : slot.depth;
  return [slot.x - w / 2, slot.x + w / 2, slot.z - d / 2, slot.z + d / 2];
}
