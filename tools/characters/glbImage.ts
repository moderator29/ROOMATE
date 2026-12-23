/**
 * Puts a new picture in a GLB that holds one, and touches nothing else:
 * every other stored block (vertices, joints, weights, clips) is carried over
 * byte for byte, so a recoloured character is the same character.
 */

interface Slice {
  readonly buffer: number;
  byteOffset?: number;
  byteLength: number;
}
interface View extends Slice {
  readonly extensions?: { readonly EXT_meshopt_compression?: Slice };
}
interface Gltf {
  readonly buffers: { byteLength: number }[];
  readonly bufferViews: View[];
  readonly images?: { readonly bufferView?: number }[];
  readonly meshes?: { extras?: unknown }[];
}

const HEADER = 12;
const CHUNK = 8;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;
const pad = (n: number): number => (4 - (n % 4)) % 4;

function chunk(type: number, bytes: Buffer, fill: number): Buffer {
  const head = Buffer.alloc(CHUNK);
  head.writeUInt32LE(bytes.length + pad(bytes.length), 0);
  head.writeUInt32LE(type, 4);
  return Buffer.concat([head, bytes, Buffer.alloc(pad(bytes.length), fill)]);
}

/** With `extras`, its first mesh is given them as well: data beside the shape, not part of it. */
export function withImage(glb: Buffer, image: Uint8Array, extras?: object): Buffer {
  const jsonLength = glb.readUInt32LE(HEADER);
  const binAt = HEADER + CHUNK + jsonLength;
  if (glb.readUInt32LE(binAt + 4) !== BIN_CHUNK) throw new Error('No stored data in this file.');
  const gltf = JSON.parse(glb.toString('utf8', HEADER + CHUNK, binAt)) as Gltf;
  const bin = glb.subarray(binAt + CHUNK, binAt + CHUNK + glb.readUInt32LE(binAt));
  const [only, ...more] = gltf.images ?? [];
  const slot = only?.bufferView === undefined ? undefined : gltf.bufferViews[only.bufferView];
  const store = gltf.buffers[0];
  if (slot === undefined || store === undefined || more.length > 0)
    throw new Error('Expected one picture, stored inside the file.');

  /* Every stored block, in the order it lies in the file, the picture's own among them. */
  const blocks = gltf.bufferViews
    .map((view) => view.extensions?.EXT_meshopt_compression ?? view)
    .filter((block) => block.buffer === 0)
    .sort((a, b) => (a.byteOffset ?? 0) - (b.byteOffset ?? 0));
  const parts: Buffer[] = [];
  let at = 0;
  for (const block of blocks) {
    const from = block.byteOffset ?? 0;
    const bytes = block === slot ? Buffer.from(image) : bin.subarray(from, from + block.byteLength);
    parts.push(bytes, Buffer.alloc(pad(bytes.length)));
    block.byteOffset = at;
    block.byteLength = bytes.length;
    at += bytes.length + pad(bytes.length);
  }
  const [mesh] = gltf.meshes ?? [];
  if (extras !== undefined && mesh !== undefined) mesh.extras = extras;
  store.byteLength = at;
  const body = Buffer.concat([
    chunk(JSON_CHUNK, Buffer.from(JSON.stringify(gltf)), 0x20),
    chunk(BIN_CHUNK, Buffer.concat(parts), 0),
  ]);
  const head = Buffer.from(glb.subarray(0, HEADER));
  head.writeUInt32LE(HEADER + body.length, 8);
  return Buffer.concat([head, body]);
}
