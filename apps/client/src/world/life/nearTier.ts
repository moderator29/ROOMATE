/**
 * Who gets the crowd's full models this frame.
 *
 * Measured from the camera, because the camera is what sees a far copy's
 * facets: on a wide screen the camera sits well back from the player, and
 * somebody beside the lens could be outside a circle drawn round him.
 * Holders keep their slot out to the release distance so nobody flickers on
 * the edge, but a holder gives way to somebody a clear margin closer, so a
 * crowded frame never draws the person nearest the lens as the far copy.
 */

export interface NearBands {
  readonly radius: number;
  readonly release: number;
  readonly swapMargin: number;
}

export interface Seen {
  readonly id: string;
  /** Metres from the camera, less whatever this person's importance is worth (`RESIDENT_NEARER`). */
  readonly d: number;
}

/** The new holder of each slot, or null; `held` is last frame's. */
export function chooseNear(
  held: readonly (string | null)[],
  seen: readonly Seen[],
  bands: NearBands,
): (string | null)[] {
  const byId = new Map(seen.map((entry) => [entry.id, entry]));
  const taken = new Set<string>();
  const holders = held.map((id) => {
    const entry = id === null ? undefined : byId.get(id);
    if (entry === undefined || entry.d > bands.release) return null;
    taken.add(entry.id);
    return entry.id;
  });
  const waiting = seen
    .filter((entry) => entry.d <= bands.radius && !taken.has(entry.id))
    .sort((a, b) => a.d - b.d);
  for (const entry of waiting) {
    const free = holders.indexOf(null);
    if (free >= 0) {
      holders[free] = entry.id;
      continue;
    }
    /* Full: the farthest holder gives way if this person is clearly closer. */
    let worst = -1;
    let worstD = -Infinity;
    holders.forEach((id, i) => {
      const d = id === null ? -Infinity : (byId.get(id)?.d ?? -Infinity);
      if (d > worstD) {
        worstD = d;
        worst = i;
      }
    });
    if (worst < 0 || entry.d + bands.swapMargin >= worstD) break;
    holders[worst] = entry.id;
  }
  return holders;
}
