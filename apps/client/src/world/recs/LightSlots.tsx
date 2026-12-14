/**
 * The few light slots that become real lights (W-05).
 *
 * Every slot is already drawn as a glowing fixture and a card of light, on
 * every tier, for nothing. This adds real point lights for the nearest few
 * to the camera, on the high tier only, and only after dark.
 */

import { useMemo, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { LIGHT_SLOTS, LIGHT_TIER_REAL, type LightSlot, type LightTier } from '@roomate/content';
import { nearestLights } from '@roomate/sim';

interface LightSlotsProps {
  readonly slots: readonly LightSlot[];
  readonly tier: LightTier;
  /** 0 by day, 1 after dark. */
  readonly night: number;
}

export function LightSlots({ slots, tier, night }: LightSlotsProps): React.JSX.Element | null {
  const camera = useThree((state) => state.camera);
  const budget = night > 0.05 ? LIGHT_TIER_REAL[tier] : 0;
  const [stamp, setStamp] = useState('');

  /* Re-pick when the camera has moved a few metres, not every frame. */
  useFrame(() => {
    const next = `${Math.round(camera.position.x / 4)}|${Math.round(camera.position.y / 4)}|${Math.round(camera.position.z / 4)}`;
    if (next !== stamp) setStamp(next);
  });

  const real = useMemo(() => {
    void stamp;
    return nearestLights(
      slots,
      { x: camera.position.x, y: camera.position.y, z: camera.position.z },
      budget,
    );
  }, [slots, camera, budget, stamp]);

  if (real.length === 0) return null;
  return (
    <group>
      {real.map((slot) => {
        const def = LIGHT_SLOTS[slot.kind];
        return (
          <pointLight
            key={`${slot.kind}:${slot.x.toFixed(2)}:${slot.y.toFixed(2)}:${slot.z.toFixed(2)}`}
            position={[slot.x, slot.y - 0.25, slot.z]}
            color={def.colour}
            intensity={def.intensity * night}
            distance={def.reach}
            decay={1.6}
          />
        );
      })}
    </group>
  );
}
