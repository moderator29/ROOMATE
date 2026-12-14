/**
 * Fairlight Square, heard: the trees and birds over it by day, its own night
 * after dark, and the fountain at its centre.
 *
 * Lane 29, 14 December. Out of doors the whole district played one street
 * bed, so the square sounded like the road beside it (`docs/design/SOUND.md`
 * §15, acceptance 3). Now walking in from the Row brings the garden up
 * across `SQUARE_TONE.gardenReach` metres, and the water grows as you near
 * the fountain. Four readings a second, from the player's position.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MARKET_ROW, squareObjects } from '@roomate/content';
import { clockHour, weatherOnDay } from '@roomate/sim';
import type { DistrictLayout } from '@roomate/world';
import { useGameStore } from '../game/store.ts';
import { bedDriver } from './bedDriver.ts';
import { squareGains } from './placeTone.ts';

const INTERVAL = 0.25;

export interface SquareToneProps {
  readonly layout: DistrictLayout;
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
}

export function SquareTone({ layout, viewerRef }: SquareToneProps): null {
  const since = useRef(INTERVAL);
  const square = layout.square;
  const fountain = useMemo(() => {
    if (square === null) return null;
    return squareObjects(square).find((object) => object.kind === 'fountain') ?? null;
  }, [square]);
  const beds = useMemo(
    () => ({
      garden: bedDriver('toneGarden'),
      night: bedDriver('toneSquareNight'),
      fountain: bedDriver('toneFountain'),
    }),
    [],
  );

  useEffect(
    () => () => {
      beds.garden.stop();
      beds.night.stop();
      beds.fountain.stop();
    },
    [beds],
  );

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < INTERVAL || square === null || fountain === null) return;
    since.current = 0;
    const clock = useGameStore.getState().clock;
    const hour = clockHour(clock) + (clock.minuteOfDay % 60) / 60;
    const wet = weatherOnDay(MARKET_ROW.seed, clock.day).id === 'rain';
    const { x, z } = viewerRef.current;
    const gains = squareGains(x, z, square, fountain, hour, wet);
    beds.garden.drive(gains.garden);
    beds.night.drive(gains.night);
    beds.fountain.drive(gains.fountain);
  });

  return null;
}
