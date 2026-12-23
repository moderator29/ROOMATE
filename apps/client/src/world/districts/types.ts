/**
 * What a district hands the review page and, later, the game: its scene, the
 * hour it is at its best, and the camera shots it is judged from. Each
 * district is its own lazily loaded module, so its textures and code are
 * fetched only when it is visited (CLAUDE.md §9 budgets).
 */

import type { ComponentType } from 'react';
import { DISTRICT_CHASE_CAMERA } from '@roomate/content';

export type Vec3 = readonly [number, number, number];

export interface DistrictShot {
  readonly eye: Vec3;
  readonly at: Vec3;
  readonly fov: number;
  /** The minute this view is best at (a tram in frame), when it differs from the district's. */
  readonly minute?: number;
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
  /** The light's hour where a film sets it; otherwise the season's own (`lightHour`). */
  readonly lightAt?: number;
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
 * The outdoor chase camera behind a raccoon (`DISTRICT_CHASE_CAMERA`,
 * `docs/design/VISUAL-REBOOT.md` §2.1): eye level, the horizon in frame.
 */
export function gameShot(mark: RaccoonMark): DistrictShot {
  const c = DISTRICT_CHASE_CAMERA;
  const fx = Math.sin(mark.facing);
  const fz = Math.cos(mark.facing);
  return {
    eye: [mark.x - fx * c.back, mark.y + c.height, mark.z - fz * c.back],
    at: [mark.x + fx * 6, mark.y + c.aim, mark.z + fz * 6],
    fov: c.fov,
  };
}
