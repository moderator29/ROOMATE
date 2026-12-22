/**
 * Who gets the crowd's full models this frame.
 *
 * Measured from the camera, because the camera is what sees a far copy's
 * facets: on a wide screen the camera sits well back from the player, and
 * somebody beside the lens could be outside a circle drawn round him.
 * Holders keep their slot out to the release distance so nobody flickers on
 * the edge, but a holder gives way to somebody a clear margin closer, so a
 * crowded frame never draws the person nearest the lens as the far copy.
 * Too close for a far copy at all (`farCopy.ts`), he takes one from anybody
 * further off who can still be drawn without it.
 */

export interface NearBands {
  readonly radius: number;
  readonly release: number;
  readonly swapMargin: number;
  /** Inside this, somebody without a full model cannot be drawn at all... */
  readonly close: number;
  /** ...so the lead he needs over another as close is this, and over anybody further, nothing. */
  readonly closeMargin: number;
}

export interface Seen {
  readonly id: string;
  /** Metres from the camera. */
  readonly d: number;
}

/**
 * Who may ask for a full model: everybody on the player's own storey, and
 * from another only somebody the far copy cannot stand in for, inside
 * `closeM` of the lens. Shoppers a floor down the atrium held three of the
 * mall's eight while people on his own floor went without (22 December).
 */
export function mayBeNear(sameStorey: boolean, fromLensM: number, closeM: number): boolean {
  return sameStorey || fromLensM < closeM;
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
    const margin =
      entry.d >= bands.close ? bands.swapMargin : worstD >= bands.close ? 0 : bands.closeMargin;
    if (worst < 0 || entry.d + margin >= worstD) break;
    holders[worst] = entry.id;
  }
  return holders;
}
