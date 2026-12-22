/**
 * A handle on the drive for the stills tools and the specs.
 *
 * Nothing we test on has a GPU, so a frame takes a second and fifty metres
 * of road takes minutes. `pace` runs the same steps more times a frame: the
 * same rule, the same street and the same stick, only sooner. Hung on the
 * window under `?debug=1` on the dev server and nowhere else.
 */

import { DRIVE_VIEW, DRIVER_LIFE } from '@roomate/content';
import { useDriving } from '../../state/driving.ts';
import { driveNow } from './driveNav.ts';
import { useWorldLoad } from '../../perf/worldLoad.ts';
import { debugEnabled } from '../../perf/stats.ts';

export interface DriveBench {
  /** Seconds of driving per second of frame. 1 is the game. */
  pace: number;
  /** The mode, so a still can be taken from any kind of vehicle. */
  readonly driving: typeof useDriving;
  /** What the map is told, to hold against the panel. */
  readonly now: typeof driveNow;
  /** The numbers of the view and of the driver, to try others in one page load. */
  readonly tune: { readonly chase: object; readonly life: object };
  /** Everything the car has met since the page opened, for a run to say what it touched. */
  readonly bumps: {
    readonly what: string;
    readonly x: number;
    readonly z: number;
    readonly kph: number;
  }[];
  /** Whether the world is drawn yet: `stage` is `ready` when it is. */
  readonly load: typeof useWorldLoad;
}

declare global {
  interface Window {
    __drive?: DriveBench;
  }
}

const bench: DriveBench = {
  pace: 1,
  driving: useDriving,
  now: driveNow,
  load: useWorldLoad,
  tune: { chase: DRIVE_VIEW.chase, life: DRIVER_LIFE },
  bumps: [],
};

if (import.meta.env.DEV && typeof window !== 'undefined' && debugEnabled()) {
  window.__drive = bench;
}

/** Keeps a bump for the bench. Nothing outside the dev server. */
export function noteBump(what: string, x: number, z: number, speedMps: number): void {
  if (import.meta.env.DEV) bench.bumps.push({ what, x, z, kph: speedMps * 3.6 });
}

/** Seconds of driving for each second of frame: 1 outside the dev server. */
export function drivePace(): number {
  return import.meta.env.DEV ? bench.pace : 1;
}
