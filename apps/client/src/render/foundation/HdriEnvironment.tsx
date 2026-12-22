/**
 * Image-based light from an approved sky (`HIGH-GEN-UPGRADE` item 2).
 *
 * The sky's HDRI is fetched after first load, prefiltered once through
 * PMREM and kept, so every physically based surface lights and reflects from
 * the same sky: glass shows it, lacquer and wet roads shine with it. Each sky
 * is loaded once per session and prefiltered once per canvas. Until it arrives, and if it
 * never does, a street is lit by a stand-in of the same colours (`standInSky.ts`) and an
 * interior by its own lamps. A sky that
 * only lights the scene loads the 256 file; a sky shown as the backdrop loads
 * the sharper 1k file.
 */

import { useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  EquirectangularReflectionMapping,
  PMREMGenerator,
  type Texture,
  type WebGLRenderer,
} from 'three';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { LATE_DRESSING, hdriUrl, type HdriId, type HdriSize } from '@roomate/content';
import { DressLate, useArriveLate } from '../../perf/arriveLate.ts';
import { standInSky } from './standInSky.ts';

interface Sky {
  /** Prefiltered, for `scene.environment`. */
  readonly light: Texture;
  /** The equirectangular image, for a backdrop. */
  readonly image: Texture;
}

/** The files, once a session: decoded pixels belong to nobody's graphics context. */
const images = new Map<string, Promise<Texture>>();

/**
 * The prefiltered light, once per renderer. It is a render target's texture,
 * so it lives and dies with the context it was made in: the flat and the
 * street are two canvases, and while this was one map for the page, going
 * out and coming home lit the flat from a texture its own context had never
 * heard of.
 */
const skies = new WeakMap<WebGLRenderer, Map<string, Promise<Sky>>>();

function loadImage(id: HdriId, size: HdriSize): Promise<Texture> {
  const key = `${id}:${size}`;
  const known = images.get(key);
  if (known !== undefined) return known;
  const made = new HDRLoader().loadAsync(hdriUrl(id, size)).then((image) => {
    image.mapping = EquirectangularReflectionMapping;
    return image;
  });
  // A failed fetch is forgotten, so the next scene may try again.
  made.catch(() => images.delete(key));
  images.set(key, made);
  return made;
}

/** One sky at one size, loaded once for the session and prefiltered once for this renderer. */
export function loadSky(gl: WebGLRenderer, id: HdriId, size: HdriSize = '1k'): Promise<Sky> {
  const mine = skies.get(gl) ?? new Map<string, Promise<Sky>>();
  skies.set(gl, mine);
  const key = `${id}:${size}`;
  const known = mine.get(key);
  if (known !== undefined) return known;
  const made = loadImage(id, size).then((image) => {
    const pmrem = new PMREMGenerator(gl);
    const light = pmrem.fromEquirectangular(image).texture;
    pmrem.dispose();
    return { light, image };
  });
  made.catch(() => mine.delete(key));
  mine.set(key, made);
  return made;
}

interface HdriEnvironmentProps {
  readonly hdri: HdriId;
  /** `scene.environmentIntensity`: from `lookAt(...).environment`. */
  readonly intensity: number;
  /** Also show the sky as the backdrop. Off for interiors and for scenes with their own sky. */
  readonly background?: boolean;
  /**
   * Asked for after the player is in, like the home's dressing, and eased up
   * from nothing when it lands: an interior is lit by its own lamps first,
   * and the sky's 350 KB stays out of the first load.
   */
  readonly late?: boolean;
}

export function HdriEnvironment({
  hdri,
  intensity,
  background = false,
  late = false,
}: HdriEnvironmentProps): null {
  const dressLate = useContext(DressLate);
  const wanted = useArriveLate(late && dressLate, LATE_DRESSING.afterSeconds);
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [sky, setSky] = useState<Sky | null>(null);

  useEffect(() => {
    if (!wanted) return;
    let live = true;
    /*
     * Light is a blur by the time it reaches a surface, so it comes from the
     * small file on every device. A sky that is looked at needs the sharp
     * one, on a phone as much as anywhere: at 256 across a whole horizon a
     * phone shows about 30 pixels of it.
     */
    const size: HdriSize = background ? '1k' : '256';
    loadSky(gl, hdri, size)
      .then((loaded) => {
        if (live) setSky(loaded);
      })
      /* Without the image the scene is lit by its own lights: plainer, not broken. */
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [gl, hdri, background, wanted]);

  /*
   * Out of doors there is always a sky to reflect, from before the shaders
   * are built. One layout effect for both, so no frame is drawn between the
   * stand-in going and the file's own light arriving.
   */
  useLayoutEffect(() => {
    if (sky === null && late) return;
    const before = { environment: scene.environment, background: scene.background };
    scene.environment = sky === null ? standInSky(gl, hdri) : sky.light;
    if (background && sky !== null) scene.background = sky.image;
    return () => {
      scene.environment = before.environment;
      if (background && sky !== null) scene.background = before.background;
    };
  }, [sky, scene, background, gl, hdri, late]);

  /* A late sky eases in over `LATE_DRESSING.fadeSeconds`; any other is at full strength at once. */
  const eased = useRef(late && dressLate ? 0 : 1);
  useEffect(() => {
    scene.environmentIntensity = intensity * eased.current;
    scene.backgroundIntensity = Math.max(0.15, intensity * 4);
  }, [scene, intensity]);
  useFrame((_, delta) => {
    if (sky === null || eased.current >= 1) return;
    eased.current = Math.min(1, eased.current + delta / LATE_DRESSING.fadeSeconds);
    const k = eased.current;
    scene.environmentIntensity = intensity * k * k * (3 - 2 * k);
  });

  return null;
}
