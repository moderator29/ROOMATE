/**
 * A real sky over downtown: three CC0 Poly Haven panoramas as the backdrop.
 *
 * The street's sky was one flat colour, and every one of the founder's day
 * frames has a sky with depth in it (`docs/design/CITY-LEVEL.md`): clear
 * blue over the towers by day, a burning sky at golden hour, a violet dusk
 * after. These are the approved gallery skies (wide-street-01,
 * the-sky-is-on-fire, rooftop-night), cut to 2k WebP and fetched once the
 * street is open — never on first load. The light itself stays
 * `OutdoorLight`'s and `SkyLight`'s: this is only the picture behind.
 */

import { useEffect } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CITY_SKY } from '@roomate/content';
import { skyFor, useSkyTexture } from './skyTexture.ts';

export function CitySky({ hour, night }: { readonly hour: number; readonly night: number }): null {
  const scene = useThree((state) => state.scene);
  const name = skyFor(hour);
  const texture = useSkyTexture(name);

  /*
   * Held every frame, because `OutdoorLight` sets the flat colour as the
   * background whenever the hour's colour changes and the last to write wins.
   */
  useFrame(() => {
    if (texture === null) return;
    if (scene.background !== texture) scene.background = texture;
    const dark = name === 'dusk' ? Math.min(1, Math.max(0, night)) : 0;
    scene.backgroundIntensity = CITY_SKY.intensity[name] * (1 - dark * (1 - CITY_SKY.nightShare));
  });

  useEffect(
    () => () => {
      if (texture !== null && scene.background === texture) scene.background = null;
      scene.backgroundIntensity = 1;
    },
    [scene, texture],
  );

  return null;
}
