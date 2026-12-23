import { afterEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { startSome } from './startShaders.ts';

afterEach(() => {
  vi.restoreAllMocks();
});

/** A card whose every shader takes this long the first time it is asked anything. */
function card(ms: number, ready: readonly boolean[]) {
  let clock = 0;
  const asked: number[] = [];
  vi.spyOn(performance, 'now').mockImplementation(() => clock);
  const programs = ready.map((built, i) => ({
    isReady: () => built,
    getUniforms: () => {
      asked.push(i);
      clock += ms;
    },
  }));
  return { gl: { info: { programs } } as unknown as WebGLRenderer, asked };
}

it('starts one slow shader a frame, and each only once', () => {
  const { gl, asked } = card(60, [true, true]);
  expect(startSome(gl, performance.now())).toBe(false);
  expect(asked).toEqual([0]);
  expect(startSome(gl, performance.now())).toBe(false);
  expect(startSome(gl, performance.now())).toBe(true);
  expect(asked).toEqual([0, 1]);
});

it('starts quick ones together, and never waits for one still being built', () => {
  const { gl, asked } = card(1, [true, false, true]);
  expect(startSome(gl, performance.now())).toBe(true);
  expect(asked).toEqual([0, 2]);
});
