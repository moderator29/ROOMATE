import { createElement as h, StrictMode, type ReactNode } from 'react';
import { act, createRoot, extend } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { Group, type WebGLRenderer } from 'three';
import { GRAPHICS_TIERS, VEHICLE_LOOK } from '@roomate/content';
import { VehicleFleetMesh, type FleetHandle } from './VehicleFleet.tsx';

/* What the device can carry is not the question here. */
vi.mock('../../render/graphicsTier.ts', () => ({
  useGraphicsTier: () => ({ settings: GRAPHICS_TIERS.mid }),
}));

/* Nor what the paint reflects, which takes a real renderer. */
vi.mock('../../scene/lighting/gradientEnvironment.ts', () => ({
  createGradientEnvironment: () => null,
}));

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  vi.stubGlobal('window', { setTimeout, clearTimeout });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * The airport's kerb is fetched when it is walked to, so it mounts into a
 * canvas already up, and in development React takes its effects down and puts
 * them back. The fleet was disposed on the way and handed over all the same:
 * every frame threw, and the skydive never left its briefing.
 */
it('hands over a fleet that can still be written to', async () => {
  extend({ Group });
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
  const show = (scene: ReactNode): Promise<void> =>
    act(async () => {
      root.render(h(StrictMode, null, scene));
      await Promise.resolve();
    });
  const handle: FleetHandle = { current: null };
  await show(null);
  await show(h(VehicleFleetMesh, { capacity: 2, handle, sky: 'day' }));
  const car = {
    x: 0,
    z: 0,
    facing: 0,
    kindId: 'sedan' as const,
    colour: '#ffffff',
    spin: 0,
    lamps: {
      head: VEHICLE_LOOK.levels.headDay,
      tail: VEHICLE_LOOK.levels.tailDay,
      indicator: 'none' as const,
      reverse: false,
    },
    sound: { id: 1, speedMps: 0 },
  };
  const { current } = handle;
  expect(current).not.toBeNull();
  /* The first frame asks for the car's shape and `tick` builds it; the next puts the car in it. */
  expect(() => {
    for (let frame = 0; frame < 3; frame += 1) {
      current?.write([car], 0, 2);
      current?.tick();
    }
  }).not.toThrow();
});
