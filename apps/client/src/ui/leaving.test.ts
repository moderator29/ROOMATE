/**
 * What belongs to a screen stops when the screen is left, not when its
 * picture has finished fading.
 */

import { createElement as h } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Group, type WebGLRenderer } from 'three';
import { Leaving } from './leaving.ts';
import { usePresence, type Presence } from './usePresence.ts';

beforeEach(() => {
  extend({ Group });
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('document', { documentElement: { dataset: {} } });
  vi.stubGlobal('window', {
    setTimeout,
    clearTimeout,
    matchMedia: () => ({ matches: false }),
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('closes an open sheet as its screen is left, on the sheet’s own way out', async () => {
  let sheet: Presence = { mounted: false, state: 'leaving' };
  function Probe(): null {
    sheet = usePresence(true, 240);
    return null;
  }
  const root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl: {
      render: () => undefined,
      setPixelRatio: () => undefined,
      setSize: () => undefined,
      shadowMap: {},
      xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
    } as unknown as WebGLRenderer,
    frameloop: 'never',
    size: { width: 10, height: 10, top: 0, left: 0 },
  });
  const show = async (left: boolean): Promise<void> => {
    await act(async () => {
      root.render(h(Leaving, { value: left }, h(Probe)));
      await Promise.resolve();
    });
  };
  await show(false);
  expect(sheet).toEqual({ mounted: true, state: 'entering' });
  await show(true);
  expect(sheet).toEqual({ mounted: true, state: 'leaving' });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(260);
  });
  expect(sheet.mounted).toBe(false);
});
