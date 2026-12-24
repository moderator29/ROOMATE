/**
 * Dresses every district material in its surface: in the small copies the
 * street opens on, then in the whole maps, one at a time, once he is in it
 * (`openingPicture.ts`).
 *
 * Inside the canvas because the KTX2 loader has to ask the renderer which
 * compressed formats this GPU reads. Does nothing on the low tier.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import type { Texture } from 'three';
import { SEED_DISTRICT, firstSetOf, type SurfaceId } from '@roomate/content';
import { ktx2LoaderFor } from '../perf/gltfLoaders.ts';
import { madeMaterials, SURFACE_OF_BATCH } from '../world/districtMaterials.ts';
import { openingPacked } from './openingPicture.ts';
import {
  dressIfLoaded,
  keepSurface,
  SURFACE_BASE,
  tiledMap,
  type SurfaceSet,
} from './surfaceMaps.ts';

/** Only what something wears: the pavement has its own slabs (`world/city/RowPaving.tsx`). */
const WORN = [...new Set(Object.values(SURFACE_OF_BATCH))];

function wear(id: SurfaceId, set: SurfaceSet): void {
  keepSurface(id, set);
  for (const [batch, material] of madeMaterials()) {
    if (SURFACE_OF_BATCH[batch] === id) dressIfLoaded(material, id);
  }
}

/** Asked for once a session. */
const asked = new Set<SurfaceId>();

async function dress(id: SurfaceId, load: (url: string) => Promise<Texture>): Promise<void> {
  let set: SurfaceSet | null = null;
  const map = (name: keyof SurfaceSet): Promise<Texture> =>
    openingPacked(
      `${SURFACE_BASE}/${id}/${name}.ktx2`,
      firstSetOf(SEED_DISTRICT),
      load,
      tiledMap,
      (whole) => {
        if (set === null) return;
        set = { ...set, [name]: whole };
        wear(id, set);
      },
    );
  const [grain, normal, rough] = await Promise.all([map('grain'), map('normal'), map('rough')]);
  set = { grain, normal, rough };
  wear(id, set);
}

export function SurfaceStreamer({ enabled }: { readonly enabled: boolean }): null {
  const gl = useThree((state) => state.gl);
  useEffect(() => {
    if (!enabled) return;
    const load = (url: string): Promise<Texture> => ktx2LoaderFor(gl).loadAsync(url);
    for (const id of WORN) {
      if (asked.has(id)) continue;
      asked.add(id);
      /* A street without its surface maps is the street with its generated
         grain: still whole, so a failed fetch is not an error a player needs
         to see. The next visit asks again. */
      dress(id, load).catch(() => asked.delete(id));
    }
  }, [enabled, gl]);
  return null;
}
