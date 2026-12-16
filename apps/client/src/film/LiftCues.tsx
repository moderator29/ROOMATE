/**
 * Film 2's presses in Number 14's lift, on the shot's clock: each one is
 * the game's own call on the car (`world/building/cabin/cabinCar.ts`), so
 * the doors, the buttons and the indicator do what the machine does.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Pitch2LiftPress } from '@roomate/content';
import { blockDoors, callHere, pressClose, pressFloor } from '../world/building/cabin/cabinCar.ts';
import { STUDIO_CAR } from '../world/building/cabin/harness/studioCar.ts';

export function LiftCues({
  presses,
  clock,
}: {
  readonly presses: readonly Pitch2LiftPress[];
  /** The shot's clock, milliseconds. */
  readonly clock: { readonly current: number };
}): null {
  const done = useRef(0);
  useFrame(() => {
    const s = clock.current / 1000;
    while (done.current < presses.length) {
      const press = presses[done.current];
      if (press === undefined || press.atS > s) break;
      if (press.press === 'call') callHere(STUDIO_CAR);
      if (press.press === 'floor' && press.stop !== undefined) pressFloor(STUDIO_CAR, press.stop);
      if (press.press === 'close') pressClose(STUDIO_CAR);
      if (press.press === 'tail') blockDoors(STUDIO_CAR);
      done.current += 1;
    }
  });
  return null;
}
