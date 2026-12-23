import { DirectionalLight, Mesh, Scene } from 'three';
import { describe, expect, it } from 'vitest';
import {
  ownShadowWithin,
  SHADOW_ONLY_LAYER,
  takeShadowOnly,
  takesShadowOnly,
} from './shadowOnly.ts';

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

  it('says how far off somebody still throws one, and only while it does', () => {
    const scene = new Scene();
    expect(ownShadowWithin(scene)).toBe(Infinity);
    const stop = takeShadowOnly(scene, new DirectionalLight(), 10);
    expect(ownShadowWithin(scene)).toBe(10);
    stop();
    expect(ownShadowWithin(scene)).toBe(Infinity);
  });
});
