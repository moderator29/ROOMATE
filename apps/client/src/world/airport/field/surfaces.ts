/**
 * The airport's real surfaces: approved CC0 sets fetched by
 * `tools/airport/fetch-surfaces.ts` (cast concrete for the apron, asphalt
 * for the runway and taxiways, grass for the field, polished terrazzo for
 * the terminal floor), each a colour, normal and roughness map in WebP.
 *
 * Loaded only when the airport is drawn. Every mesh that uses them carries
 * UVs in metres, so a set's repeat is one over its tile size; a material is
 * shared by every mesh with the same set and tile. Until a map arrives the
 * surface shows its plain base colour, and a failed fetch leaves it so.
 */

import {
  Color,
  MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  Vector2,
  type Texture,
} from 'three';

export type SurfaceSet = 'concrete' | 'asphalt' | 'grass' | 'terrazzo';

const BASE = '/assets/airport/surfaces';

/** What each set looks like before its maps arrive, and how it shines. */
const LOOK: Readonly<Record<SurfaceSet, { colour: string; roughness: number; normal: number }>> = {
  concrete: { colour: '#b9b6ae', roughness: 1, normal: 0.8 },
  asphalt: { colour: '#55575a', roughness: 1, normal: 0.9 },
  grass: { colour: '#7d8a52', roughness: 1, normal: 0.7 },
  terrazzo: { colour: '#e6e3dc', roughness: 0.55, normal: 0.25 },
};

const loader = new TextureLoader();
const textures = new Map<string, Texture>();
const materials = new Map<string, MeshStandardMaterial>();

function map(set: SurfaceSet, which: 'color' | 'normal' | 'rough', tile: number): Texture {
  const key = `${set}:${which}:${tile}`;
  const found = textures.get(key);
  if (found !== undefined) return found;
  const texture = loader.load(`${BASE}/${set}/${which}.webp`);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / tile, 1 / tile);
  texture.anisotropy = 8;
  texture.colorSpace = which === 'color' ? SRGBColorSpace : NoColorSpace;
  textures.set(key, texture);
  return texture;
}

/**
 * The material for a set at a tile size in metres, tinted. `polish` lowers
 * the roughness (a polished floor reflects the sky's light); `lift` brightens a
 * scan that is darker than the surface should read.
 */
export function surfaceMaterial(
  set: SurfaceSet,
  tile: number,
  options: { readonly tint?: string; readonly polish?: number; readonly lift?: number } = {},
): MeshStandardMaterial {
  const key = `${set}:${tile}:${options.tint ?? ''}:${options.polish ?? 0}:${options.lift ?? 1}`;
  const found = materials.get(key);
  if (found !== undefined) return found;
  const look = LOOK[set];
  const material = new MeshStandardMaterial({
    color: new Color(options.tint ?? '#ffffff').multiplyScalar(options.lift ?? 1),
    map: map(set, 'color', tile),
    normalMap: map(set, 'normal', tile),
    normalScale: new Vector2(look.normal, look.normal),
    roughnessMap: map(set, 'rough', tile),
    roughness: Math.max(0.05, look.roughness - (options.polish ?? 0)),
    metalness: 0,
  });
  materials.set(key, material);
  return material;
}

/** Let go of every texture and material, when the airport is left. */
export function disposeSurfaces(): void {
  for (const texture of textures.values()) texture.dispose();
  for (const material of materials.values()) material.dispose();
  textures.clear();
  materials.clear();
}
