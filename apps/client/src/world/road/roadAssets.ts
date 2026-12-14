/**
 * The approved CC0 road textures, streamed in after the street is drawn.
 *
 * Poly Haven `clean_asphalt` and `concrete_pavement_02` (CC0, approved by the
 * main coordinator, logged in `ASSETS.csv`), compressed to KTX2 and served
 * from `/assets/road/`. They are not part of the first load: the road draws at
 * once on its generated maps, and this swaps the real ones in through
 * `setRoadMaterialSet` when they arrive. If anything fails, the generated maps
 * simply stay, which is the fallback the hook exists for.
 *
 * The granite tile and the grate from the same approval are not used: the
 * tile reads as dark paving rather than a kerb stone, and the grate carries a
 * maker's lettering cast into the iron. The kit's own kerb and grate stay.
 */

import {
  RepeatWrapping,
  SRGBColorSpace,
  NoColorSpace,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { KTX2Loader } from 'three/examples/jsm/loaders/KTX2Loader.js';
import { ROAD_ASSETS } from '@roomate/content';
import { setRoadMaterialSet } from './roadMaterials.ts';

let started: Promise<void> | null = null;

function prepared(texture: Texture, colour: boolean, metres: number): Texture {
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = colour ? SRGBColorSpace : NoColorSpace;
  texture.repeat.set(1 / metres, 1 / metres);
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

/** Start streaming the real road textures, once per page. */
export function streamRoadAssets(renderer: WebGLRenderer): Promise<void> {
  if (started) return started;
  const loader = new KTX2Loader()
    .setTranscoderPath(ROAD_ASSETS.transcoderPath)
    .detectSupport(renderer);
  const load = (file: string): Promise<Texture> => loader.loadAsync(`${ROAD_ASSETS.path}${file}`);
  started = (async () => {
    for (const [id, set] of Object.entries(ROAD_ASSETS.sets) as [
      keyof typeof ROAD_ASSETS.sets,
      (typeof ROAD_ASSETS.sets)[keyof typeof ROAD_ASSETS.sets],
    ][]) {
      try {
        const [map, roughnessMap, normalMap] = await Promise.all([
          load(set.color),
          load(set.rough),
          load(set.normal),
        ]);
        setRoadMaterialSet({
          [id]: {
            map: prepared(map, true, set.metres),
            roughnessMap: prepared(roughnessMap, false, set.metres),
            normalMap: prepared(normalMap, false, set.metres),
          },
        });
      } catch {
        /* The generated maps stay: the street is already drawn on them. */
      }
    }
  })();
  return started;
}
