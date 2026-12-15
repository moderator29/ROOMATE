/**
 * Cold idles (`WINTER.coldIdle`): a raccoon who stands still in the snow
 * soon starts to shiver and rub its paws, and stops the moment it moves.
 * It only ever writes the shiver over an empty clip, so a gesture, a sit or
 * a scene's own clip always wins.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { WINTER } from '@roomate/content';
import type { Motion } from '../../scene/motion.ts';

const C = WINTER.coldIdle;

export function ColdIdle({
  motionRef,
}: {
  readonly motionRef: { readonly current: Motion };
}): null {
  const still = useRef(0);
  useFrame((_, delta) => {
    const motion = motionRef.current;
    const ours = motion.clip === 'shiver';
    if (
      motion.speed > 0.05 ||
      ((motion.clip ?? null) !== null && !ours) ||
      motion.action !== null
    ) {
      still.current = 0;
      if (ours) motion.clip = null;
      return;
    }
    still.current += Math.min(delta, 0.1);
    const into = still.current - C.afterS;
    const shivering = into > 0 && into % C.everyS < C.shiverS;
    motion.clip = shivering ? 'shiver' : null;
  });
  return null;
}
