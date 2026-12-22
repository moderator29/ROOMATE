/**
 * The Damp Biscuit's own light: the pendants over the counter and the
 * tables as one warm lamp, and the stove, which never burns quite evenly.
 * Always mounted, so walking in changes no material's light count.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { PointLight } from 'three';
import { GREEN_CAFE, GREEN_PLAN } from '@roomate/content';
import { house } from './greenPlan.ts';

const FLOOR = GREEN_PLAN.boathouse.floor;
/** Candela by day and after dark, and how far each reaches, metres. */
const LAMPS = { day: 9, night: 15, reach: 9 } as const;
const FIRE = { bright: 5, reach: 5 } as const;

export function CafeLight({ night }: { readonly night: number }): React.JSX.Element {
  const fire = useRef<PointLight>(null);
  const h = house();
  const lamps = h.world(-0.2, -6.9);
  const [sx, sz] = GREEN_CAFE.stove.at;
  const stove = h.world(sx - 0.1, sz + 0.95);
  useFrame(({ clock }) => {
    if (fire.current === null) return;
    const t = clock.elapsedTime;
    const flicker =
      Math.sin(t * 9.1) * 0.5 + Math.sin(t * 14.7 + 1.3) * 0.3 + Math.sin(t * 4.3) * 0.4;
    fire.current.intensity = FIRE.bright * (1 + flicker * 0.14);
  });
  return (
    <>
      <pointLight
        position={[lamps.x, FLOOR + 2.5, lamps.z]}
        color="#ffbd7a"
        intensity={LAMPS.day + (LAMPS.night - LAMPS.day) * night}
        distance={LAMPS.reach}
        decay={1.6}
      />
      <pointLight
        ref={fire}
        position={[stove.x, FLOOR + 0.6, stove.z]}
        color="#ff8a3c"
        intensity={FIRE.bright}
        distance={FIRE.reach}
        decay={1.8}
      />
    </>
  );
}
