/**
 * What the site's photographer asks a page to stage (`tools/stills/`):
 * development builds only, behind `&film=still`. A spec is the camera, and
 * any raccoons placed in the shot, on the game's own rig with its own
 * clips and faces.
 */

import type { AnimHint, CharacterClip, CharacterId, Expression } from '@roomate/content';

export type Vec3 = readonly [number, number, number];

export interface StillLens {
  readonly pos: Vec3;
  readonly look: Vec3;
  readonly fov: number;
}

export interface StillActor {
  readonly id: CharacterId;
  readonly x: number;
  readonly z: number;
  /** Height of the floor he stands on, metres. */
  readonly y?: number;
  /** Degrees, 0 is +Z. */
  readonly facing: number;
  readonly speed?: number;
  readonly clip?: CharacterClip | null;
  readonly action?: AnimHint | null;
  readonly face?: Expression | null;
  readonly look?: Vec3;
  readonly talk?: number;
  /** Sat down: the height of the seat under him, metres. */
  readonly seat?: number;
}

export interface StillSpec {
  readonly cam?: StillLens;
  readonly cast?: readonly StillActor[];
  /** Under a sky rather than a room's lamps: softer reflections on the fur. */
  readonly outdoor?: boolean;
}

/** What is standing in the scene, for aiming a shot. */
export interface StillFinding {
  readonly name: string;
  readonly head: Vec3;
}

declare global {
  interface Window {
    roomateStill?: {
      set: (spec: StillSpec) => void;
      /** Every raccoon drawn, by its head, and the camera the page itself chose. */
      find: () => { heads: StillFinding[]; eye: Vec3; toward: Vec3; ready: boolean };
      /** What a ray straight down from a point lands on: the floor's height. */
      floor: (x: number, y: number, z: number) => number | null;
    };
  }
}

/** The photographer's stage was asked for: `&film=still`. */
export function stillAsked(): boolean {
  if (typeof window === 'undefined' || !import.meta.env.DEV) return false;
  return new URLSearchParams(window.location.search).get('film') === 'still';
}
