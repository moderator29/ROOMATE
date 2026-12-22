import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { getCharacter, type CharacterId } from './characters.js';
import { MESH_PARTS, meshPart } from './meshParts.js';

/** Triangles in a model's body mesh, read from the file's own header: no decoding needed. */
function trianglesIn(model: string): number {
  const bytes = readFileSync(
    resolve(import.meta.dirname, '../../../apps/client/public', `.${model}`),
  );
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.subarray(20, 20 + jsonLength).toString('utf8')) as {
    meshes: { primitives: { indices: number }[] }[];
    accessors: { count: number }[];
  };
  const counts = gltf.meshes.flatMap((mesh) =>
    mesh.primitives.map((primitive) => (gltf.accessors[primitive.indices]?.count ?? 0) / 3),
  );
  return Math.max(...counts);
}

const count = (list: Uint8Array | undefined): number =>
  list === undefined ? -1 : list.reduce((sum, on) => sum + on, 0);

describe('what a model wears as part of its mesh', () => {
  it('holds a list for every triangle of the model it was made from', () => {
    for (const [id, parts] of Object.entries(MESH_PARTS)) {
      const model = getCharacter(id as CharacterId).model;
      expect(model, id).not.toBeNull();
      if (model === null) continue;
      expect(parts.triangles, id).toBe(trianglesIn(model));
      for (const part of ['shoes', 'eyewear'] as const) {
        const list = meshPart(id, part);
        if (list !== undefined) expect(list.length, `${id} ${part}`).toBe(parts.triangles);
      }
    }
  });

  it("marks the Student's glasses and his trainers", () => {
    expect(count(meshPart('student', 'eyewear'))).toBe(1016);
    expect(count(meshPart('student', 'shoes'))).toBe(1162);
  });

  it('has only ones and noughts in a list', () => {
    const list = meshPart('student', 'shoes');
    expect(list?.every((on) => on === 0 || on === 1)).toBe(true);
  });

  it('answers undefined for a raccoon who wears none in his mesh, and for nobody', () => {
    expect(meshPart('boss', 'shoes')).toBeUndefined();
    expect(meshPart('nobody', 'eyewear')).toBeUndefined();
  });
});
