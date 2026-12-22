import { describe, expect, it } from 'vitest';
import {
  Group,
  Mesh,
  MeshStandardMaterial,
  PerspectiveCamera,
  Plane,
  Scene,
  type WebGLRenderer,
} from 'three';
import { drawWith, seeThrough } from './arriveSwap.ts';

/** What the renderer does with a scene, as far as its meshes can tell. */
function draw(scene: Scene, during: () => void): void {
  const args = [{} as WebGLRenderer, scene, new PerspectiveCamera(), null] as unknown as Parameters<
    Scene['onBeforeRender']
  >;
  scene.onBeforeRender(...args);
  during();
  scene.onAfterRender(...args);
}

describe('a model fading in', () => {
  const setUp = () => {
    const scene = new Scene();
    const own = new MeshStandardMaterial();
    const mesh = new Mesh(undefined, own);
    scene.add(new Group().add(mesh));
    return { scene, own, mesh };
  };

  it('is drawn on see-through copies, and nobody outside the draw can copy one', () => {
    const { scene, own, mesh } = setUp();
    const stop = drawWith(scene, seeThrough(scene));
    expect(mesh.material.clone().opacity).toBe(1);
    draw(scene, () => {
      expect(mesh.material).not.toBe(own);
      expect(mesh.material.opacity).toBe(0);
    });
    expect(mesh.material).toBe(own);
    stop();
    draw(scene, () => {
      expect(mesh.material).toBe(own);
    });
  });

  it('leaves alone a mesh that was given something else to wear', () => {
    const { scene, mesh } = setUp();
    drawWith(scene, seeThrough(scene));
    const later = new MeshStandardMaterial();
    mesh.material = later;
    draw(scene, () => {
      expect(mesh.material).toBe(later);
    });
    expect(mesh.material).toBe(later);
  });

  it('keeps the shader each material was given', () => {
    const material = new MeshStandardMaterial();
    material.onBeforeCompile = (shader) => {
      shader.fragmentShader = 'fur';
    };
    material.customProgramCacheKey = () => 'fur';
    const [swap] = seeThrough(new Mesh(undefined, material));
    const copy = swap?.clones[0];
    const shader = { fragmentShader: '' };
    copy?.onBeforeCompile(shader as never, undefined as never);
    expect([copy?.customProgramCacheKey(), shader.fragmentShader]).toEqual(['fur', 'fur']);
  });

  it('is speckled and not blended, unless it was see-through already', () => {
    const glass = new MeshStandardMaterial({ transparent: true });
    const root = new Group().add(
      new Mesh(undefined, new MeshStandardMaterial()),
      new Mesh(undefined, glass),
    );
    const worn = seeThrough(root).flatMap((swap) => swap.clones);
    expect(worn.map((m) => [m.alphaHash, m.transparent])).toEqual([
      [true, false],
      [false, true],
    ]);
  });

  it('is cut off by the same plane as the original, one put on later too', () => {
    const { scene, own, mesh } = setUp();
    drawWith(scene, seeThrough(scene));
    const plane = new Plane();
    own.clippingPlanes = [plane];
    draw(scene, () => {
      expect(mesh.material.clippingPlanes?.[0]).toBe(plane);
    });
  });
});
