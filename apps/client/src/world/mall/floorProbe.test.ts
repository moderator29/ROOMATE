import { createElement as h } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, expect, it, vi } from 'vitest';
import { CubeCamera, Object3D, type WebGLRenderer } from 'three';
import { setWarming } from '../../perf/worldLoad.ts';
import { FloorProbe } from './FloorProbe.tsx';

vi.mock('./mallMaterials.ts', () => ({
  mallMaterials: () => ({ byKey: { floor: {}, inlay: {}, unitFloor: {} } }),
}));

afterEach(() => {
  setWarming(false);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it('photographs the atrium once, and not while its shaders are still being let in', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  const capture = vi.spyOn(CubeCamera.prototype, 'update').mockImplementation(() => undefined);
  extend({ Object3D });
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
    frameloop: 'never',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
  setWarming(true);
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    store = root.render(h(FloorProbe, { eyeY: 1.6 }));
    await Promise.resolve();
  });
  const frames = (from: number): void => {
    for (let i = 0; i < 10; i += 1) store?.getState().advance((from + i) * 16);
  };
  frames(1);
  expect(capture).not.toHaveBeenCalled();
  setWarming(false);
  frames(20);
  expect(capture).toHaveBeenCalledTimes(1);
});
