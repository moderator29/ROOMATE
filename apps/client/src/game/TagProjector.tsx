/**
 * Moves every registered world-anchored element to where its point is on
 * screen. Runs inside the canvas, because that is where the camera is.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { eachAnchor } from './anchors.ts';

const PROJECTED = new Vector3();

export function TagProjector(): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useFrame(() => {
    eachAnchor(({ element, point }) => {
      const [x, y, z] = point();
      PROJECTED.set(x, y, z).project(camera);
      const behind = PROJECTED.z > 1;
      element.style.visibility = behind ? 'hidden' : 'visible';
      if (behind) return;
      const left = (PROJECTED.x * 0.5 + 0.5) * size.width;
      const top = (-PROJECTED.y * 0.5 + 0.5) * size.height;
      element.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0) translate(-50%, -100%)`;
    });
  });

  return null;
}
