/**
 * Fetches the street's surface maps once the first frames are up, then
 * dresses every district material that wears one.
 *
 * Inside the canvas because the KTX2 loader has to ask the renderer which
 * compressed formats this GPU reads. Does nothing on the low tier.
 */

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';
import { ktx2LoaderFor } from '../perf/gltfLoaders.ts';
import { SURFACES, type SurfaceId } from '@roomate/content';
import { madeMaterials, SURFACE_OF_BATCH } from '../world/districtMaterials.ts';
import { dressIfLoaded, keepSurface, SURFACE_BASE } from './surfaceMaps.ts';

/** How long after mounting to start, so the first frames are not competing. */
const AFTER_MS = 1200;

export function SurfaceStreamer({ enabled }: { readonly enabled: boolean }): null {
  const gl = useThree((state) => state.gl);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    const timer = window.setTimeout(() => {
      const ktx = ktx2LoaderFor(gl);
      const ids = Object.keys(SURFACES) as SurfaceId[];
      void Promise.all(
        ids.map(async (id) => {
          const [grain, normal, rough] = await Promise.all([
            ktx.loadAsync(`${SURFACE_BASE}/${id}/grain.ktx2`),
            ktx.loadAsync(`${SURFACE_BASE}/${id}/normal.ktx2`),
            ktx.loadAsync(`${SURFACE_BASE}/${id}/rough.ktx2`),
          ]);
          keepSurface(id, { grain, normal, rough });
        }),
      )
        .then(() => {
          if (cancelled) return;
          for (const [batch, material] of madeMaterials()) {
            dressIfLoaded(material, SURFACE_OF_BATCH[batch]);
          }
        })
        /* A street without its surface maps is the street with its
           generated grain: still whole, so a failed fetch is not an error
           a player needs to see. */
        .catch(() => undefined);
    }, AFTER_MS);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [enabled, gl]);

  return null;
}
