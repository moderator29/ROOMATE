/**
 * The sky over a Leafy Modern lane: the founder's two references both have
 * a soft blue sky with fair-weather cumulus, so by day the backdrop is Poly
 * Haven's `kloofendal_48d_partly_cloudy_puresky` (CC0; its 1k HDR already
 * lights every scene through `SkyLight`), cut to a 2k WebP of 54 KB. Golden
 * hour and dusk share downtown's approved panoramas, so the whole city sees
 * one sunset. Fetched with the lane, never on first load.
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
import { skyFor } from '../city/skyTexture.ts';

const URLS = {
  day: '/assets/sky/leafy-day-2k.webp',
  golden: '/assets/sky/city-golden-2k.webp',
  dusk: '/assets/sky/city-dusk-2k.webp',
} as const;

const loaded = new Map<string, Texture>();

export function LeafySky({ hour, night }: { readonly hour: number; readonly night: number }): null {
  const scene = useThree((state) => state.scene);
  const name = skyFor(hour);
  const [texture, setTexture] = useState<Texture | null>(loaded.get(URLS[name]) ?? null);

  useEffect(() => {
    const url = URLS[name];
    const held = loaded.get(url);
    if (held !== undefined) {
      setTexture(held);
      return undefined;
    }
    let cancelled = false;
    new TextureLoader()
      .loadAsync(url)
      .then((made) => {
        made.mapping = EquirectangularReflectionMapping;
        made.colorSpace = SRGBColorSpace;
        loaded.set(url, made);
        if (!cancelled) setTexture(made);
      })
      /* Without the picture the lane keeps its flat sky colour: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [name]);

  /* Held every frame: `OutdoorLight` sets a flat colour whenever the hour's colour changes. */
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
