/**
 * The steps the asset intake runs on one glTF document, one level at a time.
 *
 * Each step is a plain function on a `Document`, so the unit tests can run
 * them on a generated model and the two CLIs (`intake.ts`, `check.ts`) share
 * one measurement. Interface and rules: `docs/design/ASSET-INTAKE.md`.
 */

import { Logger, NodeIO, type Document, type Texture } from '@gltf-transform/core';
import { ALL_EXTENSIONS, KHRTextureBasisu } from '@gltf-transform/extensions';
import {
  cloneDocument,
  compactPrimitive,
  dedup,
  flatten,
  join,
  listTextureSlots,
  meshopt,
  palette,
  prune,
  simplify,
  textureCompress,
  weld,
} from '@gltf-transform/functions';
import { encodeToKTX2 } from 'ktx2-encoder';
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';
import sharp from 'sharp';
import type {
  AssetLevel,
  AssetLevelBudget,
} from '../../../packages/content/src/perf/assetBudgets.ts';

export async function createIO(): Promise<NodeIO> {
  await MeshoptSimplifier.ready;
  await MeshoptEncoder.ready;
  await MeshoptDecoder.ready;
  return new NodeIO()
    .setLogger(new Logger(Logger.Verbosity.WARN))
    .registerExtensions(ALL_EXTENSIONS)
    .registerDependencies({
      'meshopt.decoder': MeshoptDecoder,
      'meshopt.encoder': MeshoptEncoder,
    });
}

export function countTriangles(document: Document): number {
  let total = 0;
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      /* Only triangle lists count; points and lines are not drawn as surfaces. */
      if (primitive.getMode() !== 4) continue;
      const indices = primitive.getIndices();
      const count = indices
        ? indices.getCount()
        : (primitive.getAttribute('POSITION')?.getCount() ?? 0);
      total += Math.floor(count / 3);
    }
  }
  return total;
}

export interface Measured {
  readonly triangles: number;
  readonly materials: number;
  readonly meshes: number;
  readonly textures: number;
  /** Longest side of the largest texture, 0 with none. */
  readonly textureSize: number;
  readonly skinned: boolean;
  readonly animations: number;
}

function sizeOf(texture: Texture): number {
  const size = texture.getSize();
  return size === null ? 0 : Math.max(size[0], size[1]);
}

export function measure(document: Document): Measured {
  const root = document.getRoot();
  return {
    triangles: countTriangles(document),
    materials: root.listMaterials().length,
    meshes: root.listMeshes().length,
    textures: root.listTextures().length,
    textureSize: root
      .listTextures()
      .reduce((largest, texture) => Math.max(largest, sizeOf(texture)), 0),
    skinned: root.listSkins().length > 0,
    animations: root.listAnimations().length,
  };
}

/** Removes what nothing uses and merges what is the same: always safe, always first. */
export async function clean(document: Document): Promise<void> {
  await document.transform(dedup(), prune(), weld());
}

/**
 * Error tolerances tried in turn, smallest first: the first that reaches the
 * budget wins, so a model is never simplified harder than it has to be.
 */
const ERRORS = [0.0005, 0.001, 0.0025, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2] as const;

/**
 * Simplifies to the triangle budget. Works on a clone per attempt and
 * returns the first that fits, or `null` when even the loosest tolerance
 * cannot reach the budget, which the CLI reports rather than shipping over.
 */
export async function simplifyTo(document: Document, triangles: number): Promise<Document | null> {
  const before = countTriangles(document);
  if (before <= triangles) return document;
  /* A little under the budget, because the simplifier lands near its ratio, not on it. */
  const ratio = (triangles / before) * 0.97;
  /*
   * Borders locked first, so open edges (a sleeve's hem, a cap's brim) keep
   * their outline; only a model that cannot reach its budget with them held
   * is simplified across them.
   */
  for (const lockBorder of [true, false]) {
    for (const error of ERRORS) {
      const attempt = cloneDocument(document);
      await attempt.transform(
        simplify({ simplifier: MeshoptSimplifier, ratio, error, lockBorder }),
        prune(),
      );
      if (countTriangles(attempt) <= triangles) return attempt;
    }
  }
  /*
   * Bought models (Poly Haven's furniture) split every vertex along its UV
   * and normal seams, and the plain simplifier will not collapse across a
   * seam, so a 25,000-triangle cabinet stalls far above its budget. The
   * last resort lets it: the seams move a little, the shape holds.
   */
  for (const error of ERRORS) {
    const attempt = cloneDocument(document);
    simplifyAcrossSeams(attempt, ratio, error);
    await attempt.transform(prune());
    if (countTriangles(attempt) <= triangles) return attempt;
  }
  return null;
}

/** meshoptimizer's permissive simplify on every indexed triangle list. */
function simplifyAcrossSeams(document: Document, ratio: number, error: number): void {
  for (const mesh of document.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const indices = primitive.getIndices();
      const position = primitive.getAttribute('POSITION');
      if (primitive.getMode() !== 4 || indices === null || position === null) continue;
      const positions = new Float32Array(position.getCount() * 3);
      const point: number[] = [0, 0, 0];
      for (let i = 0; i < position.getCount(); i++) {
        position.getElement(i, point);
        positions.set(point, i * 3);
      }
      const source = Uint32Array.from(indices.getArray() ?? []);
      const target = Math.floor((source.length * ratio) / 3) * 3;
      const [kept] = MeshoptSimplifier.simplify(source, positions, 3, target, error, [
        'Permissive',
        'Prune',
      ]);
      indices.setArray(
        position.getCount() > 65_535 ? Uint32Array.from(kept) : Uint16Array.from(kept),
      );
      compactPrimitive(primitive);
    }
  }
}

/**
 * Merges what can be drawn together. Named nodes are kept apart (a vehicle's
 * wheels and doors must still move); the far level is flattened and, for a
 * static model, its plain-colour materials folded into one palette.
 */
export async function merge(document: Document, level: AssetLevel): Promise<void> {
  if (level !== 'lod2') {
    await document.transform(join({ keepNamed: true }), prune());
    return;
  }
  const skinned = document.getRoot().listSkins().length > 0;
  if (skinned) {
    await document.transform(join({ keepNamed: false }), prune());
    return;
  }
  await document.transform(palette({ min: 2 }), flatten(), join({ keepNamed: false }), prune());
}

/** Shrinks every texture to fit the level's size, as lossless PNG ready for KTX2. */
export async function resizeTextures(
  document: Document,
  size: number,
  format: 'png' | 'webp',
): Promise<void> {
  if (document.getRoot().listTextures().length === 0) return;
  await document.transform(
    textureCompress({ encoder: sharp, targetFormat: format, resize: [size, size] }),
  );
}

async function decode(
  buffer: Uint8Array,
): Promise<{ width: number; height: number; data: Uint8Array }> {
  const { data, info } = await sharp(buffer)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { width: info.width, height: info.height, data: new Uint8Array(data) };
}

/** Which way a texture is encoded, from the material slot it fills. */
export function encodingFor(slots: readonly string[]): 'colour' | 'normal' | 'data' {
  if (slots.some((slot) => /normal/i.test(slot))) return 'normal';
  if (
    slots.length === 0 ||
    slots.some((slot) => /baseColor|emissive|diffuse|specularColor|sheenColor/i.test(slot))
  ) {
    return 'colour';
  }
  return 'data';
}

/**
 * Every texture to KTX2 (Basis Universal), per slot: colour maps as ETC1S
 * in sRGB, the smallest on the wire (or UASTC, see `ColourMode`); normal maps as UASTC in linear space,
 * because ETC1S blocks show on a normal; data maps (roughness, metalness,
 * occlusion) as ETC1S in linear space. Mipmaps are generated.
 */
/**
 * How colour maps are encoded. `etc1s` is the smallest on the wire; `uastc`
 * keeps fine detail (fur, print, faces) at about four times the download
 * and the same GPU memory, for a model seen close up.
 */
export type ColourMode = 'etc1s' | 'uastc';

export async function toKtx2(document: Document, colour: ColourMode = 'etc1s'): Promise<void> {
  const textures = document.getRoot().listTextures();
  if (textures.length === 0) return;
  for (const texture of textures) {
    const image = texture.getImage();
    if (image === null || texture.getMimeType() === 'image/ktx2') continue;
    const encoding = encodingFor(listTextureSlots(texture));
    const encoded = await encodeToKTX2(image, {
      imageDecoder: decode,
      generateMipmap: true,
      isUASTC: encoding === 'normal' || (encoding === 'colour' && colour === 'uastc'),
      isNormalMap: encoding === 'normal',
      isPerceptual: encoding === 'colour',
      isSetKTX2SRGBTransferFunc: encoding === 'colour',
      needSupercompression: encoding === 'normal' || (encoding === 'colour' && colour === 'uastc'),
      qualityLevel: 192,
      compressionLevel: 2,
    });
    texture.setImage(encoded);
    texture.setMimeType('image/ktx2');
    const uri = texture.getURI();
    if (uri !== '') texture.setURI(uri.replace(/\.[^.]+$/, '.ktx2'));
  }
  document.createExtension(KHRTextureBasisu).setRequired(true);
}

/** Meshopt geometry compression: what three's `GLTFLoader` decodes with its `MeshoptDecoder`. */
export async function compress(document: Document): Promise<void> {
  await document.transform(meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
}

export interface LevelResult {
  readonly level: AssetLevel;
  readonly measured: Measured;
  readonly budget: AssetLevelBudget;
  readonly bytes: number;
  readonly pass: boolean;
  /** Why it failed, when it did. */
  readonly problem: string | null;
}

export function judgeLevel(
  level: AssetLevel,
  measured: Measured,
  budget: AssetLevelBudget,
  bytes: number,
  /** What `brokenVertices` found in it: any at all refuses it. */
  broken: readonly string[] = [],
): LevelResult {
  const problems = broken.map((fault) => `no direction or no place: ${fault}`);
  if (measured.triangles > budget.triangles) {
    problems.push(`${measured.triangles} triangles, budget ${budget.triangles}`);
  }
  if (measured.textureSize > budget.textureSize) {
    problems.push(`a ${measured.textureSize} px texture, budget ${budget.textureSize} px`);
  }
  return {
    level,
    measured,
    budget,
    bytes,
    pass: problems.length === 0,
    problem: problems.length === 0 ? null : problems.join('; '),
  };
}
