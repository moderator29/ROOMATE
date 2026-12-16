/**
 * Every library entry builds as the three.js material it promises: Standard
 * or Physical, sheen on fabric, see-through glass that does not write depth.
 */

import { MeshPhysicalMaterial, MeshStandardMaterial, Texture } from 'three';
import { describe, expect, it } from 'vitest';
import { MATERIAL_LIBRARY, type LibraryMaterialId } from '@roomate/content';
import { buildSharedMaterial, dressSharedMaterial, sharedMaterial } from './sharedMaterial.ts';

const ids = Object.keys(MATERIAL_LIBRARY) as LibraryMaterialId[];

describe('shared materials', () => {
  it('builds each entry on the model the library names', () => {
    for (const id of ids) {
      const material = buildSharedMaterial(id);
      const physical = MATERIAL_LIBRARY[id].model === 'physical';
      expect(material instanceof MeshPhysicalMaterial, id).toBe(physical);
      expect(material instanceof MeshStandardMaterial, id).toBe(true);
    }
  });

  it('gives fabric a sheen and glass a see-through, depth-free finish', () => {
    const linen = buildSharedMaterial('linen');
    expect(linen instanceof MeshPhysicalMaterial && linen.sheen).toBe(1);
    const glass = buildSharedMaterial('glass-clear');
    expect(glass.transparent).toBe(true);
    expect(glass.opacity).toBeLessThan(0.5);
    expect(glass.depthWrite).toBe(false);
  });

  it('makes each shared material once', () => {
    expect(sharedMaterial('oak')).toBe(sharedMaterial('oak'));
  });

  it('dresses a textured entry with tiled maps and leaves its average colour', () => {
    const oak = buildSharedMaterial('oak');
    const texture = new Texture();
    dressSharedMaterial(oak, 'oak', { grain: texture, normal: texture, rough: texture });
    expect(oak.map).not.toBeNull();
    expect(oak.map?.repeat.x).toBeCloseTo(1 / 1.83);
    expect(oak.roughness).toBeCloseTo(0.9);
  });
});
