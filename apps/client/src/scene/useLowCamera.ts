/** Below the building stop on the zoom ladder a room has its ceiling on. */

import { useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { ladderIndexOf } from '@roomate/content';
import { cameraView } from './cameraView.ts';

/**
 * Whether the low indoor camera is framing the room: anywhere below the
 * building stop (`CameraRig`'s `lowCameraShare`). Read from the rig's own
 * record every frame and set only when it crosses the line.
 */
export function useLowCamera(enabled: boolean): boolean {
  const [low, setLow] = useState(() => cameraView.position < ladderIndexOf('building'));
  useFrame(() => {
    if (!enabled) return;
    const now = cameraView.position < ladderIndexOf('building');
    if (now !== low) setLow(now);
  });
  return enabled && low;
}
