/**
 * The budget harness's way into a running scene, behind `?debug=1` only.
 *
 * `tools/perf/budgets.ts` opens each named scene headless and calls
 * `window.__roomateBudget.sample()`. That watches a run of frames and
 * answers with what one frame asks of a device: draw calls and triangles
 * over every pass, the GPU memory the scene holds (estimated in
 * `sceneCost.ts`), and the main-thread script time a frame takes on the
 * measuring machine.
 *
 * No frame rate is measured. The harness runs on a machine without a GPU,
 * and a frame rate from a software renderer would be a lie; the main-thread
 * time is real but belongs to that machine, so it is reported beside the
 * budgets rather than held to one.
 *
 * Without the flag nothing is attached and no frame pays anything.
 */

import { useEffect } from 'react';
import { addAfterEffect, addEffect, useThree } from '@react-three/fiber';
import { sceneCost, type SceneCost } from './sceneCost.ts';
import { debugEnabled } from './stats.ts';

export interface BudgetSample extends SceneCost {
  readonly frames: number;
  /** Per frame, the largest seen across the run: every pass, shadows included. */
  readonly drawCalls: number;
  readonly triangles: number;
  /** `render()` calls in one frame: one, unless something renders twice. */
  readonly passes: number;
  /** Main-thread script time per frame: every frame callback plus the render submission. */
  readonly mainThreadMsMean: number;
  readonly mainThreadMsP95: number;
  /** What the renderer itself counts as alive on the GPU. */
  readonly gpuTextures: number;
  readonly gpuGeometries: number;
  readonly programs: number;
  /** The drawing buffer, colour and depth, times the multisample count. */
  readonly framebufferBytes: number;
  readonly pixelRatio: number;
  /** The page's script heap in bytes, or 0 where the browser does not say. */
  readonly heapBytes: number;
}

interface BudgetProbe {
  sample: (frames?: number) => Promise<BudgetSample>;
}

declare global {
  interface Window {
    __roomateBudget?: BudgetProbe;
  }
}

/** Assumed MSAA samples when the context was made with `antialias`. */
const MSAA_SAMPLES = 4;

function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.min(sorted.length - 1, Math.floor(p * sorted.length));
  return sorted[index] ?? 0;
}

/**
 * The heap after a full collection where the browser allows one (the
 * harness starts Chromium with `--js-flags=--expose-gc`), so the number is
 * what the scene keeps rather than where the collector happened to be.
 */
function heapBytes(): number {
  (globalThis as { gc?: () => void }).gc?.();
  const memory = (performance as Performance & { memory?: { usedJSHeapSize?: number } }).memory;
  return memory?.usedJSHeapSize ?? 0;
}

const round = (value: number): number => Math.round(value * 100) / 100;

export function useBudgetProbe(): void {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);

  useEffect(() => {
    if (!debugEnabled()) return undefined;

    const sample = (frames = 30): Promise<BudgetSample> =>
      new Promise((resolve) => {
        const times: number[] = [];
        let calls = 0;
        let triangles = 0;
        let passes = 0;
        let startedAt = 0;
        let frameAtStart = 0;
        const autoReset = gl.info.autoReset;
        /*
         * With the automatic reset off, the counters run across every
         * `render()` in the frame, so a post-processing pass or a second
         * render is counted rather than wiped by the next one. The counters
         * start each frame at nothing because the post stack clears them
         * itself just before it draws: a difference taken across that came
         * out as a few calls for a whole street.
         */
        gl.info.autoReset = false;

        const stopBefore = addEffect(() => {
          startedAt = performance.now();
          gl.info.reset();
          frameAtStart = gl.info.render.frame;
        });
        const stopAfter = addAfterEffect(() => {
          if (startedAt === 0) return;
          times.push(performance.now() - startedAt);
          calls = Math.max(calls, gl.info.render.calls);
          triangles = Math.max(triangles, gl.info.render.triangles);
          passes = Math.max(passes, gl.info.render.frame - frameAtStart);
          if (times.length < frames) return;

          stopBefore();
          stopAfter();
          gl.info.autoReset = autoReset;
          gl.info.reset();

          const canvas = gl.domElement;
          const samples = gl.getContextAttributes()?.antialias === true ? MSAA_SAMPLES : 1;
          const mean = times.reduce((sum, value) => sum + value, 0) / times.length;
          resolve({
            ...sceneCost(scene),
            frames: times.length,
            drawCalls: calls,
            triangles,
            passes,
            mainThreadMsMean: round(mean),
            mainThreadMsP95: round(percentile(times, 0.95)),
            gpuTextures: gl.info.memory.textures,
            gpuGeometries: gl.info.memory.geometries,
            programs: gl.info.programs?.length ?? 0,
            framebufferBytes: canvas.width * canvas.height * 8 * samples,
            pixelRatio: gl.getPixelRatio(),
            heapBytes: heapBytes(),
          });
        });
      });

    window.__roomateBudget = { sample };
    return () => {
      if (window.__roomateBudget?.sample === sample) delete window.__roomateBudget;
    };
  }, [gl, scene]);
}
