/**
 * A model that has loaded is drawn. On 22 December three pictures had the
 * raccoons' things in them and no raccoons: the boundary hid a late model
 * until its shaders were built, and a film or a stepped page never gave it
 * the time between frames.
 */

import { createElement as h, type ReactNode } from 'react';
import { act, createRoot, extend, type RootStore } from '@react-three/fiber';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, type Scene, type WebGLRenderer } from 'three';
import { MODEL_ARRIVAL } from '@roomate/content';
import { ModelBoundary, ShownAtOnce } from './ModelBoundary.tsx';

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['performance'] });
  extend({ Group });
  /* Frames are asked for by hand here. */
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false }),
    addEventListener: () => undefined,
    location: { search: '' },
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

interface Stage {
  /** The model's file lands. */
  readonly land: () => Promise<void>;
  /** The driver has built every shader asked for so far. */
  readonly built: () => Promise<void>;
  /** One frame; what the model wore while it was drawn, or null if it was not. */
  readonly frame: (ms?: number) => Promise<{ readonly opacity: number } | null>;
}

async function stage(
  frameloop: 'never' | 'demand',
  around: (model: ReactNode) => ReactNode = (model) => model,
): Promise<Stage> {
  const builds: (() => void)[] = [];
  let seen: { opacity: number } | null = null;
  const mesh = new Mesh(undefined, new MeshStandardMaterial());
  const renderer = {
    render: (scene: Scene) => {
      const draw = [renderer, scene, null, null] as unknown as Parameters<Scene['onBeforeRender']>;
      scene.onBeforeRender(...draw);
      seen = null;
      scene.traverseVisible((o) => {
        if (o === mesh) seen = { opacity: mesh.material.opacity };
      });
      scene.onAfterRender(...draw);
    },
    compileAsync: () => new Promise<void>((done) => builds.push(done)),
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  let arrive: () => void = () => undefined;
  const file = new Promise<void>((done) => {
    arrive = done;
  });
  let landed = false;
  const Model = (): ReactNode => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how Suspense waits
    if (!landed) throw file;
    return h('primitive', { object: mesh });
  };
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: renderer,
    frameloop,
    size: { width: 100, height: 100, top: 0, left: 0 },
  });
  let store: RootStore | undefined;
  await act(async () => {
    store = root.render(around(h(ModelBoundary, { name: 'a raccoon', children: h(Model) })));
    await Promise.resolve();
  });
  if (store === undefined) throw new Error('No scene.');
  const { getState } = store;
  let now = 0;
  return {
    land: () =>
      act(async () => {
        landed = true;
        arrive();
        await file;
      }),
    built: () =>
      act(async () => {
        for (const done of builds.splice(0)) done();
        await Promise.resolve();
      }),
    frame: async (ms = 1000 / 30) => {
      await act(async () => {
        now += ms / 1000;
        vi.advanceTimersByTime(ms);
        getState().advance(now);
        await Promise.resolve();
      });
      return seen;
    },
  };
}

describe('a late model', () => {
  it('is in the very first frame of a page stepped by hand', async () => {
    const page = await stage('never');
    await page.land();
    expect(await page.frame()).toEqual({ opacity: 1 });
  });

  it('is in the very first frame of a film', async () => {
    const page = await stage('demand', (model) => h(ShownAtOnce, { value: true }, model));
    await page.land();
    expect(await page.frame()).toEqual({ opacity: 1 });
  });

  it('waits for its shaders in play, then fades up to solid', async () => {
    const page = await stage('demand');
    await page.land();
    expect(await page.frame()).toBeNull();
    await page.built();
    expect((await page.frame())?.opacity).toBe(0);
    for (let t = 0; t < MODEL_ARRIVAL.fadeMs; t += 1000 / 30) await page.frame();
    expect((await page.frame())?.opacity).toBe(1);
  });

  it('still fades when his first frame took longer than the whole fade', async () => {
    const page = await stage('demand');
    await page.land();
    await page.frame();
    await page.built();
    await page.frame();
    const after = (await page.frame(MODEL_ARRIVAL.fadeMs * 3))?.opacity ?? 1;
    expect(after).toBeGreaterThan(0);
    expect(after).toBeLessThan(0.5);
  });
});
