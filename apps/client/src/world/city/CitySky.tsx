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

import { useEffect, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  EquirectangularReflectionMapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import { CITY_SKY } from '@roomate/content';

type SkyName = 'day' | 'golden' | 'dusk';

const URLS: Readonly<Record<SkyName, string>> = {
  day: '/assets/sky/city-day-2k.webp',
  golden: '/assets/sky/city-golden-2k.webp',
  dusk: '/assets/sky/city-dusk-2k.webp',
};

const loaded = new Map<SkyName, Texture>();

/** Which panorama an hour wants. */
export function skyFor(hour: number): SkyName {
  const h = ((hour % 24) + 24) % 24;
  if (h >= CITY_SKY.dayFrom && h < CITY_SKY.dayTo) return 'day';
  if (h >= CITY_SKY.goldenFrom && h < CITY_SKY.duskFrom) return 'golden';
  if (h >= CITY_SKY.dawnFrom && h < CITY_SKY.dayFrom) return 'golden';
  return 'dusk';
}

export function CitySky({ hour, night }: { readonly hour: number; readonly night: number }): null {
  const scene = useThree((state) => state.scene);
  const name = skyFor(hour);
  const [texture, setTexture] = useState<Texture | null>(loaded.get(name) ?? null);

  useEffect(() => {
    const held = loaded.get(name);
    if (held !== undefined) {
      setTexture(held);
      return;
    }
    let cancelled = false;
    new TextureLoader()
      .loadAsync(URLS[name])
      .then((made) => {
        made.mapping = EquirectangularReflectionMapping;
        made.colorSpace = SRGBColorSpace;
        loaded.set(name, made);
        if (!cancelled) setTexture(made);
      })
      /* Without the picture the street keeps its flat sky colour: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [name]);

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
