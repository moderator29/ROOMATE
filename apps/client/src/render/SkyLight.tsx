/**
 * Image-based light from a real sky (`docs/QUALITY-BAR.md`: "an HDRI
 * environment for image-based lighting and reflections").
 *
 * A CC0 Poly Haven sky, fetched after first load and prefiltered once, so
 * every physically based surface in the street is lit and reflects from the
 * same sky: glass shows it, wet tarmac shines with it, and the shade under
 * an awning picks up its blue. By night it is turned almost all the way
 * down, because then the lamps and windows are the light.
 */

import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import { EquirectangularReflectionMapping, PMREMGenerator, type Texture } from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { CITY_LIGHT } from '@roomate/content';

/** The sky, CC0, logged in ASSETS.csv. */
const SKY_URL = '/assets/sky/day-partly-cloudy-1k.hdr';

let prefiltered: Texture | null = null;
let raw: Texture | null = null;

export function SkyLight({ night }: { readonly night: number }): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [ready, setReady] = useState(prefiltered !== null);

  useEffect(() => {
    if (prefiltered !== null) return;
    let cancelled = false;
    new HDRLoader()
      .loadAsync(SKY_URL)
      .then((texture) => {
        texture.mapping = EquirectangularReflectionMapping;
        const pmrem = new PMREMGenerator(gl);
        prefiltered = pmrem.fromEquirectangular(texture).texture;
        pmrem.dispose();
        raw = texture;
        if (!cancelled) setReady(true);
      })
      /* Without the sky's image the street is still lit by the sun and the
         hemisphere, so a failed fetch leaves it plainer, not broken. */
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [gl]);

  useEffect(() => {
    if (!ready || prefiltered === null) return;
    scene.environment = prefiltered;
    return () => {
      scene.environment = null;
    };
  }, [ready, scene]);

  useEffect(() => {
    const day = 1 - Math.min(1, Math.max(0, night));
    scene.environmentIntensity =
      CITY_LIGHT.environmentByNight +
      (CITY_LIGHT.environmentByDay - CITY_LIGHT.environmentByNight) * day;
  }, [night, scene, ready]);

  return null;
}

/** The sky's own image, for a backdrop, once it has arrived. */
export function skyImage(): Texture | null {
  return raw;
}
