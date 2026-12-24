/**
 * The approved CC0 road textures, streamed in after the street is drawn.
 *
 * Poly Haven `clean_asphalt` and `concrete_pavement_02` (CC0, approved by the
 * main coordinator, logged in `ASSETS.csv`), compressed to KTX2 and served
 * from `/assets/road/`. The road opens on their small copies, and the whole
 * ones take their place through `setRoadMaterialSet` once he is in the street
 * (`render/openingPicture.ts`). If anything fails, the generated maps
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
import { ktx2LoaderFor } from '../../perf/gltfLoaders.ts';
import { ROAD_ASSETS, SEED_DISTRICT, firstSetOf } from '@roomate/content';
import { openingPacked } from '../../render/openingPicture.ts';
import { setRoadMaterialSet } from './roadMaterials.ts';
import type { SurfaceMaps } from './roadTextures.ts';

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

type RoadSet = keyof typeof ROAD_ASSETS.sets;

async function lay(id: RoadSet, load: (url: string) => Promise<Texture>): Promise<void> {
  const files = ROAD_ASSETS.sets[id];
  let maps: SurfaceMaps | null = null;
  const map = (file: string, name: keyof SurfaceMaps): Promise<Texture> =>
    openingPacked(
      `${ROAD_ASSETS.path}${file}`,
      firstSetOf(SEED_DISTRICT),
      load,
      (texture) => prepared(texture, name === 'map', files.metres),
      (whole) => {
        if (maps === null) return;
        maps = { ...maps, [name]: whole };
        setRoadMaterialSet({ [id]: maps });
      },
    );
  const [colour, roughnessMap, normalMap] = await Promise.all([
    map(files.color, 'map'),
    map(files.rough, 'roughnessMap'),
    map(files.normal, 'normalMap'),
  ]);
  maps = { map: colour, roughnessMap, normalMap };
  setRoadMaterialSet({ [id]: maps });
}

/** Start streaming the real road textures, once per page. */
export function streamRoadAssets(renderer: WebGLRenderer): Promise<void> {
  const load = (url: string): Promise<Texture> => ktx2LoaderFor(renderer).loadAsync(url);
  started ??= Promise.allSettled(
    /* The generated maps stay where one fails: the street is already drawn on them. */
    (Object.keys(ROAD_ASSETS.sets) as RoadSet[]).map((id) => lay(id, load)),
  ).then(() => undefined);
  return started;
}
