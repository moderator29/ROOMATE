/**
 * The refine pass for props made from open-library models.
 *
 * For each piece: download (Poly Haven's API with md5 checks; Sketchfab only
 * after its licence gate passes on the model's own record), keep the named
 * variant, recolour its materials into the palette (`tint`), scale it to its
 * real height and set it down at its place. Then the pieces and any parts we
 * model are joined into one file, set on a floor-centre pivot, and written as
 * a gallery candidate with a LICENCE.md that names every source.
 *
 * Downloads are cached in `tools/props/.cache/` (not committed), one folder
 * per download.
 */

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { Document, getBounds, type Node, type Texture } from '@gltf-transform/core';
import {
  clearNodeParent,
  clearNodeTransform,
  dedup,
  mergeDocuments,
  prune,
  textureCompress,
} from '@gltf-transform/functions';
import sharp from 'sharp';
import { gltfIO } from '../assets/glb-facts.ts';
import { CANDIDATES_DIR, repoFile, today } from '../assets/register-file.ts';
import { downloadGlb, getModel } from '../sketchfab/api.ts';
import { authorName, licenceGate, modelPage } from '../sketchfab/licence.ts';
import { buildGlb } from './build.ts';
import { SWATCHES, type SwatchId } from './palette.ts';
import { CACHE } from './surfaces.ts';
import { galleryId, type KitSourced, type SourcePiece } from './kit/types.ts';
import type { Vec3 } from './mesh.ts';

const USER_AGENT = 'roomate-asset-research/1.0';

/** Where a piece came from, for LICENCE.md, the register and ASSETS.csv. */
export interface PieceSource {
  readonly site: 'Poly Haven' | 'Sketchfab';
  readonly url: string;
  readonly title: string;
  readonly creator: string;
  readonly licence: 'CC0 1.0' | 'CC BY 4.0';
  readonly licenceUrl: string;
  readonly credit: string | null;
}

/** Written beside the candidate as `kit.json`; the register step reads it. */
export interface SourcedRecord {
  readonly id: string;
  readonly pieces: readonly PieceSource[];
  readonly ownParts: boolean;
  readonly triangles: number;
  readonly size: [number, number, number];
}

type FileEntry = { url: string; md5: string };

async function fetchChecked(entry: FileEntry): Promise<Buffer> {
  const response = await fetch(entry.url, { headers: { 'User-Agent': USER_AGENT } });
  if (!response.ok) throw new Error(`${entry.url}: HTTP ${String(response.status)}`);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash('md5').update(bytes).digest('hex') !== entry.md5)
    throw new Error(`${entry.url}: md5 mismatch`);
  return bytes;
}

async function polyHavenPiece(slug: string): Promise<{ doc: Document; source: PieceSource }> {
  const dir = join(CACHE, 'polyhaven', slug);
  const gltfPath = join(dir, `${slug}.gltf`);
  const infoPath = join(dir, 'info.json');
  if (!existsSync(gltfPath) || !existsSync(infoPath)) {
    mkdirSync(dir, { recursive: true });
    const headers = { 'User-Agent': USER_AGENT };
    const info = (await (
      await fetch(`https://api.polyhaven.com/info/${slug}`, { headers })
    ).json()) as {
      name?: string;
      authors?: Record<string, string>;
    };
    const files = (await (
      await fetch(`https://api.polyhaven.com/files/${slug}`, { headers })
    ).json()) as {
      gltf?: Record<string, { gltf?: FileEntry & { include?: Record<string, FileEntry> } }>;
    };
    const gltf = files.gltf?.['1k']?.gltf;
    if (gltf === undefined) throw new Error(`${slug}: no 1k glTF`);
    for (const [path, entry] of Object.entries(gltf.include ?? {})) {
      if (path.startsWith('/') || path.split('/').includes('..'))
        throw new Error(`${slug}: unsafe path ${path}`);
      const target = join(dir, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, await fetchChecked(entry));
    }
    writeFileSync(gltfPath, await fetchChecked(gltf));
    writeFileSync(
      infoPath,
      JSON.stringify({ name: info.name ?? slug, authors: Object.keys(info.authors ?? {}) }),
    );
  }
  const info = JSON.parse(readFileSync(infoPath, 'utf8')) as { name: string; authors: string[] };
  const io = await gltfIO();
  return {
    doc: await io.read(gltfPath),
    source: {
      site: 'Poly Haven',
      url: `https://polyhaven.com/a/${slug}`,
      title: info.name,
      creator: info.authors.join(', '),
      licence: 'CC0 1.0',
      licenceUrl: 'https://polyhaven.com/license',
      credit: null,
    },
  };
}

async function sketchfabPiece(uid: string): Promise<{ doc: Document; source: PieceSource }> {
  // The gate reads the model's own record every time, even when the file is cached.
  const record = await getModel(uid);
  const verdict = licenceGate(record);
  if (!verdict.ok) throw new Error(`Sketchfab ${uid} "${record.name}" refused: ${verdict.reason}`);
  const dir = join(CACHE, 'sketchfab', uid);
  const file = join(dir, 'model.glb');
  if (!existsSync(file)) {
    mkdirSync(dir, { recursive: true });
    writeFileSync(file, await downloadGlb(uid));
  }
  const io = await gltfIO();
  return {
    doc: await io.readBinary(new Uint8Array(readFileSync(file))),
    source: {
      site: 'Sketchfab',
      url: modelPage(uid),
      title: record.name.trim(),
      creator: authorName(record),
      licence: verdict.licence.slug === 'cc0' ? 'CC0 1.0' : 'CC BY 4.0',
      licenceUrl: verdict.licence.url,
      credit: verdict.credit,
    },
  };
}

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
const linearOf = (hex: string): [number, number, number] =>
  [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [
    number,
    number,
    number,
  ];

/** Greys a colour map round a light value, keeping its detail, so a factor can set the colour. */
async function neutralise(doc: Document, texture: Texture): Promise<Texture> {
  const image = texture.getImage();
  if (image === null) return texture;
  const grey = sharp(Buffer.from(image)).greyscale();
  const mean = (await grey.clone().stats()).channels[0]?.mean ?? 128;
  const out = await grey
    .linear(0.75, 214 - 0.75 * mean)
    .toColourspace('srgb')
    .png()
    .toBuffer();
  return doc
    .createTexture(`${texture.getName()}-neutral`)
    .setImage(new Uint8Array(out))
    .setMimeType('image/png');
}

async function applyTint(doc: Document, tint: Readonly<Record<string, SwatchId>>): Promise<void> {
  const lift = 1 / srgbToLinear(214 / 255);
  for (const material of doc.getRoot().listMaterials()) {
    const name = material.getName().toLowerCase();
    const key = Object.keys(tint).find((k) => k === '*' || name.includes(k.toLowerCase()));
    if (key === undefined) continue;
    const swatch = tint[key];
    if (swatch === undefined) continue;
    const [r, g, b] = linearOf(SWATCHES[swatch].colour);
    const texture = material.getBaseColorTexture();
    if (texture) {
      material.setBaseColorTexture(await neutralise(doc, texture));
      material.setBaseColorFactor([
        Math.min(1, r * lift),
        Math.min(1, g * lift),
        Math.min(1, b * lift),
        1,
      ]);
    } else {
      material.setBaseColorFactor([r, g, b, 1]);
    }
  }
}

function quaternion(turn: Vec3): [number, number, number, number] {
  const [x, y, z] = turn.map((d) => (d * Math.PI) / 360) as [number, number, number];
  const qx: [number, number, number, number] = [Math.sin(x), 0, 0, Math.cos(x)];
  const qy: [number, number, number, number] = [0, Math.sin(y), 0, Math.cos(y)];
  const qz: [number, number, number, number] = [0, 0, Math.sin(z), Math.cos(z)];
  const mul = (a: number[], b: number[]): [number, number, number, number] => [
    (a[3] ?? 0) * (b[0] ?? 0) +
      (a[0] ?? 0) * (b[3] ?? 0) +
      (a[1] ?? 0) * (b[2] ?? 0) -
      (a[2] ?? 0) * (b[1] ?? 0),
    (a[3] ?? 0) * (b[1] ?? 0) -
      (a[0] ?? 0) * (b[2] ?? 0) +
      (a[1] ?? 0) * (b[3] ?? 0) +
      (a[2] ?? 0) * (b[0] ?? 0),
    (a[3] ?? 0) * (b[2] ?? 0) +
      (a[0] ?? 0) * (b[1] ?? 0) -
      (a[1] ?? 0) * (b[0] ?? 0) +
      (a[2] ?? 0) * (b[3] ?? 0),
    (a[3] ?? 0) * (b[3] ?? 0) -
      (a[0] ?? 0) * (b[0] ?? 0) -
      (a[1] ?? 0) * (b[1] ?? 0) -
      (a[2] ?? 0) * (b[2] ?? 0),
  ];
  // Applied x, then y, then z, as `place` does.
  return mul(mul(qz, qy), qx);
}

/** Every scene's top nodes moved under one new node in the document's first scene. */
function gather(doc: Document, name: string): Node {
  const root = doc.getRoot();
  const holder = doc.createNode(name);
  const scenes = root.listScenes();
  const main = scenes[0] ?? doc.createScene(name);
  for (const scene of scenes) {
    for (const child of scene.listChildren()) {
      scene.removeChild(child);
      holder.addChild(child);
    }
    if (scene !== main) scene.dispose();
  }
  main.addChild(holder);
  root.setDefaultScene(main);
  return holder;
}

/** Keeps only the top-level variant whose name contains `part` (Poly Haven sets sit side by side). */
/**
 * Keeps one variant of a set: the node named `part`, or several nodes named in
 * a comma list (a tree's bark and its leaves), moved together so the first sits
 * at the origin and the rest keep their places beside it.
 */
function keepPart(doc: Document, part: string): void {
  const scene = doc.getRoot().listScenes()[0];
  if (scene === undefined) return;
  const all = doc.getRoot().listNodes();
  const keep = part.split(',').map((name) => {
    const found =
      all.find((node) => node.getName() === name) ??
      all.find((node) => node.getName().includes(name));
    if (found === undefined)
      throw new Error(`no node named ${name}; nodes: ${all.map((n) => n.getName()).join(', ')}`);
    return found;
  });
  for (const child of scene.listChildren()) scene.removeChild(child);
  const origin = keep[0]?.getTranslation() ?? [0, 0, 0];
  for (const node of keep) {
    const parent = node.getParentNode();
    if (parent) parent.removeChild(node);
    const [x, y, z] = node.getTranslation();
    node.setTranslation([x - origin[0], y - origin[1], z - origin[2]]);
    scene.addChild(node);
  }
}

/**
 * Shortens the bottom `fraction` of a model (its legs) to `scale` of their
 * height and lowers everything above to meet them. Node transforms are baked
 * into the meshes first, so the cut is in the model's own upright space.
 */
function shortenLegs(doc: Document, fraction: number, scale: number): void {
  const scene = doc.getRoot().listScenes()[0];
  if (scene === undefined) return;
  for (const node of doc.getRoot().listNodes()) {
    if (node.getMesh() === null) continue;
    clearNodeParent(node);
    clearNodeTransform(node);
  }
  const { min, max } = getBounds(scene);
  const floor = min[1] ?? 0;
  const cut = (max[1] - floor) * fraction;
  const done = new Set<unknown>();
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const position = primitive.getAttribute('POSITION');
      if (position === null || done.has(position)) continue;
      done.add(position);
      const point: [number, number, number] = [0, 0, 0];
      for (let i = 0; i < position.getCount(); i += 1) {
        position.getElement(i, point);
        const y = point[1] - floor;
        point[1] = floor + (y < cut ? y * scale : y - cut * (1 - scale));
        position.setElement(i, point);
      }
    }
  }
}

/** Wraps a document's content so it stands on its floor centre, scaled and turned and set at `at`. */
function settle(
  doc: Document,
  piece: Pick<SourcePiece, 'height' | 'at' | 'turn'>,
  name: string,
): void {
  const holder = gather(doc, `${name}-content`);
  const scene = doc.getRoot().listScenes()[0];
  if (scene === undefined) return;
  const { min, max } = getBounds(scene);
  const height = (max[1] ?? 0) - (min[1] ?? 0);
  const scale = piece.height !== undefined && height > 0 ? piece.height / height : 1;
  holder.setTranslation([
    -((min[0] ?? 0) + (max[0] ?? 0)) / 2,
    -(min[1] ?? 0),
    -((min[2] ?? 0) + (max[2] ?? 0)) / 2,
  ]);
  scene.removeChild(holder);
  const place = doc
    .createNode(name)
    .setScale([scale, scale, scale])
    .setRotation(quaternion(piece.turn ?? [0, 0, 0]))
    .setTranslation([...(piece.at ?? [0, 0, 0])])
    .addChild(holder);
  scene.addChild(place);
}

/** Builds a sourced prop's candidate and its `kit.json`; returns a one-line report. */
export async function prepareSourced(prop: KitSourced): Promise<string> {
  const id = galleryId(prop);
  const io = await gltfIO();
  const target = new Document();
  target.createBuffer();
  const sources: PieceSource[] = [];
  for (const [i, piece] of prop.pieces.entries()) {
    const { doc, source } =
      piece.from === 'polyhaven'
        ? await polyHavenPiece(piece.slug)
        : await sketchfabPiece(piece.uid);
    if (piece.from === 'polyhaven' && piece.part !== undefined) keepPart(doc, piece.part);
    for (const animation of doc.getRoot().listAnimations()) animation.dispose();
    if (piece.tint) await applyTint(doc, piece.tint);
    if (piece.legs) shortenLegs(doc, piece.legs.fraction, piece.legs.scale);
    settle(doc, piece, `piece-${String(i)}`);
    mergeDocuments(target, doc);
    sources.push(source);
  }
  if (prop.extra) {
    const own = await io.readBinary((await buildGlb(`${id}-parts`, prop.extra(), false)).glb);
    // Our parts are modelled on the floor-centre already: settle without moving them.
    gather(own, 'own-parts');
    mergeDocuments(target, own);
  }
  settle(target, {}, id);
  for (const buffer of target.getRoot().listBuffers().slice(1)) buffer.dispose();
  const buffer = target.getRoot().listBuffers()[0];
  if (buffer) for (const accessor of target.getRoot().listAccessors()) accessor.setBuffer(buffer);
  await target.transform(
    dedup(),
    prune(),
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [prop.textureSize ?? 1024, prop.textureSize ?? 1024],
      quality: 85,
    }),
  );
  const glb = await io.writeBinary(target);
  const dir = repoFile(`${CANDIDATES_DIR}/${id}`);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, `${id}.glb`), glb);

  const scene = target.getRoot().listScenes()[0];
  const bounds = scene ? getBounds(scene) : { min: [0, 0, 0], max: [0, 0, 0] };
  const r = (v: number): number => Math.round(v * 1000) / 1000;
  const size: [number, number, number] = [0, 1, 2].map((a) =>
    r((bounds.max[a] ?? 0) - (bounds.min[a] ?? 0)),
  ) as [number, number, number];
  let triangles = 0;
  for (const mesh of target.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives())
      triangles += (primitive.getIndices()?.getCount() ?? 0) / 3;
  }
  const record: SourcedRecord = {
    id,
    pieces: sources,
    ownParts: prop.extra !== undefined,
    triangles,
    size,
  };
  writeFileSync(join(dir, 'kit.json'), `${JSON.stringify(record, null, 2)}\n`);
  writeFileSync(
    join(dir, 'facts.json'),
    `${JSON.stringify({ id, file: `${CANDIDATES_DIR}/${id}/${id}.glb`, bytes: glb.byteLength, triangles, materials: target.getRoot().listMaterials().length, size }, null, 2)}\n`,
  );
  writeFileSync(join(dir, 'LICENCE.md'), licenceNote(prop, sources));
  return `${prop.id}: ${String(triangles)} tris, ${String(target.getRoot().listMaterials().length)} materials, ${size.join(' x ')} m, ${(glb.byteLength / 1024).toFixed(0)} kB (${sources.map((s) => `${s.site} ${s.licence}`).join(', ')})`;
}

function licenceNote(prop: KitSourced, sources: readonly PieceSource[]): string {
  const lines = [
    `# ${prop.name}`,
    '',
    `Kit id \`${prop.id}\`, refined by Lane G (the prop kit) on ${today()}: real scale, floor-centre pivot, recoloured into the kit palette.`,
    '',
    '## Sources',
    '',
    ...sources.flatMap((source) => [
      `- "${source.title}" by ${source.creator}: ${source.url}`,
      `  - Licence: ${source.licence} (${source.licenceUrl}), read on the model's own page on ${today()} by lane-g.${source.site === 'Poly Haven' ? ' Poly Haven: "Our assets are all licensed as CC0".' : ' Checked by the Sketchfab licence gate (tools/sketchfab/licence.ts) on the model record.'}`,
      ...(source.credit ? [`  - Credit: ${source.credit}`] : []),
    ]),
    ...(prop.extra
      ? ['- Parts modelled in code by ROOMATE (tools/props/kit/), ROOMATE-owned.']
      : []),
    '',
    'For review in the Asset Gallery only. Not in the game until the main coordinator approves it.',
    '',
  ];
  return lines.join('\n');
}
