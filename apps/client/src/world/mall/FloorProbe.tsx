/**
 * A reflection probe for the polished floors: the atrium is captured once
 * into a cube map from eye height at its middle, a few frames after it has
 * drawn, and the floor materials reflect that instead of a generic room.
 * Lane 9's study: "a mall without floor reflections reads as a warehouse".
 * One capture, so it costs one six-sided render at load and nothing after.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CubeCamera, HalfFloatType, type MeshStandardMaterial, WebGLCubeRenderTarget } from 'three';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';

const REFLECTIVE: readonly MallMaterialKey[] = ['floor', 'inlay', 'unitFloor'];
/** Frames to wait so the shell, the lights and the environment are all in. */
const SETTLE_FRAMES = 4;

export function FloorProbe(): null {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const frames = useRef(0);
  const probe = useMemo(() => {
    const target = new WebGLCubeRenderTarget(256, { type: HalfFloatType });
    const camera = new CubeCamera(0.1, 400, target);
    camera.position.set(-1, 1.6, 0);
    return { target, camera };
  }, []);

  useFrame(() => {
    frames.current += 1;
    if (frames.current !== SETTLE_FRAMES) return;
    probe.camera.update(gl, scene);
    const materials = mallMaterials();
    for (const key of REFLECTIVE) {
      const material = materials.byKey[key] as MeshStandardMaterial;
      material.envMap = probe.target.texture;
      material.needsUpdate = true;
    }
  });

  useEffect(
    () => () => {
      const materials = mallMaterials();
      for (const key of REFLECTIVE) {
        const material = materials.byKey[key] as MeshStandardMaterial;
        material.envMap = null;
        material.needsUpdate = true;
      }
      probe.target.dispose();
    },
    [probe],
  );
  return null;
}
