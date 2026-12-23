import { expect, it } from 'vitest';
import { BoxGeometry, InstancedMesh, Mesh, SkinnedMesh } from 'three';
import { throwsShadow } from './sunBody.ts';

it('gives each kind of thing one shadow material that no other kind is drawn with', () => {
  const box = new BoxGeometry();
  const bodies = [new SkinnedMesh(box), new SkinnedMesh(box)];
  const doors = [new InstancedMesh(box, undefined, 2), new InstancedMesh(box, undefined, 9)];
  const plain = new Mesh(box);
  for (const mesh of [...bodies, ...doors, plain]) {
    throwsShadow(mesh);
    expect(mesh.castShadow).toBe(true);
  }
  const [body, door] = [bodies[0]?.customDepthMaterial, doors[0]?.customDepthMaterial];
  expect(body).toBeDefined();
  expect(door).toBeDefined();
  expect(body).not.toBe(door);
  expect(bodies[1]?.customDepthMaterial).toBe(body);
  expect(doors[1]?.customDepthMaterial).toBe(door);
  expect(plain.customDepthMaterial).toBeUndefined();
});
