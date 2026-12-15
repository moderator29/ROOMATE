/**
 * Real PBR materials, at the size the device can carry (`HIGH-GEN-UPGRADE`
 * items 1 and 9).
 *
 * A set (`PBR_SETS`) is three WebP maps: colour, an OpenGL normal map and
 * `orm` (occlusion, roughness, metalness in R, G, B, the channels three reads
 * them from). `TEXTURE_LADDER` picks 1k for phones and 2k for desktops. Each
 * size of each set is fetched once per session; a material wears its own
 * clones, so it can tile at its own scale while the image itself is uploaded
 * to the GPU once.
 */

import {
  LinearSRGBColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  TextureLoader,
  type MeshStandardMaterial,
  type Texture,
} from 'three';
import { PBR_SETS, pbrUrl, type PbrSetId, type TextureSize } from '@roomate/content';

export interface PbrMaps {
  readonly color: Texture;
  readonly normal: Texture;
  readonly orm: Texture;
}

const loaded = new Map<string, Promise<PbrMaps>>();
const loader = new TextureLoader();

/** One set at one size, fetched once for the session. */
export function loadPbrSet(id: PbrSetId, size: TextureSize): Promise<PbrMaps> {
  const key = `${id}@${size}`;
  const known = loaded.get(key);
  if (known !== undefined) return known;
  const made = Promise.all([
    loader.loadAsync(pbrUrl(id, size, 'color')),
    loader.loadAsync(pbrUrl(id, size, 'normal')),
    loader.loadAsync(pbrUrl(id, size, 'orm')),
  ]).then(([color, normal, orm]) => {
    color.colorSpace = SRGBColorSpace;
    normal.colorSpace = LinearSRGBColorSpace;
    orm.colorSpace = LinearSRGBColorSpace;
    return { color, normal, orm };
  });
  made.catch(() => loaded.delete(key));
  loaded.set(key, made);
  return made;
}

export interface Wear {
  /** The surface's size in metres along U and V, so one tile is the set's `tileMetres`. */
  readonly metres: readonly [number, number];
  /** Anisotropic filtering: the renderer's maximum, capped by the caller per tier. */
  readonly anisotropy?: number;
  /** Strength of the normal map; 1 is as scanned. */
  readonly normalScale?: number;
}

/**
 * Put a set on a standard material. Roughness and metalness come from the
 * map, so the material's own values become multipliers of 1.
 */
export function wearPbr(
  material: MeshStandardMaterial,
  id: PbrSetId,
  maps: PbrMaps,
  wear: Wear,
): void {
  const tile = PBR_SETS[id].tileMetres;
  const repeat: readonly [number, number] = [wear.metres[0] / tile, wear.metres[1] / tile];
  const dress = (texture: Texture): Texture => {
    const copy = texture.clone();
    copy.wrapS = RepeatWrapping;
    copy.wrapT = RepeatWrapping;
    copy.repeat.set(repeat[0], repeat[1]);
    copy.anisotropy = wear.anisotropy ?? 4;
    copy.needsUpdate = true;
    return copy;
  };
  material.map = dress(maps.color);
  material.normalMap = dress(maps.normal);
  material.normalScale.set(wear.normalScale ?? 1, wear.normalScale ?? 1);
  const orm = dress(maps.orm);
  material.aoMap = orm;
  material.roughnessMap = orm;
  material.metalnessMap = orm;
  material.roughness = 1;
  material.metalness = 1;
  material.needsUpdate = true;
}
