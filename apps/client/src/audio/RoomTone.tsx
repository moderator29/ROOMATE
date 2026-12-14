/**
 * The flat's quiet, following the raccoon from room to room.
 *
 * The flat's zone has a bed per kind of room, and each follows a live
 * weight this hands the engine: four numbers that always add up to one, so
 * a doorway is a cross-fade rather than a cut. It also opens the bathroom's
 * reverb send, which is why a step on its tile rings and the same step on
 * the landing does not. The engine plays, fades and caps; this only says
 * where in the flat the ear is, four times a second.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { setSoundInput } from './engine/engine.ts';
import { bathroomWet, TONES, toneWeights } from './roomTone.ts';

/** Seconds between readings. Four a second is under the ear's notice. */
const INTERVAL = 0.25;

/** The input each bed of the flat's zone follows (`SOUND_ZONES['flat-3b']`). */
const inputOf = (tone: (typeof TONES)[number]): string => `room.${tone}`;
const REVERB = 'reverb.bathroom';

export function RoomTone({ motion }: { readonly motion: MotionRef }): null {
  const since = useRef(INTERVAL);

  useEffect(
    () => () => {
      for (const tone of TONES) setSoundInput(inputOf(tone), null);
      setSoundInput(REVERB, null);
    },
    [],
  );

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < INTERVAL) return;
    since.current = 0;
    const { x, z } = motion.current;
    const weights = toneWeights(x, z);
    for (const tone of TONES) setSoundInput(inputOf(tone), weights[tone]);
    setSoundInput(REVERB, bathroomWet(x, z));
  });

  return null;
}
