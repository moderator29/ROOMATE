import { describe, expect, it } from 'vitest';
import { BatchedMesh, BoxGeometry, MeshStandardMaterial } from 'three';
import { gathered, SHADOW_ONLY_LAYER, type Batch } from './MergeLocal.tsx';

const strip = (material: MeshStandardMaterial, x: number, over: Partial<Batch> = {}): Batch => ({
  material,
  geometry: new BoxGeometry(1, 1, 1).toNonIndexed().translate(x, 0, 0),
  castShadow: false,
  receiveShadow: true,
  layer: 0,
  thin: false,
  ...over,
});

describe('the fixed parts of a long place', () => {
  it('draw once for each look, however many strips it runs through', () => {
    const steel = new MeshStandardMaterial();
    const paint = new MeshStandardMaterial();
    const drawn = gathered([
      ...[0, 40, 80, 120].map((x) => strip(steel, x)),
      strip(steel, 0, { thin: true }),
      strip(steel, 40, { thin: true }),
      strip(paint, 0),
      strip(paint, 0, { layer: SHADOW_ONLY_LAYER, castShadow: true }),
    ]);
    expect(drawn.map(({ strips }) => strips.length)).toEqual([4, 2, 1, 1]);
    expect(drawn[0]?.mesh).toBeInstanceOf(BatchedMesh);
    expect(drawn[2]?.mesh).not.toBeInstanceOf(BatchedMesh);
    expect(drawn[3]?.mesh.layers.mask).toBe(1 << SHADOW_ONLY_LAYER);
    expect(drawn[3]?.mesh.castShadow).toBe(true);
  });

  it('keeps every triangle, and each strip its own place to be culled by', () => {
    const steel = new MeshStandardMaterial();
    const [one] = gathered([0, 40, 80].map((x) => strip(steel, x)));
    if (!(one?.mesh instanceof BatchedMesh)) throw new Error('not gathered');
    expect(one.mesh.geometry.getAttribute('position').count).toBe(3 * 36);
    expect(one.strips.map(({ geometry }) => geometry.boundingSphere?.center.x)).toEqual([
      0, 40, 80,
    ]);
  });
});
