/**
 * A furniture model with the loose things on it taken off.
 *
 *   pnpm tsx tools/props/without-loose-parts.ts rm-sofa-boucle-cream rm-sofa-boucle-open 0.45
 *
 * The boucle sofa came with four scatter cushions modelled into it, which
 * fill half of a seat cut for a raccoon: he perched in front of them. They
 * are separate shells in every level of the file, so they come off without
 * touching the sofa itself: a shell that starts above this share of the
 * model's height is standing on it, not part of it.
 */

import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Primitive } from '@gltf-transform/core';
import { dequantize, prune } from '@gltf-transform/functions';
import { compress, createIO } from '../perf/intake/pipeline.ts';

const GALLERY = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../apps/client/public/assets/gallery',
);

/** Each triangle's shell, by the vertices they share a place with. */
function shellsOf(primitive: Primitive): { readonly of: (triangle: number) => number } {
  const position = primitive.getAttribute('POSITION');
  const indices = primitive.getIndices();
  if (position === null || indices === null) throw new Error('A shell needs indexed positions.');
  const parent = Array.from({ length: position.getCount() }, (_, i) => i);
  const root = (at: number): number => {
    let i = at;
    while (parent[i] !== undefined && parent[i] !== i) i = parent[i] ?? i;
    parent[at] = i;
    return i;
  };
  const first = new Map<string, number>();
  for (let i = 0; i < position.getCount(); i += 1) {
    const key = position
      .getElement(i, [0, 0, 0])
      .map((v) => v.toFixed(4))
      .join();
    const same = first.get(key);
    if (same === undefined) first.set(key, i);
    else parent[root(i)] = root(same);
  }
  for (let i = 0; i < indices.getCount(); i += 3) {
    const a = root(indices.getScalar(i));
    parent[root(indices.getScalar(i + 1))] = a;
    parent[root(indices.getScalar(i + 2))] = a;
  }
  return { of: (triangle) => root(indices.getScalar(triangle * 3)) };
}

/** Drops the shells standing on the model, and says how many went. */
function takeOff(primitive: Primitive, share: number): number {
  const position = primitive.getAttribute('POSITION');
  const indices = primitive.getIndices();
  if (position === null || indices === null) return 0;
  const shells = shellsOf(primitive);
  const foot = new Map<number, number>();
  let [low, high] = [Infinity, -Infinity];
  const triangles = indices.getCount() / 3;
  for (let t = 0; t < triangles; t += 1) {
    const shell = shells.of(t);
    for (let corner = 0; corner < 3; corner += 1) {
      const y = position.getElement(indices.getScalar(t * 3 + corner), [0, 0, 0])[1] ?? 0;
      foot.set(shell, Math.min(foot.get(shell) ?? Infinity, y));
      low = Math.min(low, y);
      high = Math.max(high, y);
    }
  }
  const loose = (shell: number): boolean => (foot.get(shell) ?? low) > low + share * (high - low);
  const kept: number[] = [];
  for (let t = 0; t < triangles; t += 1) {
    if (loose(shells.of(t))) continue;
    for (let corner = 0; corner < 3; corner += 1) kept.push(indices.getScalar(t * 3 + corner));
  }
  indices.setArray(new Uint32Array(kept));
  return [...foot.keys()].filter(loose).length;
}

const [from, to, share] = process.argv.slice(2);
if (from === undefined || to === undefined || share === undefined)
  throw new Error('without-loose-parts.ts <gallery id> <new id> <share of the height>');
const io = await createIO();
mkdirSync(join(GALLERY, to), { recursive: true });
for (const level of ['', '.lod1', '.lod2']) {
  const document = await io.read(join(GALLERY, from, `${from}${level}.glb`));
  await document.transform(dequantize());
  let off = 0;
  for (const mesh of document.getRoot().listMeshes())
    for (const primitive of mesh.listPrimitives()) off += takeOff(primitive, Number(share));
  await document.transform(prune());
  await compress(document);
  await io.write(join(GALLERY, to, `${to}${level}.glb`), document);
  console.log(`${to}${level}: ${String(off)} loose parts off`);
}
