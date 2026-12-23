import type { ThresholdScene } from '../thresholds.js';

/**
 * One way in, seen from outside. Its picture is drawn by the function of the
 * same name in `tools/render/thresholds/entrances/`, which prints `opening`,
 * `leaves` and `opens` when it is run: copy them, never measure them by eye.
 */
export interface Entrance extends Pick<ThresholdScene, 'opening' | 'leaves' | 'opens' | 'ground'> {
  /** The whole address of the place it leads to, as in `SEED_PLACES`; null for a ride. */
  readonly place: string | null;
}
