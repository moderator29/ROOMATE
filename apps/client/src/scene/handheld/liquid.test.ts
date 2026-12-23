/** Water in a bottle: the right share of it under a level surface, however it is tipped. */

import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial, type Vector4, type WebGLRenderer } from 'three';
import { BOTTLE_INSIDE, WATER_LOOK } from '@roomate/content';
import { liquid } from './liquid.ts';

/** A bottle of it hung in a group to tip, and its surface as the shader is given it. */
function bottle(): { root: Group; fill: (level: number, at: number) => void; surface: Vector4 } {
  const made = liquid(BOTTLE_INSIDE, WATER_LOOK);
  const root = new Group();
  root.add(made.mesh);
  if (!(made.mesh instanceof Mesh)) throw new Error('nothing to pour');
  const material: unknown = made.mesh.material;
  if (!(material instanceof MeshStandardMaterial)) throw new Error('not water');
  const shader = { uniforms: {}, vertexShader: '', fragmentShader: '' };
  material.onBeforeCompile(
    shader as Parameters<MeshStandardMaterial['onBeforeCompile']>[0],
    undefined as unknown as WebGLRenderer,
  );
  const { roomatePlane } = shader.uniforms as { roomatePlane: { value: Vector4 } };
  return {
    root,
    surface: roomatePlane.value,
    fill: (level, at) => {
      root.updateMatrixWorld(true);
      made.fill(level, at);
    },
  };
}

describe('water in a bottle', () => {
  it('stands level at rest, and falls as he drinks', () => {
    const { surface, fill } = bottle();
    fill(0.9, 1);
    const full = surface.w;
    expect(surface.y).toBeCloseTo(1, 6);
    fill(0.4, 1);
    expect(surface.w).toBeLessThan(full - 0.05);
  });

  it('is half full along its side when it lies down, not half as long', () => {
    const { root, surface, fill } = bottle();
    root.rotation.z = Math.PI / 2;
    fill(0.5, 1);
    /* Level with its own middle line. */
    expect(surface.y).toBeCloseTo(1, 6);
    expect(Math.abs(surface.w)).toBeLessThan(0.004);
  });

  it('rocks when it is moved, and settles', () => {
    const { root, surface, fill } = bottle();
    let steepest = 0;
    for (let i = 0; i <= 180; i += 1) {
      const at = i / 60;
      root.position.x = 0.15 * Math.min(1, at / 0.4) ** 2;
      fill(0.6, at);
      steepest = Math.max(steepest, Math.abs(surface.x));
    }
    expect(steepest).toBeGreaterThan(0.03);
    expect(Math.abs(surface.x)).toBeLessThan(0.005);
  });

  it('is still when a clip starts again, not thrown by the jump', () => {
    const { root, surface, fill } = bottle();
    fill(0.6, 5);
    root.position.x = 2;
    fill(0.6, 0);
    fill(0.6, 1 / 60);
    expect(Math.abs(surface.x)).toBeLessThan(1e-6);
  });
});
