/**
 * Streams the mall floor's real terrazzo (`MALL_FLOOR_SURFACE`) once the
 * mall is mounted. The first frames show the drawn terrazzo; when the two
 * KTX2 maps arrive they replace it on the public floor's material in place,
 * so nothing waits and nothing is rebuilt. Bytes are spent only by players
 * who walk in.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture } from 'three';
import { MALL_FLOOR_SURFACE } from '@roomate/content';
import { ktx2LoaderFor } from '../../perf/gltfLoaders.ts';
import { mallMaterials } from './mallMaterials.ts';

function tile(texture: Texture): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(1 / MALL_FLOOR_SURFACE.tileMetres, 1 / MALL_FLOOR_SURFACE.tileMetres);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function MallSurfaces(): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    let live = true;
    const loader = ktx2LoaderFor(gl);
    const base = MALL_FLOOR_SURFACE.base;
    void Promise.all([
      loader.loadAsync(`${base}/color.ktx2`),
      loader.loadAsync(`${base}/normal.ktx2`),
    ])
      .then(([colour, normal]) => {
        const floor = mallMaterials().byKey.floor;
        if (!live || !(floor instanceof MeshStandardMaterial)) {
          colour.dispose();
          normal.dispose();
          return;
        }
        colour.colorSpace = SRGBColorSpace;
        floor.map = tile(colour);
        floor.normalMap = tile(normal);
        floor.normalScale.set(MALL_FLOOR_SURFACE.normalScale, MALL_FLOOR_SURFACE.normalScale);
        floor.needsUpdate = true;
      })
      .catch(() => {
        /* The drawn terrazzo stays: the floor is still a floor without its download. */
      });
    return () => {
      live = false;
    };
  }, [gl]);
  return null;
}
