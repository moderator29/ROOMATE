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
 * night falls. Behind the door in one go; once he walks, a piece a frame
 * (`cityPhotograph.ts`).
 */

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { Texture, WebGLRenderTarget } from 'three';
import { useWorldLoad, whenWarm } from '../../perf/worldLoad.ts';
import { photographCity, type CityPhotograph } from './cityPhotograph.ts';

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

  /* One being taken a piece a frame. */
  const taking = useRef<CityPhotograph | null>(null);

  const hang = useCallback((made: WebGLRenderTarget): void => {
    const before = held.current;
    held.current = made;
    setTaken(made.texture);
    /* The old one stays alive until the glass has rendered with the new. */
    if (before !== null) window.setTimeout(() => before.dispose(), 1000);
  }, []);

  useEffect(() => {
    if (sky === null) return undefined;
    let callOff = (): void => undefined;
    const take = (): void => {
      const photograph = photographCity(gl, scene, sky);
      if (useWorldLoad.getState().stage === 'ready') {
        taking.current = photograph;
        return;
      }
      let made: WebGLRenderTarget | null = null;
      while (made === null) made = photograph.step();
      photograph.dispose();
      hang(made);
    };
    const timer = window.setTimeout(() => {
      callOff = whenWarm(take);
    }, SETTLE_MS);
    return () => {
      window.clearTimeout(timer);
      callOff();
      taking.current?.dispose();
      taking.current = null;
    };
  }, [gl, scene, sky, lit, hang]);

  useFrame(() => {
    const made = taking.current?.step() ?? null;
    if (made === null) return;
    taking.current?.dispose();
    taking.current = null;
    hang(made);
  });

  useEffect(
    () => () => {
      held.current?.dispose();
      held.current = null;
    },
    [],
  );

  return taken;
}
