/** Keeps a sun's still shadows between frames, for as long as its scene is up. */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { DirectionalLight } from 'three';
import { useWorldLoad } from '../perf/worldLoad.ts';
import { StillShadows } from './StillShadows.ts';

/**
 * Call it after the frame callback that places the light. Only for a scene
 * whose sun is its one shadow light: the still casters are left out of any
 * other light's map.
 */
export function useStillShadows(
  light: { readonly current: DirectionalLight | null },
  on: boolean,
): void {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const kept = useRef<StillShadows | null>(null);
  useEffect(() => {
    if (!on || light.current === null) return undefined;
    const made = new StillShadows(gl, scene, light.current);
    kept.current = made;
    return () => {
      kept.current = null;
      made.dispose();
    };
  }, [gl, scene, light, on]);
  useFrame(() => {
    kept.current?.update(useWorldLoad.getState().stage !== 'ready');
  });
}
