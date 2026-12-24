import { createElement as h, lazy, Suspense, type ComponentType } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BoxGeometry, DefaultLoadingManager, Mesh, type WebGLRenderer } from 'three';
import { firstSetOf, GRAPHICS_TIERS, THE_GREEN } from '@roomate/content';
import { PlaceComing } from './PlaceComing.tsx';
import { WorldWarmUp } from './WorldWarmUp.tsx';
import { fillingComing, useWorldLoad } from './worldLoad.ts';
import { watchWait } from '../threshold/doorPhase.ts';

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
afterEach(async () => {
  await leave();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

/** Takes the canvas down: a place that never came must not count in the next test. */
let leave = (): Promise<void> => Promise.resolve();

/** A canvas with a place still being fetched, the warm-up watching it, and time to let pass. */
async function arriving(to?: string): Promise<{
  readonly wait: (ms: number) => Promise<void>;
  readonly land: () => Promise<void>;
  readonly compiled: () => number;
  /** The shaders asked for last are done. */
  readonly built: () => void;
  /** Something comes in beside him. */
  readonly bring: () => void;
}> {
  let compiled = 0;
  let built: () => void = () => undefined;
  const gl = {
    render: () => {
      gl.info.render.frame += 1;
    },
    renderBufferDirect: () => undefined,
    getContext: () => ({
      fenceSync: () => ({}),
      flush: () => undefined,
      deleteSync: () => undefined,
      getSyncParameter: () => 1,
      clientWaitSync: () => 1,
      SIGNALED: 1,
      ALREADY_SIGNALED: 1,
      CONDITION_SATISFIED: 1,
    }),
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    getRenderTarget: () => null,
    setRenderTarget: () => undefined,
    getViewport: () => undefined,
    setViewport: () => undefined,
    compileAsync: () => {
      compiled += 1;
      return new Promise<void>((resolve) => {
        built = resolve;
      });
    },
    debug: {},
    info: { programs: [], render: { frame: 0 } },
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
  leave = () =>
    act(async () => {
      root.unmount();
      await Promise.resolve();
    });
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    store = root.render([
      h(WorldWarmUp, { key: 'warm', ...(to === undefined ? {} : { place: to }) }),
      h('primitive', { key: 'the player, who is always in', object: new Mesh(new BoxGeometry()) }),
      h(Suspense, { key: 'place', fallback: h(PlaceComing) }, h(Place)),
    ]);
    await Promise.resolve();
  });
  return {
    wait: async (ms) => {
      for (let t = 0; t < ms; t += 50)
        await act(async () => {
          await vi.advanceTimersByTimeAsync(50);
          store?.getState().advance(performance.now());
        });
    },
    land: () =>
      act(async () => {
        come({ default: () => null });
        await vi.advanceTimersByTimeAsync(1);
      }),
    compiled: () => compiled,
    built: () => {
      built();
    },
    bring: () => store?.getState().scene.add(new Mesh(new BoxGeometry())),
  };
}

it('builds what came into the picture behind the door before it opens, and does not open twice', async () => {
  const place = await arriving();
  await place.land();
  await place.wait(500);
  expect(place.compiled()).toBe(1);
  place.bring();
  place.built();
  await place.wait(500);
  expect(place.compiled()).toBe(2);
  expect(useWorldLoad.getState().stage).not.toBe('ready');
  place.built();
  await place.wait(500);
  expect(useWorldLoad.getState().stage).toBe('ready');
  expect(place.compiled()).toBe(2);
});

it('does not get a place ready before the place itself has come', async () => {
  const place = await arriving();
  await place.wait(6000);
  expect(place.compiled()).toBe(0);
  expect(useWorldLoad.getState().stage).toBe('files');
  await place.land();
  await place.wait(500);
  expect(place.compiled()).toBe(1);
});

it('never opens onto a place that does not come, and says it is stuck after 90 seconds', async () => {
  const place = await arriving();
  let said = '';
  const stop = watchWait((phase) => {
    said = phase;
  });
  await place.wait(89_000);
  expect(useWorldLoad.getState().stage).toBe('files');
  expect(said).toBe('slow');
  await place.wait(2_000);
  expect(said).toBe('stuck');
  await place.wait(60_000);
  expect(useWorldLoad.getState().stage).not.toBe('ready');
  stop();
}, 30_000);

it('still gets ready a place that came after half a minute', async () => {
  const place = await arriving();
  await place.wait(30_000);
  await place.land();
  await place.wait(500);
  expect(place.compiled()).toBe(1);
}, 30_000);

it('waits four seconds at most for a file that does not come, the people at the door among them', async () => {
  const place = await arriving();
  await place.land();
  DefaultLoadingManager.itemStart('a late one');
  await place.wait(3_800);
  expect(place.compiled()).toBe(0);
  await place.wait(400);
  expect(place.compiled()).toBe(1);
  DefaultLoadingManager.itemEnd('a late one');
});

it('opens onto bare shelves when what fills a place is lost, and at once when it comes', async () => {
  const lost = await arriving();
  const came = fillingComing();
  await lost.land();
  await lost.wait(3_800);
  expect(lost.compiled()).toBe(0);
  await lost.wait(400);
  expect(lost.compiled()).toBe(1);
  came();
  await leave();

  const full = await arriving();
  const here = fillingComing();
  await full.land();
  await full.wait(1_000);
  expect(full.compiled()).toBe(0);
  here();
  await full.wait(300);
  expect(full.compiled()).toBe(1);
});

it('stays shut on a slow line for as long as files keep coming, however long that is', async () => {
  const place = await arriving();
  for (let i = 0; i < 5; i += 1) DefaultLoadingManager.itemStart(`chair ${String(i)}`);
  await place.land();
  for (let i = 0; i < 4; i += 1) {
    await place.wait(2_500);
    DefaultLoadingManager.itemEnd(`chair ${String(i)}`);
  }
  /* Ten seconds in, one still to come: it used to open after four, on half a room. */
  expect(place.compiled()).toBe(0);
  DefaultLoadingManager.itemEnd('chair 4');
  await place.wait(500);
  expect(place.compiled()).toBe(1);
}, 30_000);

describe('a place with a first set', () => {
  const first = firstSetOf(THE_GREEN);

  it('opens when it is in, whatever else is still on the line', async () => {
    const place = await arriving(THE_GREEN);
    for (const url of [...first, 'somebody far off']) DefaultLoadingManager.itemStart(url);
    await place.land();
    for (const url of first.slice(1)) DefaultLoadingManager.itemEnd(url);
    await place.wait(500);
    expect(place.compiled()).toBe(0);
    DefaultLoadingManager.itemEnd(first[0] ?? '');
    await place.wait(100);
    expect(place.compiled()).toBe(1);
    DefaultLoadingManager.itemEnd('somebody far off');
  });

  it('does not open without it when the line goes quiet, and gives up after twenty seconds', async () => {
    const place = await arriving(THE_GREEN);
    for (const url of first) DefaultLoadingManager.itemStart(url);
    await place.land();
    await place.wait(12_000);
    expect(useWorldLoad.getState().stage).toBe('files');
    await place.wait(9_000);
    place.built();
    await place.wait(1_000);
    expect(useWorldLoad.getState().stage).toBe('ready');
    for (const url of first) DefaultLoadingManager.itemEnd(url);
  }, 30_000);
});
