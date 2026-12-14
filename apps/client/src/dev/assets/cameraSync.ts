/**
 * One shared orbit for the compare view.
 *
 * Each viewer frames its own model, so what is shared is not a position but
 * a pose: the angle round the model, the angle above it, and the distance as
 * a multiple of that model's own radius. Turn one, and the others turn to
 * the same side at the same relative zoom.
 */

import { create } from 'zustand';

export interface OrbitPose {
  /** Radians round the vertical axis; 0 looks at the model's front. */
  readonly azimuth: number;
  /** Radians from straight above. */
  readonly polar: number;
  /** Camera distance divided by the framed radius. */
  readonly zoom: number;
}

interface SyncState {
  readonly pose: OrbitPose | null;
  /** The viewer that moved last, so it does not apply its own echo. */
  readonly source: string | null;
  readonly publish: (source: string, pose: OrbitPose) => void;
}

export const useCameraSync = create<SyncState>((set) => ({
  pose: null,
  source: null,
  publish: (source, pose) => {
    set({ source, pose });
  },
}));
