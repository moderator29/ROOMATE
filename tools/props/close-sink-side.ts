/**
 * The sink unit, whole: its side panel, and a bowl that is not a black hole.
 *
 *   pnpm exec tsx tools/props/close-sink-side.ts
 *
 * The model came with one of the two triangles of its +x side missing. The
 * next unit hides that until the camera clears it, and then a player saw
 * through the cabinet to the floor. The panel's fourth corner is put back at
 * every level, where the other side has it, painted as the half that is there. A side already whole is left alone.
 *
 * And its steel is brushed, not polished. The file called it half to all
 * metal, which shows only what is round it, and in a lamplit kitchen that is
 * next to nothing: the bowl was a black hole in the worktop. The metal was
 * also all that made the pale cabinet look dark, so its doors and its top are
 * painted as the units beside it are.
 */

import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { NodeIO, type Accessor } from '@gltf-transform/core';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';

const HERE = 'apps/client/public/assets/gallery/rm-sink-unit-dark/rm-sink-unit-dark';
/** What is left of the metal the file asks for. */
const METAL = 0.15;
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

type Rgb = readonly [number, number, number];
/** The doors and the worktop of the kitchen run this unit stands in. */
const DOORS: Rgb = [52, 55, 46];
const TOP: Rgb = [201, 170, 122];

/** Which part of the unit a triangle's middle is on, in the mesh's own units; null for the bowl and the tap. */
function partAt([x = 0, y = 0, z = 0]: readonly number[]): Rgb | null {
  const inBowl = Math.abs(x) < 0.35 && z > -0.36 && z < 0.36 && y > -0.2;
  if (inBowl || y > 0.37) return null;
  return y > 0.29 ? TOP : DOORS;
}

/** Each part in its colour, its own grain kept: what a texel was against its part's average. */
async function paint(
  image: Uint8Array,
  index: readonly number[],
  position: Accessor,
  uv: Accessor,
): Promise<Uint8Array> {
  const { data, info } = await sharp(image)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const of = new Map<number, Rgb>();
  for (let t = 0; t < index.length; t += 3) {
    const three = index.slice(t, t + 3);
    const middle = [0, 1, 2].map((k) =>
      three.reduce((sum, v) => sum + (read(position, v)[k] ?? 0) / 3, 0),
    );
    const part = partAt(middle);
    if (part === null) continue;
    const [a, b, c] = three.map((v) => {
      const [u = 0, w = 0] = read(uv, v);
      return [u * width, w * height] as const;
    });
    if (a === undefined || b === undefined || c === undefined) continue;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (Math.abs(area) < 1e-6) continue;
    const share = (p: typeof a, q: typeof a, x: number, y: number): number =>
      ((q[0] - p[0]) * (y - p[1]) - (x - p[0]) * (q[1] - p[1])) / area;
    const xs = [a[0], b[0], c[0]];
    const ys = [a[1], b[1], c[1]];
    /* A texel over the edge too, or a pale line shows along every seam. */
    const spare = 1.5 / Math.sqrt(Math.abs(area));
    for (let y = Math.floor(Math.min(...ys)) - 1; y <= Math.max(...ys) + 1; y += 1)
      for (let x = Math.floor(Math.min(...xs)) - 1; x <= Math.max(...xs) + 1; x += 1) {
        if (x < 0 || y < 0 || x >= width || y >= height) continue;
        const px = x + 0.5;
        const py = y + 0.5;
        if (
          share(a, b, px, py) > -spare &&
          share(b, c, px, py) > -spare &&
          share(c, a, px, py) > -spare
        )
          of.set(y * width + x, part);
      }
  }
  for (const part of [DOORS, TOP]) {
    const mine = [...of].filter(([, one]) => one === part).map(([at]) => at);
    [0, 1, 2].forEach((k) => {
      const mean = mine.reduce((sum, at) => sum + (data[at * 3 + k] ?? 0), 0) / mine.length;
      for (const at of mine)
        data[at * 3 + k] = Math.min(
          255,
          Math.round(((data[at * 3 + k] ?? 0) / mean) * part[k as 0]),
        );
    });
  }
  return sharp(data, { raw: { width, height, channels: 3 } })
    .webp({ quality: 88 })
    .toBuffer();
}

for (const level of ['', '.lod1', '.lod2']) {
  const file = `${HERE}${level}.glb`;
  const doc = await io.read(file);
  const primitive = doc.getRoot().listMeshes()[0]?.listPrimitives()[0];
  for (const material of doc.getRoot().listMaterials()) material.setMetallicFactor(METAL);
  const index = primitive?.getIndices();
  const position = primitive?.getAttribute('POSITION');
  const uv = primitive?.getAttribute('TEXCOORD_0');
  if (!primitive || !index || !position || !uv) throw new Error(`${file} is not the sink.`);

  const old = [...(index.getArray() ?? [])];
  const map = doc.getRoot().listMaterials()[0]?.getBaseColorTexture();
  const image = map?.getImage();
  if (map && image) map.setImage(await paint(image, old, position, uv)).setMimeType('image/webp');

  /* The one triangle the side has. */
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
    await io.write(file, doc);
    console.log(`${file}: already whole`);
    continue;
  }
  /* Square to the other three in place; on the map, the other half turned over. */
  for (const attribute of primitive.listAttributes()) {
    const source = attribute.getArray();
    if (source === null) continue;
    const size = attribute.getElementSize();
    const grown = new (source.constructor as Int16ArrayConstructor)((count + 1) * size);
    grown.set(source);
    const own = (v: number): number[] => Array.from(source.slice(v * size, (v + 1) * size));
    const [a, b, c] = [own(low), own(high), own(front)];
    a.forEach((value, k) => {
      grown[count * size + k] =
        attribute === position ? Math.min(32767, (b[k] ?? 0) + (c[k] ?? 0) - value) : value;
    });
    attribute.setArray(grown);
  }
  index.setArray(Uint16Array.from([...old, high, count, front]));
  await io.write(file, doc);
  console.log(`${file}: ${String(old.length / 3)} to ${String(old.length / 3 + 1)} triangles`);
}
