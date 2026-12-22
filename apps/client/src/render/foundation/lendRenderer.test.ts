import { describe, expect, it } from 'vitest';
import { WebGLRenderTarget, type WebGLRenderer } from 'three';
import { lendRenderer } from './lendRenderer.ts';

/** The little of a renderer the test asks for. */
function fakeRenderer() {
  const set: unknown[] = [];
  const real = {
    autoClear: true,
    count: 2,
    getPixelRatio(): number {
      return this.count;
    },
    setRenderTarget(target: unknown): void {
      set.push(target);
    },
  };
  return { real, set, renderer: real as unknown as WebGLRenderer };
}

describe('a lent renderer', () => {
  it('is the real one until it is taken back', () => {
    const { real, set, renderer } = fakeRenderer();
    const loan = lendRenderer(renderer);
    loan.renderer.autoClear = false;
    expect(real.autoClear).toBe(false);
    expect(loan.renderer.getPixelRatio()).toBe(2);
    loan.renderer.setRenderTarget(null);
    expect(set).toEqual([null]);
  });

  it('frees what was drawn into and is out of reach after', () => {
    const loan = lendRenderer(fakeRenderer().renderer);
    const target = new WebGLRenderTarget(1, 1);
    let freed = 0;
    target.addEventListener('dispose', () => {
      freed += 1;
    });
    loan.renderer.setRenderTarget(target);
    loan.takeBack();
    expect(freed).toBe(1);
    expect(() => loan.renderer.getPixelRatio()).toThrow();
  });
});
