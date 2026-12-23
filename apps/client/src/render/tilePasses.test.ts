import { expect, it } from 'vitest';
import { PerspectiveCamera, Scene, type WebGLRenderer } from 'three';
import { EffectComposer, Pass, VignetteEffect } from 'postprocessing';
import { FreshEffectPass, keepNoDepth, ScenePass } from './tilePasses.ts';

/** Says what a renderer was asked for, in order. */
function listening(): { readonly renderer: WebGLRenderer; readonly said: string[] } {
  const said: string[] = [];
  const renderer = {
    autoClear: false,
    shadowMap: { autoUpdate: true },
    setRenderTarget: () => undefined,
    clear: () => said.push('cleared early'),
    render: () => said.push(`drawn, ${renderer.autoClear ? 'cleared as it starts' : 'uncleared'}`),
  };
  return { renderer: renderer as unknown as WebGLRenderer, said };
}

it('clears the scene once, as it is drawn, and never before its shadows', () => {
  const { renderer, said } = listening();
  const { inputBuffer, outputBuffer } = new EffectComposer();
  new ScenePass(new Scene(), new PerspectiveCamera()).render(renderer, inputBuffer, outputBuffer);
  expect(said).toEqual(['drawn, cleared as it starts']);
  expect(renderer.autoClear).toBe(false);
});

it('reads nothing of the last frame into the effects', () => {
  const { renderer, said } = listening();
  const { inputBuffer, outputBuffer } = new EffectComposer();
  const pass = new FreshEffectPass(new PerspectiveCamera(), new VignetteEffect());
  pass.renderToScreen = true;
  pass.render(renderer, inputBuffer, outputBuffer, 0);
  expect(said).toEqual(['drawn, cleared as it starts']);
  expect(renderer.autoClear).toBe(false);
});

it('keeps the scene depth only for a pass that reads it', () => {
  class Reader extends Pass {
    constructor() {
      super('Reader');
      this.needsDepthTexture = true;
    }
  }
  const composer = new EffectComposer();
  keepNoDepth(composer);
  expect(composer.inputBuffer.resolveDepthBuffer).toBe(false);
  expect(composer.inputBuffer.storeMultisampledDepthBuffer).toBe(false);
  composer.passes.push(new Reader());
  keepNoDepth(composer);
  expect(composer.inputBuffer.resolveDepthBuffer).toBe(true);
  expect(composer.inputBuffer.storeMultisampledDepthBuffer).toBe(false);
});
