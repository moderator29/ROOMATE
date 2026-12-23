/**
 * The plaza's sun treated as a street's (`render/shadowOnly.ts`): everybody's
 * shadow is thrown by their lightest body, whatever body the camera sees.
 */

import { useEffect, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { DirectionalLight } from 'three';
import { takeShadowOnly } from '../../render/shadowOnly.ts';

export function StreetSun(): null {
  const scene = useThree((state) => state.scene);
  const undo = useRef<(() => void) | null>(null);
  /* The scene's own light is mounted beside this, in no order to count on. */
  useFrame(() => {
    if (undo.current !== null) return;
    scene.traverse((object) => {
      if (undo.current === null && object instanceof DirectionalLight && object.castShadow)
        undo.current = takeShadowOnly(scene, object);
    });
  });
  useEffect(
    () => () => {
      undo.current?.();
      undo.current = null;
    },
    [scene],
  );
  return null;
}
