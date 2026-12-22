/**
 * How high a raccoon is drawn standing.
 *
 * The rules of the game are flat: nobody's height is in the sim or sent to
 * anybody. A place whose ground is not flat (a street with pavements) says
 * how high it is at a point, and every raccoon drawn there stands on it.
 * `stepStand` is his body going up and down a kerb; his feet do their own
 * part in `walkRig.ts`.
 */

import { createContext, useContext } from 'react';
import { GAIT_FEEL } from '@roomate/content';
import type { GroundHeight } from '@roomate/world';

export const FLAT: GroundHeight = () => 0;

const Ground = createContext<GroundHeight>(FLAT);

/** Wraps a place whose ground is not flat. */
export const GroundProvider = Ground.Provider;
export const useGround = (): GroundHeight => useContext(Ground);

export interface Stand {
  /** Where his body stands, metres, hop and all. */
  y: number;
  level: number;
  rising: number;
  /** The level he was last making for. */
  wanted: number;
  /** Seconds into a hop, or past the end of one. */
  hop: number;
  x: number;
  z: number;
}

export function createStand(): Stand {
  return { y: 0, level: 0, rising: 0, wanted: 0, hop: Infinity, x: Number.NaN, z: 0 };
}

interface Walking {
  readonly x: number;
  readonly z: number;
  readonly facing: number;
  readonly speed: number;
}

/** One frame of his body over the ground; answers `stand.y`. */
export function stepStand(stand: Stand, he: Walking, ground: GroundHeight, delta: number): number {
  const feel = GAIT_FEEL.kerb;
  const placed = Number.isNaN(stand.x) || Math.hypot(he.x - stand.x, he.z - stand.z) > feel.placedM;
  stand.x = he.x;
  stand.z = he.z;
  if (placed) {
    stand.level = stand.wanted = stand.y = ground(he.x, he.z);
    stand.rising = 0;
    stand.hop = Infinity;
    return stand.y;
  }
  const reach = he.speed * feel.leadSeconds;
  const wanted = ground(he.x + Math.sin(he.facing) * reach, he.z + Math.cos(he.facing) * reach);
  if (Math.abs(wanted - stand.wanted) > feel.stepM && he.speed >= feel.hopFrom) stand.hop = 0;
  stand.wanted = wanted;
  /* Critically damped, solved exactly: the same on a slow phone, and never past the kerb. */
  const off = stand.level - wanted;
  const push = (stand.rising + feel.rate * off) * delta;
  const fade = Math.exp(-feel.rate * delta);
  stand.level = wanted + (off + push) * fade;
  stand.rising = (stand.rising - feel.rate * push) * fade;
  stand.hop += delta;
  const hop =
    stand.hop < feel.hopSeconds ? Math.sin((stand.hop / feel.hopSeconds) * Math.PI) * feel.hopM : 0;
  stand.y = stand.level + hop;
  return stand.y;
}
