/**
 * Keeping the frame rate up on a phone.
 *
 * Three jobs, all inside the canvas:
 *
 * 1. Cap the pixel ratio at 2 — above that a phone renders four times the
 *    pixels for no visible gain.
 * 2. Give things up in order when the frame rate sags, pixels first, and put
 *    the pixels back when the scene recovers (`qualitySteps.ts`).
 * 3. Stop rendering entirely while the tab is hidden, and start again on
 *    return.
 *
 * Behind `?debug=1` it also opens the budget harness's probe
 * (`useBudgetProbe.ts`): every game scene mounts this component, so every
 * game scene can be measured.
 */

import { useEffect, useLayoutEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { RENDER_QUALITY } from '@roomate/content';
import { freshQuality, nextQuality } from './qualitySteps.ts';
import { homeStep, ratioAt, ratioLadder } from './pixelRatio.ts';
import { reliefAllowed, useRelief } from './relief.ts';
import { exposeStatsForDebug, perfStats } from './stats.ts';
import { useBudgetProbe } from './useBudgetProbe.ts';
import { timesCovered } from './worldCovered.ts';
import { drawingHeld, worldCovered } from './worldLoad.ts';
import { useProfile } from '../state/profile.ts';

/*
 * Every number this component works to is a product decision — the frame
 * rate the game is held to, and what it is allowed to give up to get there
 * — so they live in `packages/content` and this reads them.
 */
const LADDER = ratioLadder();
const FRESH = freshQuality(homeStep());
const { sampleMs: SAMPLE_MS } = RENDER_QUALITY;

export function AdaptiveQuality(): null {
  const quality = useProfile((state) => state.settings.quality);
  const gl = useThree((state) => state.gl);
  const setDpr = useThree((state) => state.setDpr);
  const setFrameloop = useThree((state) => state.setFrameloop);
  const invalidate = useThree((state) => state.invalidate);

  const state = useRef(FRESH);
  const frames = useRef(0);
  const sampleStart = useRef(performance.now());
  const covered = useRef(timesCovered());

  useBudgetProbe();

  /*
   * The tier is changed on the way out of a scene, so the next one opens in
   * it. A layout effect, because the next canvas chooses its edge smoothing
   * once, as it is made: told a moment later it would have none at all.
   */
  useLayoutEffect(
    () => () => {
      if (state.current.struggling && reliefAllowed()) useRelief.setState({ tierDown: true });
    },
    [],
  );

  useEffect(() => {
    exposeStatsForDebug();
  }, []);

  useEffect(() => {
    const { keepSharp, rung } = useRelief.getState();
    /* Asked once a visit, not at every door: a phone held at 30 frames would blur each time,
       and one that needed fewer points in the last place would crawl into this one. */
    state.current = { ...FRESH, ...(keepSharp ? { pixelsMatter: false } : rung) };
    const ceiling = ratioAt(quality, state.current.step);
    setDpr(ceiling);
    perfStats.dpr = ceiling;
    perfStats.deviceDpr = window.devicePixelRatio || 1;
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
      state.current = { ...state.current, slowSince: null, slowSamples: 0, fastSince: null };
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
    /* It rested under another screen since the last count, or is still being got ready behind
       its card: neither is a slow frame. */
    if (covered.current !== timesCovered() || drawingHeld() || worldCovered()) {
      covered.current = timesCovered();
      frames.current = 0;
      sampleStart.current = now;
      state.current = { ...state.current, slowSince: null, slowSamples: 0, fastSince: null };
      return;
    }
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
    // move anything under their feet, and never on a machine that is only
    // taking the picture.
    if (quality !== 'auto' || !reliefAllowed()) return;
    const was = state.current;
    const next = nextQuality(was, fps, now, LADDER);
    state.current = next;
    if (next.step !== was.step) {
      /* Kept where every canvas reads it (`pixelRatio.ts`), or its next render would undo this. */
      const { step, best, fpsAtHome } = next;
      useRelief.setState({ rung: { step, best, fpsAtHome } });
      const ratio = ratioAt(quality, next.step);
      perfStats.dpr = ratio;
      setDpr(ratio);
    }
    if (!next.pixelsMatter && was.pixelsMatter) useRelief.setState({ keepSharp: true });
    if (next.strained && !was.strained) useRelief.setState({ strained: true });
  });

  return null;
}
