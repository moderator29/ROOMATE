/**
 * Streams the mall's real surfaces once the mall is mounted: the floor's
 * terrazzo (`MALL_FLOOR_SURFACE`) on the public floor and the shops' floors,
 * and the plaster (`MALL_WALL_SURFACE`) on every wall and soffit. The first
 * frames show the drawn textures; when the KTX2 maps arrive they replace
 * them on the materials in place. The columns, counters and the food
 * court's feature wall take the baked PBR sets (`MALL_PBR`) the same way, so nothing waits and nothing is rebuilt.
 * Bytes are spent only by players who walk in.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { Color, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import {
  MALL_FLOOR_SURFACE,
  MALL_LIGHT,
  MALL_PBR,
  MALL_WALL_SURFACE,
  TEXTURE_LADDER,
} from '@roomate/content';
import { loadPbrSet, wearPbr } from '../../render/foundation/pbr.ts';
import { useGraphicsTier } from '../../render/graphicsTier.ts';
import { ktx2LoaderFor } from '../../perf/gltfLoaders.ts';
import { mallMaterials } from './mallMaterials.ts';

function tile(texture: Texture, metres: number): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function MallSurfaces(): null {
  const gl = useThree((state) => state.gl);
  const { tier } = useGraphicsTier();
  const size = TEXTURE_LADDER[tier];

  /* Stone and timber in the baked PBR sets, at this device's size. */
  useEffect(() => {
    let live = true;
    for (const [key, dress] of Object.entries(MALL_PBR) as [
      keyof typeof MALL_PBR,
      (typeof MALL_PBR)[keyof typeof MALL_PBR],
    ][]) {
      loadPbrSet(dress.set, size)
        .then((maps) => {
          const material = mallMaterials().byKey[key];
          if (!live || !(material instanceof MeshStandardMaterial)) return;
          /* The mall's UVs are metres, so a one-metre surface is the set's own tiling. */
          wearPbr(material, dress.set, maps, { metres: [1, 1], normalScale: dress.normalScale });
          material.color.set(dress.tint);
        })
        .catch(() => {
          /* The drawn stand-in stays. */
        });
    }
    return () => {
      live = false;
    };
  }, [size]);

  useEffect(() => {
    let live = true;
    const loader = ktx2LoaderFor(gl);
    const floorBase = MALL_FLOOR_SURFACE.base;
    void Promise.all([
      loader.loadAsync(`${floorBase}/color.ktx2`),
      loader.loadAsync(`${floorBase}/normal.ktx2`),
    ])
      .then(([colour, normal]) => {
        if (!live) {
          colour.dispose();
          normal.dispose();
          return;
        }
        colour.colorSpace = SRGBColorSpace;
        const metres = MALL_FLOOR_SURFACE.tileMetres;
        const scale = MALL_FLOOR_SURFACE.normalScale;
        for (const key of ['floor', 'unitFloor'] as const) {
          const material = mallMaterials().byKey[key];
          if (!(material instanceof MeshStandardMaterial)) continue;
          material.map = tile(colour, metres);
          material.normalMap = tile(normal, metres);
          material.normalScale.set(scale, scale);
          material.color.set(key === 'floor' ? MALL_LIGHT.floorTint : '#ffffff');
          material.needsUpdate = true;
        }
      })
      .catch(() => {
        /* The drawn terrazzo stays: the floor is still a floor without its download. */
      });
    const wallBase = MALL_WALL_SURFACE.base;
    void Promise.all([
      loader.loadAsync(`${wallBase}/grain.ktx2`),
      loader.loadAsync(`${wallBase}/normal.ktx2`),
    ])
      .then(([grain, normal]) => {
        const plaster = mallMaterials().byKey.plaster;
        if (!live || !(plaster instanceof MeshStandardMaterial)) {
          grain.dispose();
          normal.dispose();
          return;
        }
        const metres = MALL_WALL_SURFACE.tileMetres;
        const scale = MALL_WALL_SURFACE.normalScale;
        plaster.map = tile(grain, metres);
        plaster.normalMap = tile(normal, metres);
        plaster.normalScale.set(scale, scale);
        /* The grain is stored mid-grey: doubling the tint brings its mean back to the tint. */
        plaster.color = new Color(MALL_WALL_SURFACE.tint).multiplyScalar(2);
        plaster.needsUpdate = true;
      })
      .catch(() => {
        /* The flat plaster stays. */
      });
    return () => {
      live = false;
    };
  }, [gl]);
  return null;
}
