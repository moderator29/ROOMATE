/**
 * The flat's quiet, following the raccoon from room to room.
 *
 * Four beds play at once and only their balance changes, so a doorway is a
 * cross-fade rather than a cut. The bathroom also opens a reverb send, which
 * is why a step on its tile rings and the same step on the landing does not.
 *
 * Cheap on purpose: the mix is recomputed a few times a second rather than
 * every frame, and only numbers that actually moved are written. Reduced
 * motion does not silence any of this — a room tone is not motion.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { loopSound, setSoundGain, stopSound } from './bus.ts';
import { setRoomWet } from './reverb.ts';
import { bathroomWet, TONES, toneWeights } from './roomTone.ts';

/** Seconds between mixes. Four a second is under the ear's notice. */
const INTERVAL = 0.25;

export function RoomTone({ motion }: { readonly motion: MotionRef }): null {
  const since = useRef(INTERVAL);

  useEffect(() => {
    for (const tone of TONES) {
      setSoundGain(tone, 0);
      loopSound(tone);
    }
    // The fridge is the one appliance that is always on. It rides the
    // kitchen's own weight, so it is heard from the doorway and not in bed.
    setSoundGain('fridgeHum', 0);
    loopSound('fridgeHum');
    return () => {
      for (const tone of TONES) setSoundGain(tone, 0);
      setSoundGain('fridgeHum', 0);
      stopSound('fridgeHum');
      setRoomWet(0);
    };
  }, []);

  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < INTERVAL) return;
    since.current = 0;
    const { x, z } = motion.current;
    const weights = toneWeights(x, z);
    for (const tone of TONES) setSoundGain(tone, weights[tone]);
    setSoundGain('fridgeHum', weights.toneKitchen);
    setRoomWet(bathroomWet(x, z));
  });

  return null;
}
