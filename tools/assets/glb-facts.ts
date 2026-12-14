/**
 * What a glTF file really contains, read from the file and not from a
 * listing page: triangles, vertices, materials, textures and their sizes, the
 * bounding box in metres, animations, and where the pivot sits.
 *
 * The preview tool prints these beside the pictures, the gallery shows them,
 * and the intake checks them. One reader, so the three never disagree.
 */

import { readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { NodeIO, getBounds, type Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import type { TextureFact } from '../../packages/shared/src/assetRegister.ts';

export interface GlbFacts {
  /** The file's bytes plus every buffer and image it points at. */
  readonly bytes: number;
  readonly triangles: number;
  readonly vertices: number;
  readonly meshes: number;
  readonly nodes: number;
  readonly materials: readonly string[];
  readonly textures: readonly TextureFact[];
  readonly textureBytes: number;
  /** Width (x), height (y), depth (z) of the scene's bounding box. */
  readonly sizeMetres: readonly [number, number, number];
  readonly min: readonly [number, number, number];
  readonly max: readonly [number, number, number];
  readonly rigged: boolean;
  readonly animations: readonly string[];
  readonly extensionsUsed: readonly string[];
  readonly generator: string;
}

export async function gltfIO(): Promise<NodeIO> {
  await MeshoptDecoder.ready;
  await MeshoptEncoder.ready;
  return new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder,
    'meshopt.encoder': MeshoptEncoder,
  });
}

const round = (value: number): number => Math.round(value * 1000) / 1000;

function triple(values: readonly number[]): [number, number, number] {
  return [round(values[0] ?? 0), round(values[1] ?? 0), round(values[2] ?? 0)];
}

export function countTriangles(doc: Document): number {
  let total = 0;
  for (const mesh of doc.getRoot().listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      const indices = primitive.getIndices();
      const position = primitive.getAttribute('POSITION');
      total += Math.floor((indices ? indices.getCount() : (position?.getCount() ?? 0)) / 3);
    }
  }
  return total;
}

export function factsOf(doc: Document, bytes: number): GlbFacts {
  const root = doc.getRoot();
  let vertices = 0;
  for (const mesh of root.listMeshes()) {
    for (const primitive of mesh.listPrimitives()) {
      vertices += primitive.getAttribute('POSITION')?.getCount() ?? 0;
    }
  }
  const textures = root.listTextures().map((texture) => {
    const size = texture.getSize();
    return {
      name: texture.getName() || texture.getURI() || 'unnamed',
      mimeType: texture.getMimeType(),
      width: size?.[0] ?? 0,
      height: size?.[1] ?? 0,
      bytes: texture.getImage()?.byteLength ?? 0,
    };
  });
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  const box = scene ? getBounds(scene) : { min: [0, 0, 0], max: [0, 0, 0] };
  const min = triple(box.min);
  const max = triple(box.max);
  return {
    bytes,
    triangles: countTriangles(doc),
    vertices,
    meshes: root.listMeshes().length,
    nodes: root.listNodes().length,
    materials: root.listMaterials().map((material) => material.getName() || 'unnamed'),
    textures,
    textureBytes: textures.reduce((sum, texture) => sum + texture.bytes, 0),
    sizeMetres: [round(max[0] - min[0]), round(max[1] - min[1]), round(max[2] - min[2])],
    min,
    max,
    rigged: root.listSkins().length > 0,
    animations: root.listAnimations().map((animation) => animation.getName() || 'unnamed'),
    extensionsUsed: root.listExtensionsUsed().map((extension) => extension.extensionName),
    generator: root.getAsset().generator ?? '',
  };
}

/** Bytes on disk for a .glb, or for a .gltf together with what it points at. */
function bytesOnDisk(path: string): number {
  const own = statSync(path).size;
  if (!path.toLowerCase().endsWith('.gltf')) return own;
  const json = JSON.parse(readFileSync(path, 'utf8')) as {
    buffers?: { uri?: string }[];
    images?: { uri?: string }[];
  };
  const uris = [...(json.buffers ?? []), ...(json.images ?? [])]
    .map((item) => item.uri)
    .filter((uri): uri is string => uri !== undefined && !uri.startsWith('data:'));
  return uris.reduce(
    (sum, uri) => sum + statSync(join(dirname(path), decodeURIComponent(uri))).size,
    own,
  );
}

export async function readFacts(path: string): Promise<GlbFacts> {
  const io = await gltfIO();
  const doc = await io.read(path);
  return factsOf(doc, bytesOnDisk(path));
}
