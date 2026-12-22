/**
 * What the game gives up when the frame rate sags, and in what order.
 *
 * Pixels first: a step down the ratio ladder shows least. If the bottom of
 * the ladder is no faster than the top was, pixels were never the trouble
 * (a phone in low power mode is held at 30 frames whatever is drawn, and one
 * short of processor time does not care how big the picture is), so the
 * sharp picture comes back and stays.
 *
 * Then, only when frames have been slow for a long while: `strained`, which
 * thins what can be thinned in the middle of play, and `struggling`, which
 * opens the next scene a graphics tier down. A tier is never changed under
 * the player: it rebuilds every shader, which is a worse stall than the one
 * it would cure.
 *
 * Pure, so the whole ladder is tested without a renderer.
 */

import { RENDER_QUALITY } from '@roomate/content';

export interface QualityState {
  /** Which rung of the pixel-ratio ladder. */
  readonly step: number;
  readonly changedAt: number;
  /** The frame rate that first cost the sharp picture. */
  readonly fpsAtTop: number;
  /** False once the ladder has been tried and made no difference. */
  readonly pixelsMatter: boolean;
  /** When the present slow spell began, or null. */
  readonly slowSince: number | null;
  readonly strained: boolean;
  readonly struggling: boolean;
}

export const FRESH_QUALITY: QualityState = {
  step: 0,
  changedAt: 0,
  fpsAtTop: 0,
  pixelsMatter: true,
  slowSince: null,
  strained: false,
  struggling: false,
};

/** The state after one sample. The same object back when nothing changed. */
export function nextQuality(
  state: QualityState,
  fps: number,
  now: number,
  rungs: number,
): QualityState {
  const q = RENDER_QUALITY;
  const slowSince = fps < q.reliefBelowFps ? (state.slowSince ?? now) : null;
  let next = slowSince === state.slowSince ? state : { ...state, slowSince };

  const atBottom = next.step >= rungs - 1;
  if (next.pixelsMatter && now - next.changedAt >= q.holdMs) {
    if (fps < q.dropBelowFps && !atBottom) {
      return {
        ...next,
        step: next.step + 1,
        changedAt: now,
        fpsAtTop: next.step === 0 ? fps : next.fpsAtTop,
      };
    }
    if (fps < q.dropBelowFps && next.step > 0 && fps < next.fpsAtTop * q.pixelsHelpedBy) {
      return { ...next, step: 0, changedAt: now, pixelsMatter: false };
    }
    if (fps > q.raiseAboveFps && next.step > 0) {
      return { ...next, step: next.step - 1, changedAt: now };
    }
  }

  /* Everything pixels can give has been given: count how long it has still been slow. */
  if (slowSince === null || (next.pixelsMatter && !atBottom)) return next;
  const slowFor = now - Math.max(slowSince, next.changedAt);
  if (!next.strained && slowFor >= q.strainedAfterMs) next = { ...next, strained: true };
  if (!next.struggling && slowFor >= q.strugglingAfterMs) next = { ...next, struggling: true };
  return next;
}
