import { DirectionalLight, Mesh, PerspectiveCamera, Scene, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';
import { SHADOW_ONLY_LAYER, shadowSeen, takeShadowOnly, takesShadowOnly } from './shadowOnly.ts';

describe('a sun that takes shadow-only figures', () => {
  it('sees them and everything it saw before, until it is told not to', () => {
    const scene = new Scene();
    const sun = new DirectionalLight();
    const figure = new Mesh();
    figure.layers.set(SHADOW_ONLY_LAYER);
    const stop = takeShadowOnly(scene, sun);
    expect(takesShadowOnly(scene)).toBe(true);
    expect(figure.layers.test(sun.shadow.camera.layers)).toBe(true);
    expect(new Mesh().layers.test(sun.shadow.camera.layers)).toBe(true);
    stop();
    expect(takesShadowOnly(scene)).toBe(false);
    expect(figure.layers.test(sun.shadow.camera.layers)).toBe(false);
  });
});

type Triple = readonly [number, number, number];

describe('whose shadow is drawn', () => {
  /* The sun overhead, shading twelve metres round; the lens at the edge of it, looking across. */
  const place = (within?: number, sunAt: Triple = [0, 20, 0]) => {
    const scene = new Scene();
    const sun = new DirectionalLight();
    sun.position.set(...sunAt);
    const shade = sun.shadow.camera;
    [shade.left, shade.right, shade.top, shade.bottom] = [-12, 12, 12, -12];
    [shade.near, shade.far] = [1, 48];
    shade.position.set(0, 20, 0);
    shade.up.set(0, 0, -1);
    shade.lookAt(0, 0, 0);
    shade.updateProjectionMatrix();
    shade.updateMatrixWorld();
    const lens = new PerspectiveCamera(74, 390 / 844, 0.1, 100);
    lens.position.set(0, 1.9, 10);
    lens.updateMatrixWorld();
    takeShadowOnly(scene, sun, within);
    return (x: number, z: number) => shadowSeen(scene, lens, new Vector3(x, 0, z));
  };

  it('is that of whoever is before the lens, and of somebody just beside the picture', () => {
    const seen = place();
    expect(seen(0, 4)).toBe(true);
    expect(seen(4, 6)).toBe(true);
    expect(seen(0, 12)).toBe(true);
  });

  it('is nobody’s behind the lens, nor where the sun shades nothing', () => {
    const seen = place();
    expect(seen(0, 17)).toBe(false);
    expect(seen(0, -30)).toBe(false);
  });

  it('is his who stands behind the lens, when a low sun throws it into the picture', () => {
    const low: Triple = [0, 4, 20];
    expect(place(undefined, low)(0, 16)).toBe(true);
    expect(place()(0, 16)).toBe(false);
  });

  it('is nobody’s far off, where a place says so', () => {
    expect(place()(0, -8)).toBe(true);
    expect(place(14)(0, -8)).toBe(false);
  });

  it('is everybody’s in a place that never asked', () => {
    expect(shadowSeen(new Scene(), new PerspectiveCamera(), new Vector3(0, 0, 500))).toBe(true);
  });
});
