import { createElement as h } from 'react';
import { act, createRoot, useFrame } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { RestWhenCovered } from './RestWhenCovered.tsx';
import { coverWorld } from './worldCovered.ts';
import { beginWorld, worldReady } from './worldLoad.ts';

let due: FrameRequestCallback[] = [];
let leave: () => Promise<void> = () => Promise.resolve();

beforeEach(() => {
  due = [];
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', (frame: FrameRequestCallback) => due.push(frame));
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  worldReady();
});
afterEach(async () => {
  await leave();
  vi.unstubAllGlobals();
});

/** A running canvas, how many times it has been drawn, and the time its scene last moved by. */
async function world() {
  const seen = { drawn: 0, elapsed: 0, delta: 0 };
  const gl = {
    render: () => {
      seen.drawn += 1;
    },
    setPixelRatio: () => undefined,
    setSize: () => undefined,
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  function Moves(): null {
    useFrame(({ clock }, delta) => {
      seen.elapsed = clock.elapsedTime;
      seen.delta = delta;
    });
    return null;
  }
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl,
    frameloop: 'always',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    store = root.render([h(RestWhenCovered, { key: 'rest' }), h(Moves, { key: 'moves' })]);
    await Promise.resolve();
  });
  if (store === undefined) throw new Error('Nothing was mounted.');
  const kept = store;
  /** So many frames of the page, each with a little time in it. */
  const frames = async (count: number): Promise<void> => {
    for (let i = 0; i < count; i += 1) {
      await new Promise((go) => setTimeout(go, 4));
      const now = due;
      due = [];
      for (const frame of now) frame(performance.now());
    }
  };
  /* The page's one loop stops by itself when it finds no canvas left to draw. */
  leave = async () => {
    await act(async () => {
      root.unmount();
      await Promise.resolve();
    });
    await frames(2);
  };
  return { seen, frames, store: kept };
}

it('draws nothing while it is covered, and draws again before the next frame when it is not', async () => {
  const { seen, frames } = await world();
  await frames(5);
  expect(seen.drawn).toBeGreaterThan(3);

  const lift = coverWorld();
  await frames(1);
  const covered = seen.drawn;
  await frames(20);
  expect(seen.drawn).toBe(covered);

  lift();
  expect(seen.drawn).toBe(covered + 1);
  await frames(5);
  expect(seen.drawn).toBeGreaterThan(covered + 3);
});

it('wakes at the time it went to rest, without a leap', async () => {
  const { seen, frames } = await world();
  await frames(10);
  const before = seen.elapsed;
  const lift = coverWorld();
  await frames(30);
  lift();
  expect(seen.elapsed).toBeGreaterThanOrEqual(before);
  expect(seen.elapsed - before).toBeLessThan(0.05);
  expect(seen.delta).toBeLessThan(0.05);
});

it('stays at rest until the last cover is lifted, whoever else wakes the canvas', async () => {
  const { seen, frames, store } = await world();
  await frames(3);
  const [game, card] = [coverWorld(), coverWorld()];
  /* The tab coming back wakes every canvas: at most the one frame already asked for is drawn. */
  store.getState().setFrameloop('always');
  await frames(1);
  const covered = seen.drawn;
  game();
  game();
  await frames(10);
  expect(seen.drawn).toBe(covered);
  card();
  expect(seen.drawn).toBe(covered + 1);
});

it('lets a world finish getting ready before it rests', async () => {
  beginWorld('files');
  const { seen, frames } = await world();
  const lift = coverWorld();
  await frames(5);
  expect(seen.drawn).toBeGreaterThan(2);
  worldReady();
  await frames(1);
  const covered = seen.drawn;
  await frames(5);
  expect(seen.drawn).toBe(covered);
  lift();
});
