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

  /*
   * Counted by `tools/garments/mark.ts`. The glasses are the frame and the
   * lenses and never the eyes behind them: with the Student's eyes taken too
   * his list was 1,112, and with only his frame it was 799.
   */
  it('marks each flatmate glasses, the frame and the lenses and not the eyes', () => {
    expect(count(meshPart('student', 'eyewear'))).toBe(1016);
    expect(count(meshPart('bosslady', 'eyewear'))).toBe(1016);
    expect(count(meshPart('billpayer', 'eyewear'))).toBe(811);
    expect(count(meshPart('freeloader', 'eyewear'))).toBe(608);
    expect(count(meshPart('gymbro', 'eyewear'))).toBe(605);
    expect(count(meshPart('landlord', 'eyewear'))).toBe(634);
    expect(count(meshPart('boss', 'eyewear'))).toBe(698);
  });

  it('marks the shoes of every flatmate who wears them', () => {
    expect(count(meshPart('student', 'shoes'))).toBe(1074);
    for (const id of ['billpayer', 'freeloader', 'bosslady', 'cryptodegen', 'nightowl', 'gymbro'])
      expect(count(meshPart(id, 'shoes')), id).toBeGreaterThan(500);
  });

  it('has only ones and noughts in a list', () => {
    const list = meshPart('student', 'shoes');
    expect(list?.every((on) => on === 0 || on === 1)).toBe(true);
  });

  it('answers undefined for a raccoon who wears none in his mesh, and for nobody', () => {
    expect(meshPart('boss', 'shoes')).toBeUndefined();
    expect(meshPart('cryptodegen', 'eyewear')).toBeUndefined();
    expect(meshPart('nobody', 'eyewear')).toBeUndefined();
  });
});
