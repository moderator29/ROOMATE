import { describe, expect, it } from 'vitest';
import {
  Bone,
  BufferAttribute,
  BufferGeometry,
  Skeleton,
  SkinnedMesh,
  Uint16BufferAttribute,
  Vector3,
} from 'three';
import { posedBox, posedPoints } from './posedPoints.ts';

function bentMesh(): SkinnedMesh {
  const geometry = new BufferGeometry();
  const points = [0, 0, 0, 0.2, 1, 0.1, -0.3, 1.8, 0.4, 0, 2, 0];
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(points), 3));
  geometry.setAttribute(
    'skinIndex',
    new Uint16BufferAttribute([0, 0, 0, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0], 4),
  );
  geometry.setAttribute(
    'skinWeight',
    new BufferAttribute(
      new Float32Array([1, 0, 0, 0, 0.6, 0.4, 0, 0, 0.7, 0.3, 0, 0, 1, 0, 0, 0]),
      4,
    ),
  );
  const hip = new Bone();
  const knee = new Bone();
  knee.position.y = 1;
  hip.add(knee);
  const mesh = new SkinnedMesh(geometry);
  mesh.add(hip);
  mesh.updateMatrixWorld(true);
  mesh.bind(new Skeleton([hip, knee]));
  knee.rotation.set(0.7, 0.2, -0.4);
  hip.position.set(0.1, 0.3, 0);
  mesh.updateMatrixWorld(true);
  return mesh;
}

describe('a posed body measured in one go', () => {
  it('stands every vertex where three stands it', () => {
    const mesh = bentMesh();
    const points = posedPoints(mesh);
    const want = new Vector3();
    for (let i = 0; i < 4; i += 1) {
      mesh.getVertexPosition(i, want);
      expect(points[i * 3]).toBeCloseTo(want.x, 5);
      expect(points[i * 3 + 1]).toBeCloseTo(want.y, 5);
      expect(points[i * 3 + 2]).toBeCloseTo(want.z, 5);
    }
  });

  it('gives the box three gives', () => {
    const mesh = bentMesh();
    const box = posedBox(mesh).clone();
    mesh.computeBoundingBox();
    expect(box.min.distanceTo(mesh.boundingBox?.min ?? new Vector3(9, 9, 9))).toBeLessThan(1e-5);
    expect(box.max.distanceTo(mesh.boundingBox?.max ?? new Vector3(9, 9, 9))).toBeLessThan(1e-5);
  });
});
