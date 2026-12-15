/**
 * Refining a Sketchfab download into a library file: the "refined clean high
 * gen" pass the founder asked for, done the same way for every model.
 *
 * 1. Clean: cameras, lights, animations and empty nodes go; duplicates merge.
 * 2. Real size: scaled to metres (`chooseScale`), base on the ground, centred.
 * 3. Lean: hierarchy flattened, meshes joined, vertices welded, then
 *    simplified down to the category's triangle budget when it is over.
 * 4. Textures: resized to the category's side (1024 or 2048) and WebP.
 * 5. Meshopt compression, which the game's loaders decode.
 * 6. A second file at a quarter of the triangles and half the texture size
 *    when the model is heavy enough to need a far version.
 *
 * Materials are audited, not guessed at: the report lists every material that
 * is a flat colour with no texture, so the eye check knows what to re-skin
 * with the game's own PBR sets.
 */

import { Logger, getBounds, type Document } from '@gltf-transform/core';
import {
  center,
  cloneDocument,
  dedup,
  flatten,
  join,
  meshopt,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import { countTriangles, gltfIO } from '../assets/glb-facts.ts';
import { chooseScale, type LibraryCategory } from './categories.ts';

export interface OptimiseOptions {
  readonly category: LibraryCategory;
  /** Real height (or length, for vehicles) in metres; otherwise the unit is detected. */
  readonly targetSize?: number;
}

export interface OptimiseReport {
  readonly sourceTriangles: number;
  readonly triangles: number;
  readonly lodTriangles: number | null;
  readonly sizeMetres: readonly [number, number, number];
  readonly scaleReason: string;
  readonly flatMaterials: readonly string[];
  readonly materials: number;
  readonly textures: number;
}

export interface OptimiseResult {
  readonly glb: Uint8Array;
  readonly lod: Uint8Array | null;
  readonly report: OptimiseReport;
}

function sceneSize(doc: Document): [number, number, number] {
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (scene === undefined) return [0, 0, 0];
  const { min, max } = getBounds(scene);
  const r = (n: number): number => Math.round(n * 1000) / 1000;
  return [r(max[0] - min[0]), r(max[1] - min[1]), r(max[2] - min[2])];
}

/** Cameras, lights and clips have no place in a static library model. */
function strip(doc: Document): void {
  const root = doc.getRoot();
  for (const animation of root.listAnimations()) animation.dispose();
  for (const camera of root.listCameras()) camera.dispose();
  for (const node of root.listNodes()) {
    if (node.getExtension('KHR_lights_punctual') !== null) {
      node.setExtension('KHR_lights_punctual', null);
    }
  }
  for (const extension of root.listExtensionsUsed()) {
    if (extension.extensionName === 'KHR_lights_punctual') extension.dispose();
  }
}

/** Puts every top node under one parent that carries the scale. */
function scaleScene(doc: Document, factor: number): void {
  const root = doc.getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (scene === undefined) throw new Error('the file has no scene');
  const holder = doc.createNode('library-root').setScale([factor, factor, factor]);
  for (const child of scene.listChildren()) {
    scene.removeChild(child);
    holder.addChild(child);
  }
  scene.addChild(holder);
}

async function simplifyTo(doc: Document, budget: number): Promise<void> {
  // Tighten until under budget: start gentle, then allow more error.
  for (const error of [0.001, 0.005, 0.02, 0.05, 0.1]) {
    const now = countTriangles(doc);
    if (now <= budget) return;
    await doc.transform(
      simplify({ simplifier: MeshoptSimplifier, ratio: (budget / now) * 0.97, error }),
    );
  }
}

function flatMaterials(doc: Document): string[] {
  return doc
    .getRoot()
    .listMaterials()
    .filter((material) => material.getBaseColorTexture() === null)
    .map((material) => material.getName() || 'unnamed');
}

async function compressAndWrite(doc: Document, texturePx: number): Promise<Uint8Array> {
  await doc.transform(
    textureCompress({
      encoder: sharp,
      targetFormat: 'webp',
      resize: [texturePx, texturePx],
      quality: 80,
    }),
    prune(),
    meshopt({ encoder: MeshoptEncoder, level: 'medium' }),
  );
  const io = await gltfIO();
  return io.writeBinary(doc);
}

export async function optimiseGlb(
  source: Uint8Array,
  options: OptimiseOptions,
): Promise<OptimiseResult> {
  await MeshoptSimplifier.ready;
  await MeshoptEncoder.ready;
  const io = await gltfIO();
  const doc = await io.readBinary(source);
  doc.setLogger(new Logger(Logger.Verbosity.WARN));
  const { category } = options;
  const sourceTriangles = countTriangles(doc);

  strip(doc);
  const raw = sceneSize(doc);
  const measured = category.measure === 'height' ? raw[1] : Math.max(raw[0], raw[2]);
  const scale = chooseScale(measured, category.realRange, options.targetSize);
  if (!scale.ok) throw new Error(scale.reason);
  scaleScene(doc, scale.factor);

  await doc.transform(
    center({ pivot: 'below' }),
    dedup(),
    flatten(),
    join(),
    weld(),
    prune({ keepLeaves: false }),
  );
  await simplifyTo(doc, category.maxTriangles);
  const triangles = countTriangles(doc);
  if (triangles > category.maxTriangles) {
    throw new Error(
      `still ${String(triangles)} triangles after simplifying; the budget is ${String(category.maxTriangles)}`,
    );
  }
  const sizeMetres = sceneSize(doc);
  const flat = flatMaterials(doc);
  const materials = doc.getRoot().listMaterials().length;
  const textures = doc.getRoot().listTextures().length;

  let lod: Uint8Array | null = null;
  let lodTriangles: number | null = null;
  if (triangles >= category.lodFrom) {
    const far = cloneDocument(doc);
    far.setLogger(new Logger(Logger.Verbosity.WARN));
    await simplifyTo(far, Math.round(triangles / 4));
    lodTriangles = countTriangles(far);
    lod = await compressAndWrite(far, Math.max(256, category.texturePx / 2));
  }
  const glb = await compressAndWrite(doc, category.texturePx);

  return {
    glb,
    lod,
    report: {
      sourceTriangles,
      triangles,
      lodTriangles,
      sizeMetres,
      scaleReason: scale.reason,
      flatMaterials: flat,
      materials,
      textures,
    },
  };
}
