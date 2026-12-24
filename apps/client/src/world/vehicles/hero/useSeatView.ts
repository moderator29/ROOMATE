/** The car opened for the seat (`seatView.ts`) while the lens is in it, on whichever car is built now. */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { atWheel } from '../../../scene/camera/driveLens.ts';
import type { HeroCarRig } from './heroCar.ts';
import { seatViewOf, type SeatView } from './seatView.ts';

export function useSeatView(
  rig: { readonly current: HeroCarRig | null },
  inside: () => boolean,
): void {
  const held = useRef<{ readonly rig: HeroCarRig; readonly view: SeatView } | null>(null);
  useEffect(
    () => () => {
      held.current?.view.dispose();
      held.current = null;
    },
    [],
  );
  useFrame(({ size }) => {
    const now = rig.current;
    if (held.current !== null && held.current.rig !== now) {
      held.current.view.dispose();
      held.current = null;
    }
    if (now === null) return;
    held.current ??= { rig: now, view: seatViewOf(now) };
    held.current.view.show(inside(), size.width / size.height, atWheel.night);
  });
}
