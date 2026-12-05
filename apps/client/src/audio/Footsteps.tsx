/**
 * Footsteps, driven by how fast the raccoon is actually moving.
 *
 * The cadence comes from speed, so a walk and a run sound different without
 * two timers, and every step is pitched slightly differently by the bus, so a
 * long walk never machine-guns.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MOVEMENT } from '@roomate/content';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { playSound } from './bus.ts';

/** Steps a second at walking pace, and at running pace. */
const WALK_CADENCE = 1.9;
const RUN_CADENCE = 2.9;

export function Footsteps({ motion }: { readonly motion: MotionRef }): null {
  const phase = useRef(0);

  useFrame((_, delta) => {
    const speed = motion.current.speed;
    if (speed < 0.15) {
      // Land the next step as soon as they set off again.
      phase.current = 0.8;
      return;
    }
    const running = speed > (MOVEMENT.walkSpeed + MOVEMENT.runSpeed) / 2;
    phase.current += delta * (running ? RUN_CADENCE : WALK_CADENCE);
    if (phase.current >= 1) {
      phase.current -= 1;
      void playSound(running ? 'stepRun' : 'stepWalk');
    }
  });

  return null;
}
