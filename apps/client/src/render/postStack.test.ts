import { createElement as h, StrictMode, type ReactNode } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { GRAPHICS_TIERS } from '@roomate/content';
import { perfStats } from '../perf/stats.ts';
import { PostStack } from './PostStack.tsx';

/** The canvas's own size in points, as its pixel ratio has it. */
const canvas = vi.hoisted(() => ({ x: 390, y: 844 }));

/* The library's one behaviour that matters here: a disposed composer has no passes left to draw. */
const made = vi.hoisted(
  (): {
    passes: unknown[];
    disposed: boolean;
    rendered: number;
    inputBuffer: { width: number };
  }[] => [],
);
vi.mock('postprocessing', () => {
  class Part {
    clearPass = { enabled: true };
  }
  class Glow {
    luminancePass = {
      fullscreenMaterial: { fragmentShader: 'vec4 texel=texture2D(inputBuffer,vUv);' },
    };
  }
  class EffectComposer {
    passes: unknown[] = [];
    disposed = false;
    rendered = 0;
    inputBuffer = { width: 0, height: 0 };
    outputBuffer = {};
    constructor() {
      made.push(this);
    }
    addPass(pass: unknown): void {
      this.passes.push(pass);
    }
    setSize(): void {
      this.inputBuffer = { width: canvas.x, height: canvas.y };
    }
    render(): void {
      this.rendered += this.passes.length;
    }
    dispose(): void {
      this.passes = [];
      this.disposed = true;
    }
  }
  return {
    EffectComposer,
    Effect: Part,
    BloomEffect: Glow,
    BrightnessContrastEffect: Part,
    EffectPass: Part,
    HueSaturationEffect: Part,
    LUT3DEffect: Part,
    RenderPass: Part,
    SMAAEffect: Part,
    ToneMappingEffect: Part,
    VignetteEffect: Part,
    SMAAPreset: { MEDIUM: 1 },
    ToneMappingMode: { AGX: 1 },
  };
});

let root: ReturnType<typeof createRoot>;

beforeEach(async () => {
  made.length = 0;
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('window', { devicePixelRatio: 1 });
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    getPixelRatio: () => 1,
    setSize: () => undefined,
    getDrawingBufferSize: () => canvas,
    getSize: () => ({ x: 390, y: 844 }),
    capabilities: { maxSamples: 4 },
    info: { autoReset: true, reset: () => undefined, render: { calls: 0, triangles: 0 } },
    shadowMap: {},
    xr: { addEventListener: () => undefined, removeEventListener: () => undefined },
  } as unknown as WebGLRenderer;
  root = createRoot({ addEventListener: () => undefined } as unknown as HTMLCanvasElement);
  await root.configure({
    gl,
    frameloop: 'never',
    size: { width: 390, height: 844, top: 0, left: 0 },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

/**
 * React may take a component's effects down and put them back with its memos
 * kept: StrictMode does it to what mounts after the canvas. The Galleria came up
 * black that way, drawing a composer its own cleanup had emptied.
 */
it('still draws after its effects are taken down and put back', async () => {
  /* Into a canvas already up, as a place fetched later is: what mounts with the canvas is spared. */
  const show = (scene: ReactNode): ReturnType<typeof root.render> =>
    root.render(h(StrictMode, null, scene));
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    show(null);
    await Promise.resolve();
  });
  await act(async () => {
    store = show(h(PostStack, { settings: GRAPHICS_TIERS.mid }));
    await Promise.resolve();
  });
  store?.getState().advance(16);
  expect(perfStats.postPasses).toBe(2);
});

it('keeps no second composer when React renders twice', async () => {
  await act(async () => {
    root.render(h(StrictMode, null, h(PostStack, { settings: GRAPHICS_TIERS.mid })));
    await Promise.resolve();
  });
  expect(made.filter((composer) => !composer.disposed)).toHaveLength(1);
});

it('lets go of its composer when it leaves', async () => {
  await act(async () => {
    root.render(h(PostStack, { settings: GRAPHICS_TIERS.mid }));
    await Promise.resolve();
  });
  await act(async () => {
    root.render(null);
    await Promise.resolve();
  });
  expect(made.length).toBeGreaterThan(0);
  expect(made.every((composer) => composer.disposed)).toBe(true);
  expect(perfStats.postPasses).toBe(0);
});

/* The canvas shrank for a slow phone, and the scene was still drawn as large: the saving never came. */
it('is drawn as small as the canvas from the first frame at a new pixel ratio', async () => {
  let store: ReturnType<typeof root.render> | undefined;
  await act(async () => {
    store = root.render(h(PostStack, { settings: GRAPHICS_TIERS.mid }));
    await Promise.resolve();
  });
  const live = made.find((composer) => !composer.disposed);
  store?.getState().advance(16);
  expect(live?.inputBuffer.width).toBe(390);
  canvas.x = 260;
  store?.getState().advance(32);
  expect(live?.inputBuffer.width).toBe(260);
  canvas.x = 390;
});
