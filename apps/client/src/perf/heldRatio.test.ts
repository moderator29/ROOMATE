import { createElement as h } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';

/*
 * A canvas is handed its pixel ratio again at every render. Handed a fixed
 * one, it undid the game's choice within seconds, and no number said so
 * (23 December). Here a slow phone brings itself down, and the canvas is
 * rendered again as anything round it would render it.
 */
let now = 0;

beforeEach(() => {
  vi.resetModules();
  now = 10_000;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('navigator', { webdriver: false });
  vi.stubGlobal('document', {
    visibilityState: 'visible',
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.stubGlobal('window', {
    devicePixelRatio: 3,
    location: { search: '' },
    matchMedia: () => ({
      matches: true,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }),
    addEventListener: () => undefined,
    removeEventListener: () => undefined,
  });
  vi.spyOn(performance, 'now').mockImplementation(() => now);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('keeps the ratio the game chose when the canvas is rendered again', async () => {
  const { AdaptiveQuality } = await import('./AdaptiveQuality.tsx');
  const { drawnRatio } = await import('./pixelRatio.ts');
  const { useProfile } = await import('../state/profile.ts');
  useProfile.setState((was) => ({ settings: { ...was.settings, quality: 'auto' } }));
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    info: { render: { calls: 0, triangles: 0 }, memory: { textures: 0, geometries: 0 } },
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  let store: ReturnType<typeof root.render> | undefined;
  const renderCanvas = async (): Promise<void> => {
    await root.configure({
      gl,
      dpr: drawnRatio(),
      frameloop: 'never',
      size: { width: 390, height: 844, top: 0, left: 0 },
    });
    await act(async () => {
      store = root.render(h(AdaptiveQuality));
      await Promise.resolve();
    });
  };
  const ratio = (): number | undefined => store?.getState().viewport.dpr;

  await renderCanvas();
  expect(ratio()).toBe(1.5);
  /* Three seconds at ten frames a second. */
  for (let i = 0; i < 30; i += 1) {
    now += 100;
    store?.getState().advance(now);
  }
  expect(ratio()).toBe(1);
  await renderCanvas();
  expect(ratio()).toBe(1);
});
