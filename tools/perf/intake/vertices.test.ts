import { globSync } from 'node:fs';
import { join, relative } from 'node:path';
import { Document } from '@gltf-transform/core';
import { describe, expect, it } from 'vitest';
import { createIO, judgeLevel, measure } from './pipeline.ts';
import { brokenVertices, mendNormals } from './vertices.ts';

const PUBLIC = join(import.meta.dirname, '../../../apps/client/public');

/** One triangle lying on the floor, looking up, with the normals given. */
function triangle(normals: readonly number[]): Document {
  const document = new Document();
  const buffer = document.createBuffer();
  const vectors = (values: readonly number[]) =>
    document.createAccessor().setType('VEC3').setArray(new Float32Array(values)).setBuffer(buffer);
  const primitive = document
    .createPrimitive()
    .setAttribute('POSITION', vectors([0, 0, 0, 0, 0, 1, 1, 0, 0]))
    .setAttribute('NORMAL', vectors(normals));
  document.createMesh('leaf').addPrimitive(primitive);
  return document;
}

const LOST = [0, 1, 0, 0, 0, 0, 0, 1, 0];

describe("a model's vertices", () => {
  it('may not have a normal without a length, nor one that is not a number', () => {
    expect(brokenVertices(triangle([0, 1, 0, 0, 1, 0, 0, 1, 0]))).toEqual([]);
    expect(brokenVertices(triangle(LOST))).toEqual(['1 of leaf: NORMAL']);
    expect(brokenVertices(triangle([0, 1, 0, 0, NaN, 0, 0, 1, 0]))).toEqual(['1 of leaf: NORMAL']);
  });

  it('are mended from their own faces', () => {
    const document = triangle(LOST);
    mendNormals(document);
    const normals = document.getRoot().listMeshes()[0]?.listPrimitives()[0]?.getAttribute('NORMAL');
    expect(normals?.getElement(1, [])).toEqual([0, 1, 0]);
    expect(brokenVertices(document)).toEqual([]);
  });

  it('refuse the model at the intake when any is broken', () => {
    const measured = measure(triangle(LOST));
    const budget = { triangles: 9, textureSize: 512 } as Parameters<typeof judgeLevel>[2];
    expect(judgeLevel('lod0', measured, budget, 1).pass).toBe(true);
    expect(judgeLevel('lod0', measured, budget, 1, ['1 of leaf: NORMAL']).pass).toBe(false);
  });

  it('are whole in every model the game ships', { timeout: 240_000 }, async () => {
    const io = await createIO();
    const files = globSync(join(PUBLIC, '**/*.glb'));
    expect(files.length).toBeGreaterThan(700);
    const broken: string[] = [];
    for (const file of files)
      for (const fault of brokenVertices(await io.read(file)))
        broken.push(`${relative(PUBLIC, file)}: ${fault}`);
    expect(broken).toEqual([]);
  });
});
