/**
 * Keeping the frame rate up on a phone.
 *
 * Four jobs, all inside the canvas:
 *
 * 1. Cap the pixel ratio at 2 — above that a phone renders four times the
 *    pixels for no visible gain.
 * 2. Drop the ratio a step when the frame rate sags, and put it back when the
 *    scene recovers, with a hold in between so it cannot oscillate.
 * 3. Still slow at the lowest ratio, draw less of what does not show
 *    (`EASED`), once, for the session.
 * 4. Stop rendering entirely while the tab is hidden, and start again on
 *    return.
 *
 * Behind `?debug=1` it also opens the budget harness's probe
 * (`useBudgetProbe.ts`): every game scene mounts this component, so every
 * game scene can be measured.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RENDER_QUALITY } from '@roomate/content';
import { exposeStatsForDebug, perfStats } from './stats.ts';
import { useBudgetProbe } from './useBudgetProbe.ts';
import { useProfile } from '../state/profile.ts';
import { useEased } from '../render/graphicsTier.ts';

/*
 * Every number this component works to is a product decision — the frame
 * rate the game is held to, and what it is allowed to give up to get there
 * — so they live in `packages/content` and this reads them.
 */
const HANDHELD = window.matchMedia('(pointer: coarse)').matches;
const LADDER = HANDHELD ? RENDER_QUALITY.handheldLadder : RENDER_QUALITY.ladder;
const PINNED = RENDER_QUALITY.pinned;
const {
  dropBelowFps: DROP_BELOW_FPS,
  raiseAboveFps: RAISE_ABOVE_FPS,
  sampleMs: SAMPLE_MS,
  holdMs: HOLD_MS,
  easeAfterSamples: EASE_AFTER,
} = RENDER_QUALITY;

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
  /** Slow samples in a row with nothing left to give on the ladder. */
  const slowAtFloor = useRef(0);

  useBudgetProbe();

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
    // The rigs write these as a running minimum over the frame; somebody has
    // to open the frame for them. See `scene/nearFade.ts`.
    perfStats.nearestRaccoonM = Infinity;
    perfStats.nearFadeMin = 1;
    const now = performance.now();
    const elapsed = now - sampleStart.current;
    if (elapsed < SAMPLE_MS) return;

    const fps = (frames.current * 1000) / elapsed;
    frames.current = 0;
    sampleStart.current = now;

    perfStats.fps = Math.round(fps);
    perfStats.drawCalls = gl.info.render.calls;
    perfStats.triangles = gl.info.render.triangles;
    perfStats.textures = gl.info.memory.textures;
    perfStats.geometries = gl.info.memory.geometries;

    // A player who picked a step wants that step. Only `auto` is allowed to
    // move the ratio under their feet.
    if (quality !== 'auto') return;
    if (now - changedAt.current < HOLD_MS) return;

    const atFloor = step.current >= LADDER.length - 1;
    slowAtFloor.current = atFloor && fps < DROP_BELOW_FPS ? slowAtFloor.current + 1 : 0;
    if (slowAtFloor.current >= EASE_AFTER) useEased.setState({ eased: true });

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
