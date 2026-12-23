import { expect, it, vi } from 'vitest';
import { PerspectiveCamera, Scene, type WebGLRenderer, type WebGLRenderTarget } from 'three';
import { smallPicture } from './smallPicture.ts';

function card() {
  const drawn: { into: WebGLRenderTarget | null; shadows: boolean }[] = [];
  let into: WebGLRenderTarget | null = null;
  const gl = {
    capabilities: { maxSamples: 4 },
    shadowMap: { autoUpdate: true },
    getRenderTarget: () => into,
    setRenderTarget: (target: WebGLRenderTarget | null) => {
      into = target;
    },
    getViewport: vi.fn(),
    setViewport: vi.fn(),
    render: () => drawn.push({ into, shadows: gl.shadowMap.autoUpdate }),
  };
  return { gl, drawn, renderer: gl as unknown as WebGLRenderer };
}

it('draws into a few pixels of the kind the post stack uses, and its shadows once', () => {
  const { gl, drawn, renderer } = card();
  const picture = smallPicture(renderer, 8);
  picture.draw(new Scene(), new PerspectiveCamera());
  picture.draw(new Scene(), new PerspectiveCamera());
  expect(drawn.map(({ shadows }) => shadows)).toEqual([true, false]);
  expect(drawn[0]?.into?.width).toBe(8);
  expect(drawn[0]?.into?.samples).toBe(4);
  /* And leaves the renderer as it was. */
  expect(gl.shadowMap.autoUpdate).toBe(true);
  expect(renderer.getRenderTarget()).toBeNull();
});

it('uses a corner of the screen where there is no post stack, and gives the rest back', () => {
  const { gl, drawn, renderer } = card();
  smallPicture(renderer, null).draw(new Scene(), new PerspectiveCamera());
  expect(drawn[0]?.into).toBeNull();
  expect(gl.setViewport).toHaveBeenCalledTimes(2);
});
