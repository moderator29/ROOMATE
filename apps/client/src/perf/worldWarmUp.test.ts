import { createElement as h, lazy, Suspense, type ComponentType } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { GRAPHICS_TIERS } from '@roomate/content';
import { PlaceComing } from './PlaceComing.tsx';
import { WorldWarmUp } from './WorldWarmUp.tsx';
import { useWorldLoad } from './worldLoad.ts';

/* What the device can carry is not the question here. */
vi.mock('../render/graphicsTier.ts', () => ({
  useGraphicsTier: () => ({ settings: GRAPHICS_TIERS.low }),
}));

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', { setInterval, clearInterval });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** A canvas with a place still being fetched, the warm-up watching it, and time to let pass. */
async function arriving(): Promise<{
  readonly wait: (ms: number) => Promise<void>;
  readonly land: () => Promise<void>;
  readonly compiled: () => number;
}> {
  let compiled = 0;
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    compileAsync: () => {
      compiled += 1;
      return new Promise(() => undefined);
    },
    debug: {},
    info: { programs: [] },
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  let come: (place: { default: ComponentType }) => void = () => undefined;
  const Place = lazy(
    () =>
      new Promise<{ default: ComponentType }>((resolve) => {
        come = resolve;
      }),
  );
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl,
    frameloop: 'never',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    store = root.render([
      h(WorldWarmUp, { key: 'warm' }),
      h(Suspense, { key: 'place', fallback: h(PlaceComing) }, h(Place)),
    ]);
    await Promise.resolve();
  });
  return {
    wait: (ms) =>
      act(async () => {
        for (let t = 0; t < ms; t += 50) {
          await vi.advanceTimersByTimeAsync(50);
          store?.getState().advance(performance.now());
        }
      }),
    land: () =>
      act(async () => {
        come({ default: () => null });
        await vi.advanceTimersByTimeAsync(1);
      }),
    compiled: () => compiled,
  };
}

it('does not get a place ready before the place itself has come', async () => {
  const place = await arriving();
  await place.wait(6000);
  expect(place.compiled()).toBe(0);
  expect(useWorldLoad.getState().stage).toBe('files');
  await place.land();
  await place.wait(500);
  expect(place.compiled()).toBe(1);
});
