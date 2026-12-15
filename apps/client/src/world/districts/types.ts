/**
 * What a district hands the review page and, later, the game: its scene, the
 * hour it is at its best, and the camera shots it is judged from. Each
 * district is its own lazily loaded module, so its textures and code are
 * fetched only when it is visited (CLAUDE.md §9 budgets).
 */

import type { ComponentType } from 'react';
import { CAMERA_STREET } from '@roomate/content';

export type Vec3 = readonly [number, number, number];

export interface DistrictShot {
  readonly eye: Vec3;
  readonly at: Vec3;
  readonly fov: number;
}

/** Where the raccoon stands for the game-camera shot. */
export interface RaccoonMark {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Radians, the way he faces (0 = +z). */
  readonly facing: number;
}

export interface DistrictSceneProps {
  readonly minuteOfDay: number;
  readonly frozen: boolean;
  /** Where the viewer stands: the crowd's near tier is measured from here. */
  readonly viewer: { readonly x: number; readonly z: number };
  /** The raccoon, when the game camera is the shot. */
  readonly raccoon: RaccoonMark | null;
}

export interface DistrictModule {
  readonly id: string;
  readonly title: string;
  /** Minutes since midnight the district is shown at by default. */
  readonly bestMinute: number;
  /** Street-level views by name; `game` and `above` are required. */
  readonly shots: Readonly<Record<string, DistrictShot>>;
  readonly raccoon: RaccoonMark;
  readonly Scene: ComponentType<DistrictSceneProps>;
}

/**
 * The game's own street camera behind a raccoon (`CAMERA_STREET`): the same
 * distance, pitch, field of view and aim lift the player sees in play.
 */
export function gameShot(mark: RaccoonMark): DistrictShot {
  const pitch = (CAMERA_STREET.pitch * Math.PI) / 180;
  const aimY = mark.y + 0.5 + CAMERA_STREET.aimLift;
  const fx = Math.sin(mark.facing);
  const fz = Math.cos(mark.facing);
  const back = CAMERA_STREET.distance * Math.cos(pitch);
  return {
    eye: [mark.x - fx * back, aimY + CAMERA_STREET.distance * Math.sin(pitch), mark.z - fz * back],
    at: [mark.x, aimY, mark.z],
    fov: CAMERA_STREET.fov,
  };
}
