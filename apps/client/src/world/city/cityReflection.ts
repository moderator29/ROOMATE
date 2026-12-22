/**
 * What downtown's glass mirrors: the city itself under its sky.
 *
 * A curtain wall that mirrors only the sky panorama reads as pale blue
 * paint, because the sky's horizon band is all it ever shows from the
 * street. Real glass towers mirror the towers across the street, and that
 * is most of what makes refs 01, 05 and 08 of 15 December look real. So,
 * once the sky has arrived, one cube camera at the middle of the district
 * photographs the city in six directions, PMREM blurs it for roughness, and
 * every tower's glass mirrors that. Re-taken only when the sky changes or
 * night falls: six renders, once, never a frame-by-frame cost.
 */

import { useEffect, useRef, useState } from 'react';
import { useThree } from '@react-three/fiber';
import {
  CubeCamera,
  HalfFloatType,
  PMREMGenerator,
  WebGLCubeRenderTarget,
  type Texture,
  type WebGLRenderTarget,
} from 'three';
import { whenWarm } from '../../perf/worldLoad.ts';

/** Pixels on a side of the cube: enough for towers, cheap on a phone. */
const SIDE = 256;
/** Where the cube camera stands: the middle of the district, above the traffic. */
const AT = { x: 0, y: 30, z: 0 } as const;
/** How long after a change the city is photographed, so the streamed parts are in. */
const SETTLE_MS = 1200;

/**
 * The city's own reflection, or null until it has been taken. `sky` is the
 * panorama it is taken under, and `lit` whether the windows are on; a
 * change to either takes it again.
 */
export function useCityReflection(sky: Texture | null, lit: boolean): Texture | null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const [taken, setTaken] = useState<Texture | null>(null);
  /* The one in use, freed only once its replacement is on the glass. */
  const held = useRef<WebGLRenderTarget | null>(null);

  useEffect(() => {
    if (sky === null) return undefined;
    let callOff = (): void => undefined;
    const take = (): void => {
      const cube = new WebGLCubeRenderTarget(SIDE, { type: HalfFloatType });
      const camera = new CubeCamera(1, 4000, cube);
      camera.position.set(AT.x, AT.y, AT.z);
      /* Taken under the panorama whatever the street shows behind: under the
         physical sky the scene has no backdrop of its own, and glass that
         mirrors a black sky reads as a hole. */
      const behind = scene.background;
      scene.background = sky;
      camera.update(gl, scene);
      scene.background = behind;
      const pmrem = new PMREMGenerator(gl);
      const blurred = pmrem.fromCubemap(cube.texture);
      pmrem.dispose();
      cube.dispose();
      const before = held.current;
      held.current = blurred;
      setTaken(blurred.texture);
      /* The old one stays alive until the glass has rendered with the new. */
      if (before !== null) window.setTimeout(() => before.dispose(), 1000);
    };
    const timer = window.setTimeout(() => {
      callOff = whenWarm(take);
    }, SETTLE_MS);
    return () => {
      window.clearTimeout(timer);
      callOff();
    };
  }, [gl, scene, sky, lit]);

  useEffect(
    () => () => {
      held.current?.dispose();
      held.current = null;
    },
    [],
  );

  return taken;
}
