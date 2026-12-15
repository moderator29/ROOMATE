/**
 * The Row's pavements in real paving slabs.
 *
 * The street's paving batch is dressed by a generated grain and then a
 * streamed grain (`render/surfaceMaps.ts`), which reads as a texture on a
 * grey box from the kerb. Once the render foundation's baked PavingStones150
 * set (`paving-slabs`, CC0) is in, its colour, normal and roughness go on the
 * same material, tiled in metres by the street's own patch. The colour is
 * taken as a grain, so the slab picture rides on the pavement's own colour
 * the way the streamed grain did. The material is marked so the streamer
 * does not put its grain back over it.
 */

import { useEffect } from 'react';
import { MeshStandardMaterial, RepeatWrapping, type Texture } from 'three';
import { PBR_SETS } from '@roomate/content';
import { useAnisotropy, usePbrSet } from '../../render/foundation/hooks.ts';
import { materialForBatch } from '../districtMaterials.ts';

export function RowPaving(): null {
  const maps = usePbrSet('paving-slabs');
  const anisotropy = useAnisotropy();
  useEffect(() => {
    const material = materialForBatch('paving');
    if (maps === null || !(material instanceof MeshStandardMaterial)) return;
    const tiled = (texture: Texture): Texture => {
      const copy = texture.clone();
      copy.wrapS = RepeatWrapping;
      copy.wrapT = RepeatWrapping;
      copy.anisotropy = anisotropy;
      copy.needsUpdate = true;
      return copy;
    };
    const made = [tiled(maps.color), tiled(maps.normal), tiled(maps.orm)] as const;
    const [color, normal, orm] = made;
    material.map = color;
    material.normalMap = normal;
    material.normalScale.set(1, 1);
    /* Three reads roughness from the green channel, which is where ORM keeps it. */
    material.roughnessMap = orm;
    material.roughness = 1;
    material.defines = { ...material.defines, ROOMATE_GRAIN: '' };
    material.userData.roomatePbr = true;
    const tiles = material.userData.roomateTiles as { value: number } | undefined;
    if (tiles !== undefined) tiles.value = 1 / PBR_SETS['paving-slabs'].tileMetres;
    material.needsUpdate = true;
    return () => {
      for (const texture of made) texture.dispose();
    };
  }, [maps, anisotropy]);
  return null;
}
