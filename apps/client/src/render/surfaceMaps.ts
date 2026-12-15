/**
 * The street's real surfaces: CC0 grain, normal and roughness maps, as KTX2.
 *
 * Streamed after first load (`SurfaceStreamer`), so the first frame is the
 * generated grain and the 8 MB first-load budget is untouched; a second or
 * two later tarmac, slabs and plaster each take their own surface. Baked by
 * `tools/textures/bake-surfaces.ts` from ambientCG sets logged in ASSETS.csv.
 */

import { type Material, MeshStandardMaterial, RepeatWrapping, type Texture } from 'three';
import { SURFACES, type SurfaceId } from '@roomate/content';

export interface SurfaceSet {
  readonly grain: Texture;
  readonly normal: Texture;
  readonly rough: Texture;
}

const sets = new Map<SurfaceId, SurfaceSet>();

/** Where the baked maps are served from. */
export const SURFACE_BASE = '/assets/textures/surfaces';
/** The basis transcoder three's KTX2 loader needs. */
export const BASIS_BASE = '/assets/basis/';

/** Ready the three maps of a set for tiling, and keep it. */
export function keepSurface(id: SurfaceId, set: SurfaceSet): void {
  for (const texture of [set.grain, set.normal, set.rough]) {
    texture.wrapS = RepeatWrapping;
    texture.wrapT = RepeatWrapping;
    texture.anisotropy = 8;
    texture.needsUpdate = true;
  }
  sets.set(id, set);
}

/**
 * Put a surface's maps on a material, if they have arrived.
 *
 * The grain replaces the generated one; it is stored mid-grey, which the
 * `ROOMATE_GRAIN` define brings back to one so the instance's own colour
 * comes through. The tile uniform the detail patch reads is updated in
 * place, so nothing is recompiled for the new scale — only for the maps.
 */
export function dressIfLoaded(material: Material, id: SurfaceId | undefined): void {
  if (id === undefined || !(material instanceof MeshStandardMaterial)) return;
  /* A material already wearing a baked PBR set (`world/city/RowPaving.tsx`) keeps it. */
  if (material.userData.roomatePbr === true) return;
  const set = sets.get(id);
  if (set === undefined) return;
  const look = SURFACES[id];
  material.map = set.grain;
  material.normalMap = set.normal;
  material.normalScale.set(look.normalScale, look.normalScale);
  material.roughnessMap = set.rough;
  material.roughness = look.roughness / 0.75;
  material.defines = { ...material.defines, ROOMATE_GRAIN: '' };
  const tiles = material.userData.roomateTiles as { value: number } | undefined;
  if (tiles !== undefined) tiles.value = 1 / look.metresPerTile;
  material.needsUpdate = true;
}
