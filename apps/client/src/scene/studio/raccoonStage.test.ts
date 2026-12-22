/**
 * Whoever is put on a stage is seated and reported, the second as well as
 * the first. The stage kept the last raccoon's measure when he was changed,
 * so the next was never reported and the portrait stayed up (22 December).
 */

import { createElement as h, type ReactNode } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Group, Mesh, type WebGLRenderer } from 'three';
import type { CharacterId } from '@roomate/content';
import type * as Fiber from '@react-three/fiber';
import type * as Normalise from '../normaliseCharacter.ts';
import { RaccoonStage } from './RaccoonStage.tsx';

/* The stage without a browser: its canvas is this test's, and its raccoon a box. */
vi.mock('@react-three/fiber', async (real) => ({
  ...(await real<typeof Fiber>()),
  Canvas: ({ children }: { readonly children: ReactNode }) => children,
}));
vi.mock('@react-three/drei', () => {
  const files = new Map<string, unknown>();
  return {
    useAnimations: () => ({ actions: {} }),
    useGLTF: (url: string) => {
      if (!files.has(url)) files.set(url, { scene: new Group().add(new Mesh()), animations: [] });
      return files.get(url);
    },
  };
});
vi.mock('../../perf/PauseWhenHidden.tsx', () => ({ PauseWhenHidden: () => null }));
vi.mock('./characterMaterial.ts', () => ({ tuneCharacterMaterials: () => undefined }));
vi.mock('./StudioGround.tsx', () => ({ StudioGround: () => null }));
vi.mock('./StudioLights.tsx', () => ({ StudioLights: () => null }));
vi.mock('./StudioSweep.tsx', () => ({ StudioSweep: () => null }));
vi.mock('../normaliseCharacter.ts', async (real) => ({
  ...(await real<typeof Normalise>()),
  measureNormalisation: () => ({ posed: true, measuredHeight: 1.3 }),
  applyNormalisation: () => undefined,
}));

beforeEach(() => {
  extend({ Group });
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

it('says each raccoon put on it is seated, not only the first', async () => {
  const seated: CharacterId[] = [];
  const turn = { current: { yaw: 0, dragging: false } };
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: {
      render: () => undefined,
      setPixelRatio: () => undefined,
      setSize: () => undefined,
      shadowMap: {},
      capabilities: { getMaxAnisotropy: () => 1 },
      xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
    } as unknown as WebGLRenderer,
    frameloop: 'demand',
    size: { width: 208, height: 641, top: 0, left: 0 },
  });
  /* The same function throughout, as a screen's callback is. */
  let on: CharacterId = 'boss';
  const onSeated = (): void => {
    seated.push(on);
  };
  for (const id of ['boss', 'rider', 'banker', 'boss'] as const) {
    on = id;
    await act(async () => {
      root.render(h(RaccoonStage, { characterId: id, animated: false, turn, onSeated }));
      await Promise.resolve();
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3000);
    });
  }
  expect(seated).toEqual(['boss', 'rider', 'banker', 'boss']);
});
