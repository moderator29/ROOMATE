/**
 * The Row's pavements in real paving slabs.
 *
 * The street's paving batch is dressed by a generated grain and then a
 * streamed grain (`render/surfaceMaps.ts`), which reads as a texture on a
 * grey box from the kerb. The render foundation's baked PavingStones150 set
 * (`paving-slabs`, CC0) goes on the same material, colour, normal and
 * roughness, small copies first (`render/openingPicture.ts`), tiled in metres by the street's own patch. The colour is
 * taken as a grain, so the slab picture rides on the pavement's own colour
 * the way the streamed grain did. The material is marked so the streamer
 * does not put its grain back over it.
 */

import { useEffect } from 'react';
import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import {
  PBR_SETS,
  SEED_DISTRICT,
  TEXTURE_LADDER,
  firstCopyOf,
  firstSetOf,
  pbrUrl,
  type TextureSize,
} from '@roomate/content';
import { useAnisotropy } from '../../render/foundation/hooks.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { openedPicture } from '../../render/openingPicture.ts';
import { materialForBatch } from '../districtMaterials.ts';

const SLABS = 'paving-slabs';
const MAPS = ['color', 'normal', 'orm'] as const;

/** Fetched once a session, at the size of the device that first asked. */
let slabs: Promise<Texture[]> | null = null;

function fetchSlabs(size: TextureSize): Promise<Texture[]> {
  return Promise.all(
    MAPS.map(async (map) => {
      const texture = await openedPicture(
        pbrUrl(SLABS, size, map),
        firstSetOf(SEED_DISTRICT),
        /* One small copy does for every size: they are the same picture. */
        firstCopyOf(pbrUrl(SLABS, '1k', map)),
      );
      texture.wrapS = RepeatWrapping;
      texture.wrapT = RepeatWrapping;
      if (map === 'color') texture.colorSpace = SRGBColorSpace;
      return texture;
    }),
  );
}

export function RowPaving(): null {
  const { tier } = useGraphicsTier();
  const anisotropy = useAnisotropy();
  useEffect(() => {
    slabs ??= fetchSlabs(TEXTURE_LADDER[tier]);
    slabs
      .then(([color, normal, orm]) => {
        const material = materialForBatch('paving');
        if (color === undefined || normal === undefined || orm === undefined) return;
        if (!(material instanceof MeshStandardMaterial)) return;
        for (const texture of [color, normal, orm]) texture.anisotropy = anisotropy;
        material.map = color;
        material.normalMap = normal;
        material.normalScale.set(1, 1);
        /* Three reads roughness from the green channel, which is where ORM keeps it. */
        material.roughnessMap = orm;
        material.roughness = 1;
        material.defines = { ...material.defines, ROOMATE_GRAIN: '' };
        material.userData.roomatePbr = true;
        const tiles = material.userData.roomateTiles as { value: number } | undefined;
        if (tiles !== undefined) tiles.value = 1 / PBR_SETS[SLABS].tileMetres;
        material.needsUpdate = true;
      })
      /* It keeps its own colour and grain: plainer, never missing. The next visit asks again. */
      .catch(() => {
        slabs = null;
      });
  }, [tier, anisotropy]);
  return null;
}
