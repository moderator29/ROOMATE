/**
 * What the game gives up when the frame rate sags, and in what order.
 *
 * Pixels first: a step down the ratio ladder shows least. A rung that could
 * not be enough even if pixels were the whole of the trouble is stepped
 * past, so a phone at half speed waits two seconds and not ten. If the bottom of
 * the ladder is no faster than where it began, pixels were never the trouble
 * (a phone in low power mode is held at 30 frames whatever is drawn, and one
 * short of processor time does not care how big the picture is), so the
 * sharp picture comes back and stays.
 *
 * Upwards it is slow and wary, so that the picture never see-saws: a long
 * steady spell for each step, and a step up that turns out one too many is
 * not tried again this visit.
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
  /** The rung this device starts on, and comes back to. */
  readonly home: number;
  /** The highest rung it may still climb to: a climb that failed is not tried again. */
  readonly best: number;
  readonly changedAt: number;
  /** When it last climbed, or null once that climb has proved itself. */
  readonly climbedAt: number | null;
  /** The frame rate that first cost the sharp picture. */
  readonly fpsAtHome: number;
  /** False once the ladder has been tried and made no difference. */
  readonly pixelsMatter: boolean;
  /** Samples in a row too slow to keep the picture as sharp as it is. */
  readonly slowSamples: number;
  /** Since when every sample has been fast enough to climb, or null. */
  readonly fastSince: number | null;
  /** When the present slow spell began, or null. */
  readonly slowSince: number | null;
  readonly strained: boolean;
  readonly struggling: boolean;
}

export function freshQuality(home: number): QualityState {
  return {
    step: home,
    home,
    best: 0,
    changedAt: 0,
    climbedAt: null,
    fpsAtHome: 0,
    pixelsMatter: true,
    slowSamples: 0,
    fastSince: null,
    slowSince: null,
    strained: false,
    struggling: false,
  };
}

/** The next rung down that could bring `fps` back, were the pixels all of it; the last if none could. */
function rungFor(step: number, fps: number, ladder: readonly number[]): number {
  const from = ladder[step] ?? 1;
  let rung = step + 1;
  while (
    rung < ladder.length - 1 &&
    fps * (from / (ladder[rung] ?? 1)) ** 2 < RENDER_QUALITY.dropBelowFps
  )
    rung += 1;
  return rung;
}

/** A step to `step`: the counts that led to it begin again. */
function movedTo(state: QualityState, step: number, now: number): QualityState {
  return { ...state, step, changedAt: now, slowSamples: 0, fastSince: null };
}

/** The ladder's own move after one sample, or null to stay. */
function moved(
  state: QualityState,
  fps: number,
  now: number,
  ladder: readonly number[],
): QualityState | null {
  const q = RENDER_QUALITY;
  const { step, home, best, climbedAt, fastSince } = state;
  if (!state.pixelsMatter || now - state.changedAt < q.holdMs) return null;
  if (state.slowSamples >= q.dropAfterSamples) {
    if (step >= ladder.length - 1) {
      /* At the bottom and no faster than where it began: it was never the pixels. */
      return step > home && fps < state.fpsAtHome * q.pixelsHelpedBy
        ? { ...movedTo(state, home, now), pixelsMatter: false }
        : null;
    }
    /* From above home it is only a climb undone. */
    const to = step < home ? step + 1 : rungFor(step, fps, ladder);
    return {
      ...movedTo(state, to, now),
      best: climbedAt === null ? best : Math.max(best, step + 1),
      climbedAt: null,
      fpsAtHome: step === home ? fps : state.fpsAtHome,
    };
  }
  if (step <= best || fastSince === null) return null;
  const wait = step > home ? q.raiseAfterMs : q.sharpenAfterMs;
  return now - fastSince >= wait ? { ...movedTo(state, step - 1, now), climbedAt: now } : null;
}

/** The state after one sample, taken every `sampleMs`. */
export function nextQuality(
  state: QualityState,
  fps: number,
  now: number,
  ladder: readonly number[],
): QualityState {
  const q = RENDER_QUALITY;
  const fast = state.step > state.home ? q.raiseAboveFps : q.sharpenAboveFps;
  const seen: QualityState = {
    ...state,
    slowSamples: fps < q.dropBelowFps ? state.slowSamples + 1 : 0,
    fastSince: fps > fast ? (state.fastSince ?? now) : null,
    slowSince: fps < q.reliefBelowFps ? (state.slowSince ?? now) : null,
    climbedAt:
      state.climbedAt !== null && now - state.climbedAt > q.provenAfterMs ? null : state.climbedAt,
  };
  const stepped = moved(seen, fps, now, ladder);
  if (stepped !== null) return stepped;

  /* Everything pixels can give has been given: count how long it has still been slow. */
  if (seen.slowSince === null || (seen.pixelsMatter && seen.step < ladder.length - 1)) return seen;
  const slowFor = now - Math.max(seen.slowSince, seen.changedAt);
  return {
    ...seen,
    strained: seen.strained || slowFor >= q.strainedAfterMs,
    struggling: seen.struggling || slowFor >= q.strugglingAfterMs,
  };
}
