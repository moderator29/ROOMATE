/**
 * Whether the room has its ceiling on. From the map's height it is taken off
 * (`Apartment`), and what hangs from it goes with it.
 */

import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { ladderIndexOf } from '@roomate/content';
import { cameraView } from '../../scene/cameraView.ts';

const under = (): boolean => cameraView.position < ladderIndexOf('building');

export function useUnderCeiling(): boolean {
  const [on, setOn] = useState(under);
  useFrame(() => {
    if (under() !== on) setOn(!on);
  });
  return on;
}
