/**
 * A reflection probe for the polished floors: the atrium is captured once
 * into a cube map from eye height at its middle, a few frames after it has
 * drawn, and the floor materials reflect that instead of a generic room.
 * Lane 9's study: "a mall without floor reflections reads as a warehouse".
 * One capture, so it costs one six-sided render at load and nothing after.
 *
 * The probe stands in the mall's own metres, wherever the scene has put the
 * mall, and waits until every shader has been drawn with
 * (`perf/WorldWarmUp.tsx`): a capture draws the whole scene at once, and
 * behind the door that undoes using them a few at a time.
 */

import { useEffect, useMemo, useRef } from 'react';
import { drawingHeld, whenWarm } from '../../perf/worldLoad.ts';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CubeCamera,
  HalfFloatType,
  type MeshStandardMaterial,
  type Object3D,
  WebGLCubeRenderTarget,
} from 'three';
import { mallMaterials, type MallMaterialKey } from './mallMaterials.ts';

const REFLECTIVE: readonly MallMaterialKey[] = ['floor', 'inlay', 'unitFloor'];
/** Frames to wait so the shell, the lights and the environment are all in. */
const SETTLE_FRAMES = 4;

/** `eyeY`: eye height on the floor he walks, in the mall's metres. */
export function FloorProbe({ eyeY }: { readonly eyeY: number }): React.JSX.Element {
  const gl = useThree((state) => state.gl);
  const scene = useThree((state) => state.scene);
  const frames = useRef(0);
  const probe = useMemo(() => {
    const target = new WebGLCubeRenderTarget(256, { type: HalfFloatType });
    const camera = new CubeCamera(0.1, 400, target);
    return { target, camera };
  }, []);

  const stand = useRef<Object3D>(null);

  const warm = useRef(false);
  useEffect(() => {
    const callOff = whenWarm(() => {
      warm.current = true;
    });
    return () => {
      callOff();
      warm.current = false;
    };
  }, []);

  useFrame(() => {
    if (stand.current === null || !warm.current || drawingHeld()) return;
    frames.current += 1;
    if (frames.current !== SETTLE_FRAMES) return;
    stand.current.getWorldPosition(probe.camera.position);
    probe.camera.updateMatrixWorld();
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
      /* If React puts this effect back, the floor is captured again. */
      frames.current = 0;
    },
    [probe],
  );
  return <object3D ref={stand} position={[-1, eyeY, 0]} />;
}
