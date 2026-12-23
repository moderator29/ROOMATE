import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Vector3 } from 'three';
import { layOut, shadedByNear } from './Lineside.tsx';

const TREE = { x: 0, y: 0, z: 20, sx: 3, sy: 3, sz: 3 } as const;

function xOf(mesh: InstancedMesh, i: number): number {
  const at = new Matrix4();
  mesh.getMatrixAt(i, at);
  return new Vector3().setFromMatrixPosition(at).x;
}

describe('the trees along the line', () => {
  it('shows the sun only those near enough to shade something, and him all of them', () => {
    const mesh = new InstancedMesh(undefined, undefined, 400);
    shadedByNear(mesh);
    layOut(mesh, [TREE], 20, 7, () => false);
    const all = mesh.count;
    expect(all).toBeGreaterThan(85);

    (mesh.onBeforeShadow as () => void)();
    const shading = mesh.count;
    for (let i = 0; i < shading; i += 1) expect(Math.abs(xOf(mesh, i))).toBeLessThanOrEqual(135);
    for (let i = shading; i < all; i += 1) expect(Math.abs(xOf(mesh, i))).toBeGreaterThan(135);
    expect(shading).toBeLessThan(all / 5);

    (mesh.onAfterShadow as () => void)();
    expect(mesh.count).toBe(all);
  });
});
