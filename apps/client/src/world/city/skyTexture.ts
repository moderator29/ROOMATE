/**
 * The downtown sky panoramas `CityTowers` mirrors in its glass, loaded once a tab.
 */

import { useEffect, useState } from 'react';
import {
  EquirectangularReflectionMapping,
  SRGBColorSpace,
  TextureLoader,
  type Texture,
} from 'three';
import { CITY_SKY } from '@roomate/content';

export type SkyName = 'day' | 'golden' | 'dusk';

/*
 * A thousand pixels round is one for one what the glass can show of it
 * (`cityPhotograph.ts`); twice that was 8.4 MB sent to the card in one frame.
 */
const URLS: Readonly<Record<SkyName, string>> = {
  day: '/assets/sky/city-day-1k.webp',
  golden: '/assets/sky/city-golden-1k.webp',
  dusk: '/assets/sky/city-dusk-1k.webp',
};

const loaded = new Map<SkyName, Texture>();
const loading = new Map<SkyName, Promise<Texture>>();

/** Which panorama an hour wants. */
export function skyFor(hour: number): SkyName {
  const h = ((hour % 24) + 24) % 24;
  if (h >= CITY_SKY.dayFrom && h < CITY_SKY.dayTo) return 'day';
  if (h >= CITY_SKY.goldenFrom && h < CITY_SKY.duskFrom) return 'golden';
  if (h >= CITY_SKY.dawnFrom && h < CITY_SKY.dayFrom) return 'golden';
  return 'dusk';
}

function load(name: SkyName): Promise<Texture> {
  const held = loading.get(name);
  if (held !== undefined) return held;
  const started = new TextureLoader().loadAsync(URLS[name]).then((made) => {
    made.mapping = EquirectangularReflectionMapping;
    made.colorSpace = SRGBColorSpace;
    loaded.set(name, made);
    return made;
  });
  /* A failed fetch may be retried the next time the hour asks for it. */
  started.catch(() => loading.delete(name));
  loading.set(name, started);
  return started;
}

/** The panorama for a sky, or null until it has arrived (or if it never does). */
export function useSkyTexture(name: SkyName): Texture | null {
  const [texture, setTexture] = useState<Texture | null>(loaded.get(name) ?? null);
  useEffect(() => {
    const held = loaded.get(name);
    if (held !== undefined) {
      setTexture(held);
      return;
    }
    let cancelled = false;
    load(name)
      .then((made) => {
        if (!cancelled) setTexture(made);
      })
      /* Without the picture the street keeps its flat sky colour: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [name]);
  return texture;
}
