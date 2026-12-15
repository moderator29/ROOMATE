/**
 * Turns a prop recipe (a list of parts) into a candidate GLB in the Asset
 * Gallery: materials from the kit's one material language, UVs at real
 * texel density, the pivot at the centre of the footprint on the floor.
 *
 * Material keys:
 * - `p:<swatch>`: a plain finish from the palette atlas (one shared material);
 * - `s:<surface>:<swatch>`: a textured surface worn in a palette colour
 *   (`s:oak` keeps the wood's own colour);
 * - `glass`, or `glass:<clear|shop|frosted|tinted>`: the shared library's glass, blended;
 * - `label:<atlas>:<cell>`: a cell of one of the kit's printed atlases (`labels.ts`).
 */

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  Document,
  getBounds,
  type Material,
  type Texture,
  type TypedArray,
} from '@gltf-transform/core';
import { KHRMaterialsSheen } from '@gltf-transform/extensions';
import {
  MATERIAL_LIBRARY,
  type LibraryMaterial,
} from '../../packages/content/src/materials/library.ts';
import { gltfIO } from '../assets/glb-facts.ts';
import { CANDIDATES_DIR, repoFile, writeJson } from '../assets/register-file.ts';
import type { Part } from './mesh.ts';
import { glows, isSwatchId, paletteImages, swatchUv, SWATCHES, type SwatchId } from './palette.ts';
import {
  isSurfaceId,
  surfaceImages,
  SURFACES,
  type SurfaceDef,
  type SurfaceId,
} from './surfaces.ts';
import { isAtlasId, LABEL_GRID, labelAtlas, type AtlasId } from './labels.ts';

const srgbToLinear = (c: number): number =>
  c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;

function linearOf(hex: string): [number, number, number] {
  return [1, 3, 5].map((i) => srgbToLinear(parseInt(hex.slice(i, i + 2), 16) / 255)) as [
    number,
    number,
    number,
  ];
}

type Slot =
  | { kind: 'palette' }
  | { kind: 'surface'; surface: SurfaceId; tint: SwatchId | null }
  | { kind: 'glass'; strength: GlassStrength }
  | { kind: 'label'; atlas: AtlasId };

const GLASS = ['clear', 'shop', 'frosted', 'tinted'] as const;
type GlassStrength = (typeof GLASS)[number];
const isGlassStrength = (value: string): value is GlassStrength =>
  (GLASS as readonly string[]).includes(value);

function slotOf(key: string): { id: string; slot: Slot } {
  const [head, a, b] = key.split(':');
  if (head === 'p' && a && isSwatchId(a)) return { id: 'palette', slot: { kind: 'palette' } };
  if (head === 's' && a && isSurfaceId(a)) {
    if (b !== undefined && !isSwatchId(b)) throw new Error(`unknown tint ${b} in ${key}`);
    return { id: `s:${a}:${b ?? ''}`, slot: { kind: 'surface', surface: a, tint: b ?? null } };
  }
  if (head === 'glass') {
    const strength = a ?? 'clear';
    if (!isGlassStrength(strength)) throw new Error(`unknown glass ${strength} in ${key}`);
    return { id: `glass:${strength}`, slot: { kind: 'glass', strength } };
  }
  if (head === 'label' && a && isAtlasId(a))
    return { id: `label:${a}`, slot: { kind: 'label', atlas: a } };
  throw new Error(`unknown material key ${key}`);
}

/** UVs for one part: the swatch centre, a real-scale box projection, or the part's own. */
function uvsOf(part: Part, slot: Slot): number[] {
  const count = part.position.length / 3;
  if (slot.kind === 'palette') {
    const id = part.material.split(':')[1] ?? '';
    if (!isSwatchId(id)) throw new Error(`unknown swatch ${id}`);
    const [u, v] = swatchUv(id);
    return Array.from({ length: count }, () => [u, v]).flat();
  }
  if (slot.kind === 'label') {
    const cell = Number(part.material.split(':')[2] ?? 0);
    const uv = part.uv ?? [];
    const cx = cell % LABEL_GRID;
    const cy = Math.floor(cell / LABEL_GRID);
    return uv.map((value, i) =>
      i % 2 === 0 ? (cx + value) / LABEL_GRID : (cy + value) / LABEL_GRID,
    );
  }
  const tile = slot.kind === 'surface' ? SURFACES[slot.surface].tileMetres : 1;
  // Hand-made UVs on a textured surface are in metres, so the weave keeps its real scale.
  if (part.uv) return part.uv.map((value) => value / tile);
  const out: number[] = [];
  const p = part.position;
  const n = part.normal;
  for (let i = 0; i < count; i += 1) {
    const x = p[i * 3] ?? 0;
    const y = p[i * 3 + 1] ?? 0;
    const z = p[i * 3 + 2] ?? 0;
    const ax = Math.abs(n[i * 3] ?? 0);
    const ay = Math.abs(n[i * 3 + 1] ?? 0);
    const az = Math.abs(n[i * 3 + 2] ?? 0);
    // Project on the plane the normal faces most; the grain axis, when it lies in that plane, goes on v.
    const coord = { x, y, z };
    let [ua, va]: ['x' | 'y' | 'z', 'x' | 'y' | 'z'] =
      ax >= ay && ax >= az ? ['z', 'y'] : ay >= az ? ['x', 'z'] : ['x', 'y'];
    if (ua === (part.grain ?? 'x')) [ua, va] = [va, ua];
    const u = coord[ua];
    const v = coord[va];
    out.push(u / tile, v / tile);
  }
  return out;
}

export interface BuildResult {
  readonly glb: Uint8Array;
  readonly triangles: number;
  readonly materials: number;
  readonly size: [number, number, number];
}

/** Builds the GLB in memory. The pivot is the floor centre of the bounding box, unless `recentre` is off. */
export async function buildGlb(
  name: string,
  list: readonly Part[],
  recentre = true,
): Promise<BuildResult> {
  const doc = new Document();
  const buffer = doc.createBuffer();
  // Bounds, for the pivot.
  const min = [Infinity, Infinity, Infinity];
  const max = [-Infinity, -Infinity, -Infinity];
  for (const part of list) {
    for (let i = 0; i < part.position.length; i += 3) {
      for (let a = 0; a < 3; a += 1) {
        const value = part.position[i + a] ?? 0;
        min[a] = Math.min(min[a] ?? 0, value);
        max[a] = Math.max(max[a] ?? 0, value);
      }
    }
  }
  const offset = recentre
    ? [-((min[0] ?? 0) + (max[0] ?? 0)) / 2, -(min[1] ?? 0), -((min[2] ?? 0) + (max[2] ?? 0)) / 2]
    : [0, 0, 0];

  const groups = new Map<string, { slot: Slot; parts: Part[] }>();
  for (const part of list) {
    const { id, slot } = slotOf(part.material);
    const group = groups.get(id) ?? { slot, parts: [] };
    group.parts.push(part);
    groups.set(id, group);
  }

  const textures = new Map<string, Texture>();
  const texture = (key: string, image: Buffer, mime: string): Texture => {
    const existing = textures.get(key);
    if (existing) return existing;
    const made = doc.createTexture(key).setImage(new Uint8Array(image)).setMimeType(mime);
    textures.set(key, made);
    return made;
  };

  const mesh = doc.createMesh(name);
  let triangles = 0;
  for (const { slot, parts } of groups.values()) {
    let material: Material;
    if (slot.kind === 'palette') {
      const images = await paletteImages();
      const usesGlow = parts.some((part) => {
        const swatch = part.material.split(':')[1] ?? '';
        return isSwatchId(swatch) && glows(swatch);
      });
      const orm = texture('kit-palette-orm', images.orm, 'image/png');
      material = doc
        .createMaterial('kit-palette')
        .setBaseColorTexture(texture('kit-palette-colour', images.colour, 'image/png'))
        .setMetallicRoughnessTexture(orm)
        .setRoughnessFactor(1)
        .setMetallicFactor(1);
      if (usesGlow) {
        material
          .setEmissiveTexture(texture('kit-palette-glow', images.glow, 'image/png'))
          .setEmissiveFactor([1, 1, 1]);
      }
    } else if (slot.kind === 'surface') {
      const images = await surfaceImages(slot.surface);
      const orm = texture(`${slot.surface}-orm`, images.orm, 'image/webp');
      const def: SurfaceDef = SURFACES[slot.surface];
      const library: LibraryMaterial | undefined =
        def.material === undefined ? undefined : MATERIAL_LIBRARY[def.material];
      // A neutral surface worn with no tint wears its library colour.
      const tintHex =
        slot.tint !== null
          ? SWATCHES[slot.tint].colour
          : def.mode === 'neutral'
            ? library?.colour
            : undefined;
      const tint = tintHex === undefined ? [1, 1, 1] : linearOf(tintHex);
      // Neutral maps sit near 0.84 (214/255): lift the factor so the tint lands on its swatch.
      const lift = def.mode === 'neutral' ? 1 / srgbToLinear(214 / 255) : 1;
      material = doc
        .createMaterial(slot.tint ? `${slot.surface}-${slot.tint}` : slot.surface)
        .setBaseColorTexture(texture(`${slot.surface}-colour`, images.colour, 'image/webp'))
        .setBaseColorFactor([
          Math.min(1, (tint[0] ?? 1) * lift),
          Math.min(1, (tint[1] ?? 1) * lift),
          Math.min(1, (tint[2] ?? 1) * lift),
          1,
        ])
        .setNormalTexture(texture(`${slot.surface}-normal`, images.normal, 'image/webp'))
        .setMetallicRoughnessTexture(orm)
        .setRoughnessFactor(1)
        .setMetallicFactor(def.metal ?? 0);
      // Fabric catches a soft rim of light (MAT-005): its own colour, lifted a third of the way to white.
      if (library?.sheen !== undefined) {
        const sheen = doc
          .createExtension(KHRMaterialsSheen)
          .createSheen()
          .setSheenColorFactor([
            0.3 + (tint[0] ?? 1) * 0.7,
            0.3 + (tint[1] ?? 1) * 0.7,
            0.3 + (tint[2] ?? 1) * 0.7,
          ])
          .setSheenRoughnessFactor(library.sheen.roughness);
        material.setExtension('KHR_materials_sheen', sheen);
      }
    } else if (slot.kind === 'glass') {
      const glass: LibraryMaterial = MATERIAL_LIBRARY[`glass-${slot.strength}`];
      const [r, g, b] = linearOf(glass.colour);
      material = doc
        .createMaterial(`glass-${slot.strength}`)
        .setBaseColorFactor([r, g, b, glass.glass?.opacity ?? 0.22])
        .setAlphaMode('BLEND')
        .setRoughnessFactor(glass.roughness)
        .setMetallicFactor(0)
        .setDoubleSided(true);
    } else {
      material = doc
        .createMaterial(`kit-labels-${slot.atlas}`)
        .setBaseColorTexture(
          texture(`kit-labels-${slot.atlas}`, await labelAtlas(slot.atlas), 'image/webp'),
        )
        .setRoughnessFactor(0.55)
        .setMetallicFactor(0);
    }

    const position: number[] = [];
    const normal: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    for (const part of parts) {
      const base = position.length / 3;
      for (let i = 0; i < part.position.length; i += 3) {
        position.push(
          (part.position[i] ?? 0) + (offset[0] ?? 0),
          (part.position[i + 1] ?? 0) + (offset[1] ?? 0),
          (part.position[i + 2] ?? 0) + (offset[2] ?? 0),
        );
      }
      normal.push(...part.normal);
      uv.push(...uvsOf(part, slot));
      for (const value of part.index) index.push(value + base);
    }
    triangles += index.length / 3;
    const accessor = (type: 'VEC3' | 'VEC2' | 'SCALAR', array: TypedArray) =>
      doc.createAccessor().setType(type).setArray(array).setBuffer(buffer);
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(position)))
      .setAttribute('NORMAL', accessor('VEC3', new Float32Array(normal)))
      .setAttribute('TEXCOORD_0', accessor('VEC2', new Float32Array(uv)))
      .setIndices(
        accessor(
          'SCALAR',
          position.length / 3 > 65535 ? new Uint32Array(index) : new Uint16Array(index),
        ),
      )
      .setMaterial(material);
    mesh.addPrimitive(primitive);
  }
  const node = doc.createNode(name).setMesh(mesh);
  const scene = doc.createScene(name).addChild(node);
  doc.getRoot().setDefaultScene(scene);
  const { min: bMin, max: bMax } = getBounds(scene);
  const io = await gltfIO();
  const glb = await io.writeBinary(doc);
  const r = (v: number): number => Math.round(v * 1000) / 1000;
  return {
    glb,
    triangles,
    materials: groups.size,
    size: [
      r((bMax[0] ?? 0) - (bMin[0] ?? 0)),
      r((bMax[1] ?? 0) - (bMin[1] ?? 0)),
      r((bMax[2] ?? 0) - (bMin[2] ?? 0)),
    ],
  };
}

/** Writes the candidate file and its facts; returns the path from the repository root. */
export async function writeCandidate(id: string, result: BuildResult): Promise<string> {
  const dir = repoFile(`${CANDIDATES_DIR}/${id}`);
  mkdirSync(dir, { recursive: true });
  const file = join(dir, `${id}.glb`);
  writeFileSync(file, result.glb);
  const facts = {
    id,
    file: `assets/gallery/candidates/${id}/${id}.glb`,
    bytes: statSync(file).size,
    triangles: result.triangles,
    materials: result.materials,
    size: result.size,
  };
  await writeJson(`${CANDIDATES_DIR}/${id}/facts.json`, facts);
  return facts.file;
}
