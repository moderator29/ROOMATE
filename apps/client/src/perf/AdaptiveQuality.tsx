/**
 * Keeping the frame rate up on a phone.
 *
 * Three jobs, all inside the canvas:
 *
 * 1. Cap the pixel ratio at 2 — above that a phone renders four times the
 *    pixels for no visible gain.
 * 2. Drop the ratio a step when the frame rate sags, and put it back when the
 *    scene recovers, with a hold in between so it cannot oscillate.
 * 3. Stop rendering entirely while the tab is hidden, and start again on
 *    return.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { exposeStatsForDebug, perfStats } from './stats.ts';
import { useProfile, type GraphicsQuality } from '../state/profile.ts';

/** The steps the renderer is allowed to use, best first. */
const LADDER = [2, 1.5, 1] as const;

/**
 * What the Settings screen's graphics choice pins the pixel ratio to. `auto`
 * is the ladder below; the other three take the decision off the game and
 * give it to the player, which is what a settings screen is for.
 */
const PINNED: Readonly<Record<Exclude<GraphicsQuality, 'auto'>, number>> = {
  low: 1,
  medium: 1.5,
  high: 2,
};

/** Below this for a whole sample the renderer steps down; above it, up. */
const DROP_BELOW_FPS = 45;
const RAISE_ABOVE_FPS = 58;

/** How long a sample is, and how long to wait before changing step again. */
const SAMPLE_MS = 1000;
const HOLD_MS = 4000;

export function AdaptiveQuality(): null {
  const quality = useProfile((state) => state.settings.quality);
  const gl = useThree((state) => state.gl);
  const setDpr = useThree((state) => state.setDpr);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);

  const step = useRef(0);
  const frames = useRef(0);
  const sampleStart = useRef(performance.now());
  const changedAt = useRef(0);

  useEffect(() => {
    exposeStatsForDebug();
  }, []);

  useEffect(() => {
    const asked = quality === 'auto' ? LADDER[0] : PINNED[quality];
    const device = window.devicePixelRatio || 1;
    const ceiling = Math.min(device, asked);
    step.current = 0;
    setDpr(ceiling);
    perfStats.dpr = ceiling;
    perfStats.deviceDpr = device;
  }, [setDpr, quality]);

  useEffect(() => {
    const onVisibility = (): void => {
      const hidden = document.visibilityState === 'hidden';
      perfStats.paused = hidden;
      // Rendering a tab nobody is looking at burns a phone battery for
      // nothing. `setFrameloop` is the supported way in and out: writing the
      // flag through `set` stops the loop and never restarts it.
      setFrameloop(hidden ? 'never' : 'always');
      if (hidden) return;
      /*
       * The frame-rate sample has to start again from here. It counts
       * frames against wall-clock time, and the clock kept running while
       * the loop did not: without this, coming back from a minute in
       * another tab reads as a fraction of a frame per second and the
       * renderer drops a quality step for a stall that never happened.
       */
      frames.current = 0;
      sampleStart.current = performance.now();
      invalidate();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      setFrameloop('always');
    };
  }, [setFrameloop, invalidate]);

  useFrame(() => {
    frames.current += 1;
    perfStats.frames += 1;
    const now = performance.now();
    const elapsed = now - sampleStart.current;
    if (elapsed < SAMPLE_MS) return;

    const fps = (frames.current * 1000) / elapsed;
    frames.current = 0;
    sampleStart.current = now;

    perfStats.fps = Math.round(fps);
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;

    // A player who picked a step wants that step. Only `auto` is allowed to
    // move the ratio under their feet.
    if (quality !== 'auto') return;
    if (now - changedAt.current < HOLD_MS) return;

    const device = window.devicePixelRatio || 1;
    if (fps < DROP_BELOW_FPS && step.current < LADDER.length - 1) {
      step.current += 1;
    } else if (fps > RAISE_ABOVE_FPS && step.current > 0) {
      step.current -= 1;
    } else {
      return;
    }

    const next = Math.min(device, LADDER[step.current] ?? 1);
    changedAt.current = now;
    perfStats.dpr = next;
    setDpr(next);
  });

  return null;
}
