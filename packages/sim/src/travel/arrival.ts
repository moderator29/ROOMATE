/**
 * Where a journey puts the player down.
 *
 * The destination decides the spot — the same rule the doors already keep —
 * but not every place the map can name is a place the renderer can draw. The
 * market hall is a real building with a real doorstep and no interior yet, so
 * travelling to it has to leave the player on the street outside its door
 * rather than inside geometry that does not exist, and it has to do that from
 * the data rather than from a special case per building.
 *
 * So: walk out from the destination until a place the game can draw is
 * found, summing the offsets on the way, and land at the destination's own
 * arrival point expressed in that drawable place's metres.
 *
 * Pure and graph-free on purpose. `packages/world` holds the place graph and
 * reads this package's RNG, so this package cannot read that one back. The
 * two lookups it needs arrive as functions instead, which also makes it
 * trivial to test without building a world.
 */

/** Where a raccoon stands, in the metres of whatever place holds it. */
export interface TravelLanding {
  readonly x: number;
  readonly z: number;
  /** Radians about Y, as `MoverState.facing` carries it. */
  readonly facing: number;
}

export interface PlaceFacts {
  /** A place's centre inside its own parent, in metres. */
  readonly offsetOf: (id: string) => { readonly x: number; readonly z: number } | null;
  /** A place's own arrival point, in its own metres. */
  readonly arrivalOf: (id: string) => TravelLanding | null;
  /** True when the game can mount an interior or a street for this place. */
  readonly isDrawable: (id: string) => boolean;
}

export interface TravelTarget {
  /** The place the scene mounts: the destination, or the nearest one out. */
  readonly place: string;
  readonly landing: TravelLanding;
  /** True when the player really is inside the place they chose. */
  readonly inside: boolean;
}

/**
 * The place to mount and the spot to stand on.
 *
 * `ancestry` is the destination's address from the outermost place inwards,
 * ending with the destination itself — `ancestryOf` in `packages/world`
 * returns exactly that. Null when nothing in the chain can be drawn, which
 * is a world data mistake rather than a player-facing state: the map never
 * offers such a place, because travel is only ever offered where this
 * returns a target.
 */
export function travelTarget(
  ancestry: readonly string[],
  facts: PlaceFacts,
): TravelTarget | null {
  const to = ancestry[ancestry.length - 1];
  if (to === undefined) return null;
  const arrival = facts.arrivalOf(to) ?? { x: 0, z: 0, facing: 0 };

  for (let depth = ancestry.length - 1; depth >= 0; depth -= 1) {
    const candidate = ancestry[depth];
    if (candidate === undefined || !facts.isDrawable(candidate)) continue;
    // Everything between the drawable place and the destination shifts the
    // landing: the destination's own arrival is in its own metres.
    let x = arrival.x;
    let z = arrival.z;
    for (let step = depth + 1; step < ancestry.length; step += 1) {
      const id = ancestry[step];
      if (id === undefined) continue;
      const offset = facts.offsetOf(id);
      if (offset === null) continue;
      x += offset.x;
      z += offset.z;
    }
    return {
      place: candidate,
      landing: { x, z, facing: arrival.facing },
      inside: candidate === to,
    };
  }
  return null;
}
