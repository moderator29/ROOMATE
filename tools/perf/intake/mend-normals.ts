/**
 * Mends the lost normals of a model already in the game (`vertices.ts`).
 *
 *   pnpm tsx tools/perf/intake/mend-normals.ts <file.glb>...
 *
 * Only the packed normals are written again. The triangles, the positions,
 * the pictures and every other byte of the file stay as they were, which
 * reading a model and writing it out again would not promise.
 */

import { readFileSync, writeFileSync } from 'node:fs';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { createIO } from './pipeline.ts';
import { brokenVertices, lostNormals } from './vertices.ts';

interface Packed {
  readonly buffer: number;
  byteOffset?: number;
  byteLength: number;
  readonly mode: string;
  readonly filter?: string;
  readonly byteStride: number;
  readonly count: number;
}
interface View {
  readonly buffer: number;
  byteOffset?: number;
  readonly extensions?: { readonly EXT_meshopt_compression?: Packed };
}
interface Gltf {
  readonly buffers: { byteLength: number }[];
  readonly bufferViews: View[];
  readonly accessors: {
    readonly bufferView: number;
    readonly componentType: number;
    readonly byteOffset?: number;
  }[];
  readonly meshes: {
    readonly primitives: { readonly attributes: Readonly<Record<string, number>> }[];
  }[];
}

const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const SHORT = 5122;

const padded = (bytes: Buffer, by: number): Buffer =>
  Buffer.concat([bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4, by)]);

const chunk = (kind: number, bytes: Buffer): Buffer => {
  const head = Buffer.alloc(8);
  head.writeUInt32LE(bytes.length, 0);
  head.writeUInt32LE(kind, 4);
  return Buffer.concat([head, bytes]);
};

async function mend(file: string): Promise<void> {
  const io = await createIO();
  const document = await io.read(file);
  const mended = lostNormals(document);
  const primitives = document
    .getRoot()
    .listMeshes()
    .flatMap((mesh) => mesh.listPrimitives());
  if (mended.length === 0) {
    console.log(`${file}: nothing to mend`);
    return;
  }

  const bytes = readFileSync(file);
  const jsonLength = bytes.readUInt32LE(12);
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + jsonLength)) as Gltf;
  let bin = bytes.subarray(20 + jsonLength + 8);
  const written = gltf.meshes.flatMap((mesh) => mesh.primitives);
  if (written.length !== primitives.length) throw new Error(`${file}: shapes do not line up`);

  for (const [i, primitive] of primitives.entries()) {
    const mine = mended.filter((one) => one.primitive === primitive);
    if (mine.length === 0) continue;
    const accessor = gltf.accessors[written[i]?.attributes['NORMAL'] ?? -1];
    const packed =
      gltf.bufferViews[accessor?.bufferView ?? -1]?.extensions?.EXT_meshopt_compression;
    if (accessor?.componentType !== SHORT || packed === undefined || packed.filter !== undefined)
      throw new Error(`${file}: its normals are packed in a way this does not know`);

    const from = packed.byteOffset ?? 0;
    const plain = new Uint8Array(packed.count * packed.byteStride);
    MeshoptDecoder.decodeGltfBuffer(
      plain,
      packed.count,
      packed.byteStride,
      bin.subarray(from, from + packed.byteLength),
      packed.mode,
    );
    const view = new DataView(plain.buffer);
    for (const { vertex, normal } of mine)
      normal.forEach((value, axis) => {
        const at = vertex * packed.byteStride + (accessor.byteOffset ?? 0) + axis * 2;
        view.setInt16(at, Math.round(value * 32767), true);
      });
    /* Packed the way it was: the length said is the true one, and what follows starts on a fourth byte. */
    const repacked = Buffer.from(
      MeshoptEncoder.encodeGltfBuffer(plain, packed.count, packed.byteStride, packed.mode),
    );
    if (repacked[0] !== bin[from]) throw new Error(`${file}: packed by another version`);
    const again = padded(repacked, 0);
    const end = from + packed.byteLength + ((4 - (packed.byteLength % 4)) % 4);
    const moved = again.length - (end - from);
    bin = Buffer.concat([bin.subarray(0, from), again, bin.subarray(end)]);
    for (const one of gltf.bufferViews) {
      const place = one.extensions?.EXT_meshopt_compression ?? one;
      if (place.buffer === packed.buffer && (place.byteOffset ?? 0) > from)
        place.byteOffset = (place.byteOffset ?? 0) + moved;
    }
    packed.byteLength = repacked.length;
  }
  const store = gltf.buffers[0];
  if (store !== undefined) store.byteLength = bin.length;

  const body = Buffer.concat([
    chunk(JSON_CHUNK, padded(Buffer.from(JSON.stringify(gltf)), 0x20)),
    chunk(BIN_CHUNK, padded(bin, 0)),
  ]);
  const head = Buffer.from(bytes.subarray(0, 12));
  head.writeUInt32LE(12 + body.length, 8);
  const out = Buffer.concat([head, body]);
  const left = brokenVertices(await io.readBinary(out));
  if (left.length > 0) throw new Error(`${file}: still broken: ${left.join(', ')}`);
  writeFileSync(file, out);
  console.log(
    `${file}: ${mended.map(({ vertex, normal }) => `${String(vertex)} -> ${normal.map((n) => n.toFixed(2)).join(' ')}`).join('; ')} (${String(bytes.length)} to ${String(out.length)} bytes)`,
  );
}

await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
for (const file of process.argv.slice(2)) await mend(file);
