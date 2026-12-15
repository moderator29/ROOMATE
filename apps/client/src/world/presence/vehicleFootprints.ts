/**
 * Where every vehicle in the scene stands, this frame, as boxes on the
 * ground a walker cannot step into (DECISIONS 92611891): the other half of
 * "nothing passes through anybody". Traffic reports its moving and parked
 * fleet; the player's mover steps against them (`withVehicles`).
 *
 * Plain module state, no React: written and read inside `useFrame`.
 */

import { useEffect, useId } from 'react';
import type { Bounds } from '@roomate/sim';

const sources = new Map<string, readonly Bounds[]>();
const gathered: Bounds[] = [];
let stale = true;

/** This source's vehicles, now. Replaces what it said before. */
export function reportVehicles(source: string, footprints: readonly Bounds[]): void {
  sources.set(source, footprints);
  stale = true;
}

/** Every vehicle reported, from every source. Shared: read, do not keep. */
export function vehicleFootprints(): readonly Bounds[] {
  if (stale) {
    gathered.length = 0;
    for (const footprints of sources.values()) {
      for (const footprint of footprints) gathered.push(footprint);
    }
    stale = false;
  }
  return gathered;
}

/** A key of this component's own to report under, forgotten when it unmounts. */
export function useVehicleSource(kind: string): string {
  const id = useId();
  const key = `${kind}:${id}`;
  useEffect(
    () => () => {
      sources.delete(key);
      stale = true;
    },
    [key],
  );
  return key;
}
