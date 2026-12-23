/**
 * The sink unit's side panel, whole.
 *
 *   pnpm exec tsx tools/props/close-sink-side.ts
 *
 * The model came with one of the two triangles of its +x side missing. The
 * next unit hides that until the camera clears it, and then a player saw
 * through the cabinet to the floor. The panel's fourth corner is put back at
 * every level, where the other side has it, painted from the same strip of
 * the map. A side already whole is left alone.
 */

import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO, type Accessor } from '@gltf-transform/core';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';

const HERE = 'apps/client/public/assets/gallery/rm-sink-unit-dark/rm-sink-unit-dark';
/** How near a corner must be to where it is looked for, in the mesh's own units (it is 2 tall). */
const NEAR = 0.05;
/** The panel's corners on the +x side: low back, high back, low front, and the missing one, high front. */
const X = 0.57;
const CORNERS = [
  [X, -1, -0.5],
  [X, 0.32, -0.5],
  [X, -1, 0.47],
] as const;

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
  'meshopt.decoder': MeshoptDecoder,
  'meshopt.encoder': MeshoptEncoder,
});

const read = (from: Accessor, at: number): number[] => from.getElement(at, []);

for (const level of ['', '.lod1', '.lod2']) {
  const file = `${HERE}${level}.glb`;
  const doc = await io.read(file);
  const primitive = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  const index = primitive?.getIndices();
  const position = primitive?.getAttribute('POSITION');
  const uv = primitive?.getAttribute('TEXCOORD_0');
  if (!primitive || !index || !position || !uv) throw new Error(`${file} is not the sink.`);

  /* The one triangle the side has. */
  const old = [...(index.getArray() ?? [])];
  const on = (v: number, corner: readonly number[]): boolean =>
    read(position, v).every((value, axis) => Math.abs(value - (corner[axis] ?? 0)) < NEAR);
  const sides: number[][] = [];
  for (let t = 0; t < old.length; t += 3) {
    const three = old.slice(t, t + 3);
    if (
      three.every(
        (v) => read(position, v)[0] !== undefined && (read(position, v)[0] ?? 0) > X - NEAR,
      )
    )
      sides.push(three);
  }
  const half = sides.filter((three) => CORNERS.every((corner) => three.some((v) => on(v, corner))));
  const [low, high, front] = CORNERS.map((corner) => half[0]?.find((v) => on(v, corner)));
  if (half.length !== 1 || low === undefined || high === undefined || front === undefined)
    throw new Error(`${file}: ${String(half.length)} halves of a side.`);

  const count = position.getCount();
  if (
    sides.some((three) => three.includes(high) && three.includes(front) && !three.includes(low))
  ) {
    console.log(`${file}: already whole`);
    continue;
  }
  /* Square to the other three, in place and on the map. */
  for (const attribute of primitive.listAttributes()) {
    const source = attribute.getArray();
    if (source === null) continue;
    const size = attribute.getElementSize();
    const grown = new (source.constructor as Int16ArrayConstructor)((count + 1) * size);
    grown.set(source);
    const own = (v: number): number[] => Array.from(source.slice(v * size, (v + 1) * size));
    const [a, b, c] = [own(low), own(high), own(front)];
    const flat = attribute === position || attribute === uv;
    a.forEach((value, k) => {
      const most = attribute === uv ? 65535 : 32767;
      const fourth = flat ? (b[k] ?? 0) + (c[k] ?? 0) - value : value;
      grown[count * size + k] = Math.min(most, fourth);
    });
    attribute.setArray(grown);
  }
  index.setArray(Uint16Array.from([...old, high, count, front]));
  await io.write(file, doc);
  console.log(`${file}: ${String(old.length / 3)} to ${String(old.length / 3 + 1)} triangles`);
}
