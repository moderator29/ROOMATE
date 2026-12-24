/** A GLB as its description and its stored bytes, taken apart and put together with every block kept as it is. */

interface Slice {
  buffer: number;
  byteOffset?: number;
  byteLength: number;
}
export interface View extends Slice {
  readonly extensions?: { readonly EXT_meshopt_compression?: Slice };
}
export interface Described {
  readonly buffers: { byteLength: number }[];
  bufferViews: View[];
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

/** Where a view's bytes really lie: packed, they are the extension's. */
const stored = (view: View): Slice => view.extensions?.EXT_meshopt_compression ?? view;

export interface Opened<G extends Described> {
  readonly gltf: G;
  /** Each view's bytes as stored, packed or not. */
  readonly bytes: Map<View, Uint8Array>;
}

export function openGlb<G extends Described>(glb: Buffer): Opened<G> {
  const jsonLength = glb.readUInt32LE(HEADER);
  const binAt = HEADER + CHUNK + jsonLength;
  if (glb.readUInt32LE(binAt + 4) !== BIN_CHUNK) throw new Error('No stored data in this file.');
  const gltf = JSON.parse(glb.toString('utf8', HEADER + CHUNK, binAt)) as G;
  const bin = glb.subarray(binAt + CHUNK, binAt + CHUNK + glb.readUInt32LE(binAt));
  const bytes = new Map<View, Uint8Array>();
  for (const view of gltf.bufferViews) {
    const { buffer, byteOffset = 0, byteLength } = stored(view);
    if (buffer === 0) bytes.set(view, bin.subarray(byteOffset, byteOffset + byteLength));
  }
  return { gltf, bytes };
}

/** The file again, its blocks in the order they lay in it and any new ones after. */
export function closeGlb<G extends Described>({ gltf, bytes }: Opened<G>): Buffer {
  const [store] = gltf.buffers;
  if (store === undefined) throw new Error('No stored data in this file.');
  const views = gltf.bufferViews
    .filter((view) => bytes.has(view))
    .sort((a, b) => (stored(a).byteOffset ?? 0) - (stored(b).byteOffset ?? 0));
  const parts: Buffer[] = [];
  let at = 0;
  for (const view of views) {
    const block = Buffer.from(bytes.get(view) ?? []);
    parts.push(block, Buffer.alloc(pad(block.length)));
    const slice = stored(view);
    slice.byteOffset = at;
    slice.byteLength = block.length;
    at += block.length + pad(block.length);
  }
  store.byteLength = at;
  const body = Buffer.concat([
    chunk(JSON_CHUNK, Buffer.from(JSON.stringify(gltf)), 0x20),
    chunk(BIN_CHUNK, Buffer.concat(parts), 0),
  ]);
  const head = Buffer.alloc(HEADER);
  head.write('glTF', 0, 'latin1');
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(HEADER + body.length, 8);
  return Buffer.concat([head, body]);
}
