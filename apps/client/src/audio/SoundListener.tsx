/**
 * The ear, at the raccoon's head, facing the way the camera faces (D-S3).
 *
 * Distance is measured from the character, so pulling the camera out does
 * not silence the street; left and right follow the camera's heading, so a
 * car crossing the screen from left to right is heard that way. One write
 * per AudioParam a frame, and no allocation: the direction vector is kept.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { setListener } from './engine/engine.ts';

export function SoundListener({ motion }: { readonly motion: MotionRef }): null {
  const heading = useRef(new Vector3());
  useFrame(({ camera }) => {
    camera.getWorldDirection(heading.current);
    setListener(motion.current.x, motion.current.z, heading.current.x, heading.current.z);
  });
  return null;
}
