/**
 * A model that has loaded is drawn. On 22 December three pictures had the
 * raccoons' things in them and no raccoons: the boundary hid a late model
 * until its shaders were built, and a film or a stepped page never gave it
 * the time between frames.
 */

import { createElement as h, type ReactNode, useEffect } from 'react';
import { act, createRoot, extend, type RootStore, useThree } from '@react-three/fiber';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { MODEL_ARRIVAL } from '@roomate/content';
import { beginWorld, placeOnItsWay, worldReady } from '../perf/worldLoad.ts';
import { ModelBoundary, type ModelBoundaryProps, ShownAtOnce } from './ModelBoundary.tsx';
import { usePlayerShown } from './usePlayerShown.ts';

/* Before anything is imported: without a window the renderer's hooks join in later than in a browser. */
vi.hoisted(() => {
  vi.stubGlobal('window', {
    matchMedia: () => ({ matches: false }),
    addEventListener: () => undefined,
    location: { search: '' },
    document: { createElement: () => ({}) },
  });
});

beforeAll(() => {
  vi.useFakeTimers({ toFake: ['performance'] });
  extend({ Group });
  /* Frames are asked for by hand here. */
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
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
  /** The player looks the other way, or back at it. */
  readonly look: (away: boolean) => void;
  /** The place is left. */
  readonly leave: () => Promise<void>;
  /** One frame; what the model wore while it was drawn, or null if it was not. */
  readonly frame: (ms?: number) => Promise<{ readonly opacity: number } | null>;
}

async function stage(
  frameloop: 'never' | 'demand',
  around: (model: ReactNode) => ReactNode = (model) => model,
  fade: ModelBoundaryProps['fade'] = true,
  player = false,
  late = false,
  unseen = false,
): Promise<Stage> {
  const builds: (() => void)[] = [];
  let seen: { opacity: number } | null = null;
  const mesh = new Mesh(new BoxGeometry(), new MeshStandardMaterial());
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
    info: { programs: [], render: { frame: 0 } },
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
  let landed = late;
  let now = 0;
  /* Given his own materials as the rig does it, with a frame drawn just before. */
  const Raccoon = (): ReactNode => {
    const get = useThree((state) => state.get);
    useEffect(() => {
      get().advance(now);
      mesh.material = mesh.material.clone();
    }, [get]);
    return h('primitive', { object: mesh });
  };
  const Model = (): ReactNode => {
    // eslint-disable-next-line @typescript-eslint/only-throw-error -- how Suspense waits
    if (!landed) throw file;
    return h(Raccoon);
  };
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: renderer,
    frameloop,
    size: { width: 100, height: 100, top: 0, left: 0 },
  });
  let store: RootStore | undefined;
  const Rig = (): ReactNode =>
    h(ModelBoundary, {
      name: 'a raccoon',
      fade,
      late,
      unseen,
      children: h(Model),
      onShown: usePlayerShown(player),
    });
  await act(async () => {
    store = root.render(around(h(Rig)));
    await Promise.resolve();
  });
  if (store === undefined) throw new Error('No scene.');
  const { getState } = store;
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
    look: (away) => {
      const { camera } = getState();
      camera.rotation.y = away ? Math.PI : 0;
      camera.updateMatrixWorld();
    },
    leave: () =>
      act(async () => {
        root.unmount();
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

  it('fades in what is asked for late, even when its file is already here', async () => {
    const page = await stage('demand', undefined, true, false, true);
    expect(await page.frame()).toBeNull();
    await page.built();
    expect((await page.frame())?.opacity).toBe(0);
  });

  it('builds no fade for what is out of sight, and is simply there', async () => {
    const page = await stage('demand', undefined, true, false, true);
    page.look(true);
    await page.frame();
    await page.built();
    expect(await page.frame()).toEqual({ opacity: 1 });
  });

  it('fades up after all for somebody who turned round before it was there', async () => {
    const page = await stage('demand', undefined, true, false, true);
    page.look(true);
    await page.frame();
    page.look(false);
    await page.built();
    expect(await page.frame()).toBeNull();
    await page.frame();
    await page.built();
    expect((await page.frame())?.opacity).toBe(0);
  });

  it('comes unseen where that is asked: never while he is looking, and whole when he is not', async () => {
    const page = await stage('demand', undefined, true, false, true, true);
    await page.frame();
    await page.built();
    for (let i = 0; i < 90; i += 1) expect(await page.frame()).toBeNull();
    page.look(true);
    expect(await page.frame()).toEqual({ opacity: 1 });
    page.look(false);
    expect(await page.frame()).toEqual({ opacity: 1 });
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

  it('keeps the door shut until the player can be seen, not only until he has loaded', async () => {
    const page = await stage('demand', undefined, true, true);
    expect(placeOnItsWay()).toBe(true);
    await page.land();
    expect(await page.frame()).toBeNull();
    expect(placeOnItsWay()).toBe(true);
    await page.built();
    expect(await page.frame()).not.toBeNull();
    expect(placeOnItsWay()).toBe(false);
  });

  it('keeps no door shut for anybody else, nor for a player who has gone', async () => {
    const other = await stage('demand');
    expect(placeOnItsWay()).toBe(false);
    await other.leave();
    const player = await stage('demand', undefined, true, true);
    expect(placeOnItsWay()).toBe(true);
    await player.leave();
    expect(placeOnItsWay()).toBe(false);
  });
});

describe('a thing the door waits for', () => {
  it('is there at once behind the door, so it is ready when the door opens', async () => {
    beginWorld('files');
    const page = await stage('demand', undefined, 'once open');
    await page.land();
    expect(await page.frame()).toEqual({ opacity: 1 });
  });

  it('fades in if the door had to open without it', async () => {
    beginWorld('files');
    const page = await stage('demand', undefined, 'once open');
    worldReady();
    await page.land();
    expect(await page.frame()).toBeNull();
    await page.built();
    expect((await page.frame())?.opacity).toBe(0);
  });
});
