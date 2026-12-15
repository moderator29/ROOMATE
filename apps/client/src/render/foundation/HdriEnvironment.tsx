/**
 * Image-based light from an approved sky (`HIGH-GEN-UPGRADE` item 2).
 *
 * The sky's HDRI is fetched after first load, prefiltered once through
 * PMREM and kept, so every physically based surface lights and reflects from
 * the same sky: glass shows it, lacquer and wet roads shine with it. Each sky
 * is loaded once per session, whatever mounts it. Until it arrives, and if it
 * never does, the scene keeps whatever light it already had. A sky that
 * only lights the scene loads the 512 file; a sky shown as the backdrop loads
 * the sharper 1k file.
 */

import { useEffect, useState } from 'react';
import { useThree } from '@react-three/fiber';
import {
  EquirectangularReflectionMapping,
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { hdriUrl, type HdriId, type HdriSize } from '@roomate/content';

interface Sky {
  /** Prefiltered, for `scene.environment`. */
  readonly light: Texture;
  /** The equirectangular image, for a backdrop. */
  readonly image: Texture;
}

const skies = new Map<string, Promise<Sky>>();

/** One sky at one size, loaded and prefiltered once for the session. */
export function loadSky(gl: WebGLRenderer, id: HdriId, size: HdriSize = '1k'): Promise<Sky> {
  const key = `${id}:${size}`;
  const known = skies.get(key);
  if (known !== undefined) return known;
  const made = new HDRLoader().loadAsync(hdriUrl(id, size)).then((image) => {
    image.mapping = EquirectangularReflectionMapping;
    const pmrem = new PMREMGenerator(gl);
    const light = pmrem.fromEquirectangular(image).texture;
    pmrem.dispose();
    return { light, image };
  });
  // A failed fetch is forgotten, so the next scene may try again.
  made.catch(() => skies.delete(key));
  skies.set(key, made);
  return made;
}

interface HdriEnvironmentProps {
  readonly hdri: HdriId;
  /** `scene.environmentIntensity`: from `lookAt(...).environment`. */
  readonly intensity: number;
  /** Also show the sky as the backdrop. Off for interiors and for scenes with their own sky. */
  readonly background?: boolean;
}

export function HdriEnvironment({
  hdri,
  intensity,
  background = false,
}: HdriEnvironmentProps): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [sky, setSky] = useState<Sky | null>(null);

  useEffect(() => {
    let live = true;
    loadSky(gl, hdri, background ? '1k' : '512')
      .then((loaded) => {
        if (live) setSky(loaded);
      })
      /* Without the image the scene is lit by its own lights: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [gl, hdri, background]);

  useEffect(() => {
    if (sky === null) return;
    const before = { environment: scene.environment, background: scene.background };
    scene.environment = sky.light;
    if (background) scene.background = sky.image;
    return () => {
      scene.environment = before.environment;
      if (background) scene.background = before.background;
    };
  }, [sky, scene, background]);

  useEffect(() => {
    scene.environmentIntensity = intensity;
    scene.backgroundIntensity = Math.max(0.15, intensity * 4);
  }, [scene, intensity]);

  return null;
}
