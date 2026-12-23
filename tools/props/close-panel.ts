/**
 * Puts back the missing half of a flat side of a furniture model.
 *
 *   pnpm exec tsx tools/props/close-panel.ts rm-wardrobe-oak +y
 *
 * `missing-panels.ts` finds them. The half that is there is turned over
 * across its long edge, at every level, and painted as itself. Run once: a
 * side that is whole is refused.
 */

import { existsSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const [name, side] = process.argv.slice(2);
const axis = 'xyz'.indexOf(side?.[1] ?? '');
if (name === undefined || side === undefined || axis < 0)
  throw new Error('close-panel.ts <name> <+x|-x|+y|-y|+z|-z>');
const sign = side.startsWith('-') ? -1 : 1;

await MeshoptEncoder.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

for (const level of ['', '.lod1', '.lod2']) {
  const file = `apps/client/public/assets/gallery/${name}/${name}${level}.glb`;
  if (!existsSync(file)) continue;
  const doc = await io.read(file);
  const primitive = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  const index = primitive?.getIndices();
  const position = primitive?.getAttribute('POSITION');
  if (!primitive || !index || !position) throw new Error(`${file} has no mesh to mend.`);
  const at = (v: number): number[] => position.getElement(v, []);
  const old = [...(index.getArray() ?? [])];

  /* The biggest triangle lying flat on that side, facing out. */
  let half: readonly [corner: number, one: number, other: number] | null = null;
  let biggest = 0;
  let squarest = 1;
  const reach = Math.max(...old.map((v) => (at(v)[axis] ?? 0) * sign));
  for (let t = 0; t < old.length; t += 3) {
    const three = old.slice(t, t + 3);
    if (three.some((v) => (at(v)[axis] ?? 0) * sign < reach - 0.06)) continue;
    for (let k = 0; k < 3; k += 1) {
      const [a = 0, b = 0, c = 0] = [three[k], three[(k + 1) % 3], three[(k + 2) % 3]];
      const [A, B, C] = [at(a), at(b), at(c)];
      const e = A.map((v, i) => (B[i] ?? 0) - v);
      const f = A.map((v, i) => (C[i] ?? 0) - v);
      const dot =
        e.reduce((sum, v, i) => sum + v * (f[i] ?? 0), 0) / (Math.hypot(...e) * Math.hypot(...f));
      const [i, j] = [(axis + 1) % 3, (axis + 2) % 3];
      const out = ((e[i] ?? 0) * (f[j] ?? 0) - (e[j] ?? 0) * (f[i] ?? 0)) * sign;
      /* Of one triangle's corners the squarest: a long thin half has a sharp one nearly square. */
      if (Math.abs(dot) > 0.12 || out < biggest * 0.999) continue;
      if (out < biggest * 1.001 && Math.abs(dot) >= squarest) continue;
      biggest = out;
      squarest = Math.abs(dot);
      half = [a, b, c];
    }
  }
  if (half === null) throw new Error(`${file}: no half of a panel on ${side}.`);
  const [corner, one, other] = half;
  const fourth = at(one).map((v, i) => v + (at(other)[i] ?? 0) - (at(corner)[i] ?? 0));
  const whole = old.some(
    (v) =>
      Math.hypot(...at(v).map((q, i) => q - (fourth[i] ?? 0))) < 0.03 &&
      old.some(
        (_, t) =>
          t % 3 === 0 &&
          old.slice(t, t + 3).includes(v) &&
          old.slice(t, t + 3).includes(one) &&
          old.slice(t, t + 3).includes(other),
      ),
  );
  if (whole) {
    console.log(`${file}: already whole`);
    continue;
  }

  const count = position.getCount();
  for (const attribute of primitive.listAttributes()) {
    const source = attribute.getArray();
    if (source === null) continue;
    const size = attribute.getElementSize();
    const grown = new (source.constructor as Int16ArrayConstructor)((count + 1) * size);
    grown.set(source);
    for (let k = 0; k < size; k += 1) {
      const [a = 0, b = 0, c = 0] = [corner, one, other].map((v) => source[v * size + k]);
      grown[count * size + k] =
        attribute === position ? Math.max(-32767, Math.min(32767, b + c - a)) : a;
    }
    attribute.setArray(grown);
  }
  /* Turned over, so the way round it is kept. */
  index.setArray(Uint16Array.from([...old, one, count, other]));
  await io.write(file, doc);
  console.log(`${file}: ${String(old.length / 3)} to ${String(old.length / 3 + 1)} triangles`);
}
