/**
 * The interiors' real surfaces, loaded once and shared (`INTERIOR_TEXTURES`).
 *
 * A set is asked for when a floor or a wall first needs it and arrives a
 * moment later: three swaps the image in when it lands, so the first frame
 * draws the generated colour and the next ones draw oak, stone and plaster.
 * Every map tiles in world metres (`worldMapped`), so a board is the same
 * size in a cupboard and in a hall, and walls need no UVs of their own.
 */

import {
  type MeshStandardMaterial,
  NoColorSpace,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
} from 'three';
import { INTERIOR_TEXTURES, interiorTextureUrl, type InteriorTextureId } from '@roomate/content';

export interface InteriorTextureSet {
  readonly map: Texture;
  readonly normalMap: Texture;
  readonly roughnessMap: Texture;
}

/** Sets worn by curved things, whose UVs come with them in metres. */
export const OWN_UVS: ReadonlySet<InteriorTextureId> = new Set(['velvet', 'leather']);

const loader = new TextureLoader();
const sets = new Map<InteriorTextureId, InteriorTextureSet>();

function tiled(url: string, colour: boolean): Texture {
  const texture = loader.load(url);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.anisotropy = 8;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  return texture;
}

/** The maps of one set, loading on first ask. */
export function interiorTextureSet(id: InteriorTextureId): InteriorTextureSet {
  const found = sets.get(id);
  if (found) return found;
  const set = {
    map: tiled(interiorTextureUrl(id, 'color'), !INTERIOR_TEXTURES[id].grain),
    normalMap: tiled(interiorTextureUrl(id, 'normal'), false),
    roughnessMap: tiled(interiorTextureUrl(id, 'rough'), false),
  };
  if (OWN_UVS.has(id)) {
    /* Cushions and cloth carry their UVs in metres: one tile of weave is this many. */
    const { metres } = INTERIOR_TEXTURES[id];
    for (const map of Object.values(set)) map.repeat.set(1 / metres, 1 / metres);
  }
  sets.set(id, set);
  return set;
}

/**
 * Maps the material's textures from the world position rather than the
 * mesh's UVs: the floor plane for a face that looks up or down, the wall's
 * own plane for one that looks sideways. `metres` is one tile.
 */
export function worldMapped(
  shader: { vertexShader: string; uniforms: Record<string, { value: unknown }> },
  metres: number,
): void {
  shader.uniforms['uWorldTile'] = { value: 1 / metres };
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nuniform float uWorldTile;')
    .replace(
      '#include <uv_vertex>',
      `#include <uv_vertex>
       {
         vec3 wp = (modelMatrix * vec4(position, 1.0)).xyz;
         vec3 wn = abs(normalize(mat3(modelMatrix) * normal));
         vec2 wuv = wn.y > 0.7 ? wp.xz : (wn.x > wn.z ? wp.zy : wp.xy);
         wuv *= uWorldTile;
         #ifdef USE_MAP
           vMapUv = wuv;
         #endif
         #ifdef USE_NORMALMAP
           vNormalMapUv = wuv;
         #endif
         #ifdef USE_ROUGHNESSMAP
           vRoughnessMapUv = wuv;
         #endif
       }`,
    );
}

/** Puts a set's maps on a material. */
export function dressInterior(material: MeshStandardMaterial, id: InteriorTextureId): void {
  const set = interiorTextureSet(id);
  material.map = set.map;
  material.normalMap = set.normalMap;
  material.roughnessMap = set.roughnessMap;
  material.roughness = 1;
  material.needsUpdate = true;
}
