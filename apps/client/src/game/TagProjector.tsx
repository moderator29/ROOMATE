/**
 * Moves every registered world-anchored element to where its point is on
 * screen. Runs inside the canvas, because that is where the camera is.
 *
 * Two interactables a pace apart — the rug, the slippers on it, the sofa
 * beside them — project onto the same few pixels on a phone, and their pips
 * landed on top of each other and were unreadable. So a pip that would
 * cover one already placed steps up behind it, and only then. Nothing is
 * moved that does not have to be, which matters: a pip that drifts off its
 * object stops pointing at anything. The clearances are in
 * `WORLD_TAGS`, measured against the pip, and the comment there says what
 * happened when they were not.
 */

import { useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { WORLD_TAGS } from '@roomate/content';
import { eachAnchor } from './anchors.ts';

const PROJECTED = new Vector3();

const { clearX: CLEAR_X, clearY: CLEAR_Y, maxSteps: MAX_STEPS } = WORLD_TAGS;

interface Placed {
  left: number;
  top: number;
}

const placed: Placed[] = [];

export function TagProjector(): null {
  const camera = useThree((s) => s.camera);
  const size = useThree((s) => s.size);

  useFrame(() => {
    placed.length = 0;
    eachAnchor(({ element, point }) => {
      const [x, y, z] = point();
      PROJECTED.set(x, y, z).project(camera);
      const behind = PROJECTED.z > 1;
      element.style.visibility = behind ? 'hidden' : 'visible';
      if (behind) return;
      const left = (PROJECTED.x * 0.5 + 0.5) * size.width;
      let top = (-PROJECTED.y * 0.5 + 0.5) * size.height;

      for (let step = 0; step < MAX_STEPS; step += 1) {
        const clash = placed.some(
          (other) => Math.abs(other.left - left) < CLEAR_X && Math.abs(other.top - top) < CLEAR_Y,
        );
        if (!clash) break;
        top -= CLEAR_Y;
      }
      placed.push({ left, top });

      element.style.transform = `translate3d(${Math.round(left)}px, ${Math.round(top)}px, 0) translate(-50%, -100%)`;
    });
  });

  return null;
}
