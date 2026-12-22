/**
 * A piece's own materials are the ones on its meshes, however often they are
 * asked for. React's development build runs a memo twice and keeps the
 * first answer; swapped twice, the pictures and the kettle of the flat could
 * not be cleared from in front of the lens (22 December).
 */

import { describe, expect, it } from 'vitest';
import { Group, Mesh, MeshStandardMaterial } from 'three';
import { ownMaterials } from './FurnitureModel.tsx';

describe("a piece's own materials", () => {
  it('are on the mesh after a second ask', () => {
    const shared = new MeshStandardMaterial();
    const mesh = new Mesh(undefined, shared);
    const root = new Group().add(mesh);
    const first = ownMaterials(root);
    ownMaterials(root);
    expect(first[0]?.material).toBe(mesh.material);
    expect(mesh.material).not.toBe(shared);
  });
});
