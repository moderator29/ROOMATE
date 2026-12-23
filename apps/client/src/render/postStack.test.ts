import { createElement as h, StrictMode, type ReactNode } from 'react';
import { act, createRoot } from '@react-three/fiber';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import type { WebGLRenderer } from 'three';
import { GRAPHICS_TIERS } from '@roomate/content';
import { perfStats } from '../perf/stats.ts';
import { PostStack } from './PostStack.tsx';

/* The library's one behaviour that matters here: a disposed composer has no passes left to draw. */
const made = vi.hoisted((): { passes: unknown[]; disposed: boolean; rendered: number }[] => []);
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
    inputBuffer = {};
    outputBuffer = {};
    constructor() {
      made.push(this);
    }
    addPass(pass: unknown): void {
      this.passes.push(pass);
    }
    setSize(): void {
      /* Nothing to size without a canvas. */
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
  vi.stubGlobal('requestAnimationFrame', () => 0);
  vi.stubGlobal('cancelAnimationFrame', () => undefined);
  const gl = {
    render: () => undefined,
    setPixelRatio: () => undefined,
    setSize: () => undefined,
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
