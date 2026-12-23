import { describe, expect, it } from 'vitest';
import { InstancedMesh, Matrix4, Object3D, Vector3 } from 'three';
import { layOut, OPEN_ENDED, shadedByNear } from './Lineside.tsx';
import { SHADOW_REACH, SUN, SUN_HALF_M } from './rideSun.ts';

/** The tallest crown's top, and half the widest crown with its side masses, metres. */
const TALLEST_M = 12;
const WIDEST_M = 3.2;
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
    for (let i = 0; i < shading; i += 1)
      expect(Math.abs(xOf(mesh, i))).toBeLessThanOrEqual(SHADOW_REACH);
    for (let i = shading; i < all; i += 1)
      expect(Math.abs(xOf(mesh, i))).toBeGreaterThan(SHADOW_REACH);
    expect(shading).toBeLessThan(all / 5);

    (mesh.onAfterShadow as () => void)();
    expect(mesh.count).toBe(all);
  });

  it('leaves out none that stands in the picture the sun takes', () => {
    /* A light looks at the middle the way any object looks at a point: along +z. */
    const light = new Object3D();
    light.lookAt(...SUN);
    light.updateMatrixWorld();
    const across = new Vector3();
    const up = new Vector3();
    const toSun = new Vector3();
    light.matrixWorld.extractBasis(across, up, toSun);
    let furthest = 0;
    for (const u of [-SUN_HALF_M, SUN_HALF_M]) {
      for (const v of [-SUN_HALF_M, SUN_HALF_M]) {
        for (const height of [-2, TALLEST_M]) {
          const at = across.clone().multiplyScalar(u).addScaledVector(up, v);
          at.addScaledVector(toSun, (height - at.y) / toSun.y);
          furthest = Math.max(furthest, Math.abs(at.x));
        }
      }
    }
    expect(furthest + WIDEST_M).toBeLessThan(SHADOW_REACH);
  });
});

describe('a length of rail or grass', () => {
  it('has its four long sides and no ends to show where two meet', () => {
    const normal = OPEN_ENDED.getAttribute('normal');
    const faced = [...(OPEN_ENDED.index?.array ?? [])].map((i) => normal.getX(i));
    expect(faced).toHaveLength(24);
    expect(faced.every((along) => along === 0)).toBe(true);
  });
});
