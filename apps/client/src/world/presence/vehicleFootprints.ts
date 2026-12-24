/**
 * Where every vehicle in the scene stands, this frame, as boxes on the
 * ground a walker cannot step into (DECISIONS 92611891): the other half of
 * "nothing passes through anybody". Traffic reports its moving and parked
 * fleet; the player's mover steps against them (`withVehicles`).
 *
 * Plain module state, no React: written and read inside `useFrame`.
 */

import { useEffect, useId } from 'react';
import { vehicleShape } from '@roomate/content';
import type { Bounds, CorridorVehicle } from '@roomate/sim';
import { solidBox, type SolidBox } from '../../scene/camera/clearance.ts';
import type { DrawnVehicle } from '../vehicle/drawn.ts';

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

/** A vehicle as the lens has to go round it: its length, its breadth and its roof as drawn (a kind's `height` stops at its windows). */
export function vehicleBox({ x, z, facing, kindId }: DrawnVehicle): SolidBox {
  const { length, width, height } = vehicleShape(kindId).dimensions;
  return solidBox(x, z, width / 2, length / 2, facing, 0, height);
}

const still = new Map<string, readonly SolidBox[]>();
const allStill: SolidBox[] = [];

/**
 * This source's vehicles that stand just now, or crawl: at the kerb, at a
 * light, stopping for him. Only those: a lens that dodged every car going by
 * would never be still.
 */
export function reportStill(source: string, boxes: readonly SolidBox[]): void {
  still.set(source, boxes);
}

/** Every vehicle standing or crawling, from every source. Shared: read, do not keep. */
export function stillVehicles(): readonly SolidBox[] {
  allStill.length = 0;
  for (const boxes of still.values()) for (const box of boxes) allStill.push(box);
  return allStill;
}

const rolling = new Map<string, readonly CorridorVehicle[]>();
const allRolling: CorridorVehicle[] = [];

/** This source's vehicles that are going somewhere, for him not to step out in front of. */
export function reportRolling(source: string, vehicles: readonly CorridorVehicle[]): void {
  rolling.set(source, vehicles);
}

/** Every vehicle on the move but the player's own. Shared: read, do not keep. */
export function rollingVehicles(): readonly CorridorVehicle[] {
  allRolling.length = 0;
  for (const vehicles of rolling.values()) for (const one of vehicles) allRolling.push(one);
  return allRolling;
}

/** A key of this component's own to report under, forgotten when it unmounts. */
export function useVehicleSource(kind: string): string {
  const id = useId();
  const key = `${kind}:${id}`;
  useEffect(
    () => () => {
      sources.delete(key);
      still.delete(key);
      rolling.delete(key);
      stale = true;
    },
    [key],
  );
  return key;
}
