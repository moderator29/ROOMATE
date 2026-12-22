import { createElement as h, useState, type ReactNode } from 'react';
import { act, createRoot, useFrame } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { useFramesUntil } from './useFramesUntil.ts';

const NEEDS = 18;

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', (run: (at: number) => void) =>
    setTimeout(() => {
      run(performance.now());
    }, 16),
  );
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A still canvas with something in it that wants `NEEDS` frames and never asks for one itself. */
async function framesDrawn(asks: boolean): Promise<{ frames: number; later: number }> {
  let frames = 0;
  const Slow = (): ReactNode => {
    const [done, setDone] = useState(false);
    useFramesUntil(!asks || done);
    useFrame(() => {
      frames += 1;
      if (frames === NEEDS) setDone(true);
    });
    return null;
  };
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl,
    frameloop: 'demand',
    size: { width: 208, height: 641, top: 0, left: 0 },
  });
  await act(async () => {
    root.render(h(Slow));
    await Promise.resolve();
  });
  const wait = (ms: number): Promise<void> =>
    act(async () => {
      await vi.advanceTimersByTimeAsync(ms);
    });
  await wait(3000);
  /* React hears he is finished between waits; one frame more may have been asked for. */
  await wait(100);
  const first = frames;
  await wait(3000);
  return { frames: first, later: frames };
}

it('draws a still canvas until it is finished, then lets it rest', async () => {
  const { frames, later } = await framesDrawn(true);
  expect(frames).toBeGreaterThanOrEqual(NEEDS);
  expect(later).toBe(frames);
});

it('is what does it: without it the canvas stops short', async () => {
  expect((await framesDrawn(false)).frames).toBeLessThan(NEEDS);
});
