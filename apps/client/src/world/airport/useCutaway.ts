/**
 * Hides a screen or sign while it stands between the camera and the player,
 * as the hall's props do under the cutaway (`scene/props/materials.ts`).
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Object3D } from 'three';
import { CUTAWAY } from '@roomate/content';
import { cutaway } from '../../scene/props/materials.ts';
import { inCutaway } from './inCutaway.ts';

/** Hide a screen while it stands between the camera and the player, as its board prop does. */
export function useCutaway<T extends Object3D = Object3D>(
  points: readonly { x: number; y: number; z: number }[],
): React.RefObject<T | null> {
  const screen = useRef<T>(null);
  useFrame(() => {
    const mesh = screen.current;
    if (mesh === null) return;
    const cone = {
      camera: cutaway.uCutCamera.value,
      focus: cutaway.uCutFocus.value,
      radius: cutaway.uCutRadius.value,
      clearance: cutaway.uCutClearance.value,
      flare: CUTAWAY.nearFlare,
    };
    mesh.visible = !points.some((p) => inCutaway(p.x, p.y, p.z, cone));
  });
  return screen;
}
