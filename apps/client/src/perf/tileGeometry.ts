/**
 * Cuts one merged geometry into square tiles, so what is off screen, or out
 * of the sun's shadow map, is not drawn.
 *
 * A district's towers and roads are each merged into one buffer per
 * material: few draw calls, but one bounding sphere round the whole city, so
 * every triangle went through the vertex shader twice a frame (picture and
 * shadow map) wherever the camera looked. Each tile has its own sphere.
 *
 * On the way through, corners that are the same in every attribute become
 * one, normals are packed into bytes, and a UV that is zero everywhere is
 * left out (an attribute that is absent reads as zero in the shader).
 */

import { BufferAttribute, BufferGeometry } from 'three';

/** Where in the grid a tile was cut from, in its `userData`: two cuts of one place share it. */
export const TILE_KEY = 'roomateTile';

/** Tile numbers are kept under this either side of the origin. */
const SPAN = 4096;

export interface Channel {
  readonly name: string;
  readonly size: number;
  readonly data: Float32Array;
}

/** Three floats a corner or fewer, as every builder here writes them. */
export function channelsOf(source: BufferGeometry): readonly Channel[] {
  return Object.entries(source.attributes).map(([name, attribute]) => {
    if (!(attribute.array instanceof Float32Array) || !(attribute instanceof BufferAttribute))
      throw new Error(`tileGeometry: "${name}" is not a plain float attribute.`);
    return { name, size: attribute.itemSize, data: attribute.array };
  });
}

/** An attribute as it is drawn: a normal in four signed bytes, anything else as it was. */
export function packed(name: string, size: number, data: Float32Array): BufferAttribute {
  if (name !== 'normal') return new BufferAttribute(data, size);
  const bytes = new Int8Array((data.length / 3) * 4);
  for (let i = 0, o = 0; i < data.length; i += 3, o += 4) {
    bytes[o] = Math.round((data[i] ?? 0) * 127);
    bytes[o + 1] = Math.round((data[i + 1] ?? 0) * 127);
    bytes[o + 2] = Math.round((data[i + 2] ?? 0) * 127);
  }
  return new BufferAttribute(bytes, 4, true);
}

/** Every corner as one run of words, so two corners compare in a flat loop. */
function recordsOf(channels: readonly Channel[], corners: number) {
  const stride = channels.reduce((sum, { size }) => sum + size, 0);
  const words = new Uint32Array(corners * stride);
  let offset = 0;
  for (const { size, data } of channels) {
    const bits = new Uint32Array(data.buffer, data.byteOffset, data.length);
    for (let i = 0; i < corners; i += 1)
      for (let k = 0; k < size; k += 1) words[i * stride + offset + k] = bits[i * size + k] ?? 0;
    offset += size;
  }
  return { words, stride };
}

/** For each corner, the first one that is the same in every attribute. */
export function firstOfEach(channels: readonly Channel[], corners: number): Uint32Array {
  const { words, stride } = recordsOf(channels, corners);
  const slots = 2 ** Math.ceil(Math.log2(corners * 2 + 2));
  const table = new Int32Array(slots).fill(-1);
  const first = new Uint32Array(corners);
  for (let i = 0; i < corners; i += 1) {
    const at = i * stride;
    let hash = 2166136261;
    for (let k = 0; k < stride; k += 1) hash = Math.imul(hash ^ (words[at + k] ?? 0), 16777619);
    /* Mixed once more: the low bits of round floats are all alike. */
    let slot = ((hash ^ (hash >>> 15)) >>> 0) & (slots - 1);
    for (;;) {
      const held = table[slot] ?? -1;
      if (held === -1) {
        table[slot] = i;
        first[i] = i;
        break;
      }
      const other = held * stride;
      let k = 0;
      while (k < stride && words[at + k] === words[other + k]) k += 1;
      if (k === stride) {
        first[i] = held;
        break;
      }
      slot = (slot + 1) & (slots - 1);
    }
  }
  return first;
}

/** The corners of one tile as a geometry of its own. `slotOf` is scratch, all zero in and out. */
function cut(
  channels: readonly Channel[],
  corners: readonly number[],
  slotOf: Uint32Array,
): BufferGeometry {
  const kept: number[] = [];
  const index = new Uint32Array(corners.length);
  for (let i = 0; i < corners.length; i += 1) {
    const corner = corners[i] ?? 0;
    let slot = slotOf[corner] ?? 0;
    if (slot === 0) {
      slot = kept.push(corner);
      slotOf[corner] = slot;
    }
    index[i] = slot - 1;
  }
  for (const corner of kept) slotOf[corner] = 0;

  const out = new BufferGeometry();
  for (const { name, size, data } of channels) {
    const own = new Float32Array(kept.length * size);
    for (let i = 0; i < kept.length; i += 1)
      for (let k = 0; k < size; k += 1) own[i * size + k] = data[(kept[i] ?? 0) * size + k] ?? 0;
    out.setAttribute(name, packed(name, size, own));
  }
  out.setIndex(new BufferAttribute(kept.length > 65_535 ? index : new Uint16Array(index), 1));
  out.computeBoundingSphere();
  out.computeBoundingBox();
  return out;
}

/**
 * `source` in tiles `tileM` metres across, by each triangle's middle. One
 * with fewer than `wholeUnder` triangles stays in one piece: a draw call
 * costs more than it would save. The source is disposed.
 */
export function tileGeometry(
  source: BufferGeometry,
  tileM: number,
  wholeUnder = 0,
): readonly BufferGeometry[] {
  /* Decided for the whole source, so every tile of it has the same attributes. */
  const channels = channelsOf(source).filter(
    ({ name, data }) => name !== 'uv' || data.some((value) => value !== 0),
  );
  const position = channels.find(({ name }) => name === 'position')?.data;
  if (position === undefined) return [];
  const vertices = position.length / 3;
  /* An indexed source has shared its corners already. */
  const index = source.index?.array ?? firstOfEach(channels, vertices);
  const whole = index.length / 3 < wholeUnder;
  const tiles = new Map<number, number[]>();
  for (let i = 0; i + 2 < index.length; i += 3) {
    const a = index[i] ?? 0;
    const b = index[i + 1] ?? 0;
    const c = index[i + 2] ?? 0;
    const x = ((position[a * 3] ?? 0) + (position[b * 3] ?? 0) + (position[c * 3] ?? 0)) / 3;
    const z =
      ((position[a * 3 + 2] ?? 0) + (position[b * 3 + 2] ?? 0) + (position[c * 3 + 2] ?? 0)) / 3;
    const key = whole
      ? 0
      : (Math.floor(x / tileM) + SPAN) * SPAN * 2 + Math.floor(z / tileM) + SPAN;
    const tile = tiles.get(key);
    if (tile === undefined) tiles.set(key, [a, b, c]);
    else tile.push(a, b, c);
  }
  source.dispose();
  const slotOf = new Uint32Array(vertices);
  return [...tiles.entries()].map(([key, corners]) => {
    const tile = cut(channels, corners, slotOf);
    tile.userData = { [TILE_KEY]: key };
    return tile;
  });
}
