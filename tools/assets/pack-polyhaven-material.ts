/**
 * Fetch one Poly Haven texture set through the public API and pack it as a
 * review GLB for the Asset Gallery: a 1 m sphere standing on a slab, both
 * wearing the material at its real-world tiling, so a ground or wall surface
 * can be judged from the same four angles as a model.
 *
 *   NODE_USE_ENV_PROXY=1 pnpm tsx tools/assets/pack-polyhaven-material.ts <slug> <asset-id> [resolution]
 *
 * Output: assets/gallery/candidates/<asset-id>/<asset-id>.glb and facts.json.
 * Maps packed: base colour, OpenGL normal, and the AO/roughness/metal map.
 * Every Poly Haven asset is CC0 (https://polyhaven.com/license).
 */

import { createHash } from 'node:crypto';
import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { Document, NodeIO } from '@gltf-transform/core';
import sharp from 'sharp';

const USER_AGENT = 'roomate-asset-research/1.0';
const SLAB = 3;

type FileEntry = { url: string; md5: string; size: number };
type MapFiles = Record<string, Record<string, FileEntry>>;
type FilesResponse = Record<string, MapFiles | undefined>;
type InfoResponse = { name: string; dimensions?: number[]; authors: Record<string, string> };

async function json<T>(url: string): Promise<T> {
  const response = await fetch(url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${url}: HTTP ${response.status}`);
  return (await response.json()) as T;
}

async function map(files: FilesResponse, key: string, resolution: string): Promise<Buffer> {
  const entry = files[key]?.[resolution]?.['jpg'];
  if (entry === undefined) throw new Error(`no ${key} map at ${resolution}`);
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${response.status}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(bytes).digest('hex') !== entry.md5) {
    throw new Error(`${entry.url}: md5 mismatch`);
  }
  return sharp(bytes).webp({ quality: 82 }).toBuffer();
}

type Geometry = { position: number[]; normal: number[]; uv: number[]; index: number[] };

/** A UV sphere of radius 0.5 resting on y = 0; `tiles` is UV repeats per metre. */
function sphere(tiles: number): Geometry {
  const g: Geometry = { position: [], normal: [], uv: [], index: [] };
  const rings = 32;
  const segments = 64;
  for (let r = 0; r <= rings; r += 1) {
    const phi = (r / rings) * Math.PI;
    for (let s = 0; s <= segments; s += 1) {
      const theta = (s / segments) * Math.PI * 2;
      const x = Math.sin(phi) * Math.cos(theta);
      const y = Math.cos(phi);
      const z = Math.sin(phi) * Math.sin(theta);
      g.position.push(x * 0.5, y * 0.5 + 0.5, z * 0.5);
      g.normal.push(x, y, z);
      g.uv.push((s / segments) * Math.PI * tiles, (r / rings) * (Math.PI / 2) * tiles);
    }
  }
  const row = segments + 1;
  for (let r = 0; r < rings; r += 1) {
    for (let s = 0; s < segments; s += 1) {
      const a = r * row + s;
      g.index.push(a, a + 1, a + row, a + 1, a + row + 1, a + row);
    }
  }
  return g;
}

function slab(tiles: number): Geometry {
  const h = SLAB / 2;
  const t = SLAB * tiles;
  return {
    position: [-h, 0, -h, h, 0, -h, h, 0, h, -h, 0, h],
    normal: [0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0],
    uv: [0, 0, t, 0, t, t, 0, t],
    index: [0, 2, 1, 0, 3, 2],
  };
}

async function main(): Promise<void> {
  const [slug, id, resolution = '1k'] = process.argv.slice(2);
  if (slug === undefined || id === undefined) {
    console.error('Usage: tsx tools/assets/pack-polyhaven-material.ts <slug> <asset-id> [1k|2k]');
    process.exit(1);
  }
  const info = await json<InfoResponse>(`https://api.polyhaven.com/info/${slug}`);
  const files = await json<FilesResponse>(`https://api.polyhaven.com/files/${slug}`);
  const metres = (info.dimensions?.[0] ?? 2000) / 1000;

  const doc = new Document();
  const buffer = doc.createBuffer();
  const texture = (name: string, image: Buffer) =>
    doc.createTexture(name).setImage(image).setMimeType('image/webp');
  const arm = texture(`${slug}_arm`, await map(files, 'arm', resolution));
  const material = doc
    .createMaterial(info.name)
    .setBaseColorTexture(texture(`${slug}_diff`, await map(files, 'Diffuse', resolution)))
    .setNormalTexture(texture(`${slug}_nor_gl`, await map(files, 'nor_gl', resolution)))
    .setOcclusionTexture(arm)
    .setMetallicRoughnessTexture(arm);

  const scene = doc.createScene(id);
  let triangles = 0;
  for (const [name, g] of [
    ['slab', slab(1 / metres)],
    ['sphere', sphere(1 / metres)],
  ] as const) {
    const accessor = (type: 'VEC3' | 'VEC2', data: number[]) =>
      doc.createAccessor().setType(type).setArray(new Float32Array(data)).setBuffer(buffer);
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', g.position))
      .setAttribute('NORMAL', accessor('VEC3', g.normal))
      .setAttribute('TEXCOORD_0', accessor('VEC2', g.uv))
      .setIndices(
        doc.createAccessor().setType('SCALAR').setArray(new Uint16Array(g.index)).setBuffer(buffer),
      )
      .setMaterial(material);
    scene.addChild(doc.createNode(name).setMesh(doc.createMesh(name).addPrimitive(primitive)));
    triangles += g.index.length / 3;
  }

  const outDir = join('assets', 'gallery', 'candidates', id);
  mkdirSync(outDir, { recursive: true });
  const file = join(outDir, `${id}.glb`);
  writeFileSync(file, await new NodeIO().writeBinary(doc));
  const facts = {
    id,
    file,
    bytes: statSync(file).size,
    kind: 'material',
    source: slug,
    creator: Object.keys(info.authors).join(', '),
    tileMetres: metres,
    previewTriangles: triangles,
    maps: ['base colour', 'normal (OpenGL)', 'AO + roughness + metal'],
    resolution,
  };
  writeFileSync(join(outDir, 'facts.json'), `${JSON.stringify(facts, null, 2)}\n`);
  console.log(`${id}: ${info.name}, tile ${metres} m, ${(facts.bytes / 1_048_576).toFixed(2)} MB`);
}

await main();
