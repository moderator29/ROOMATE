/**
 * What the Mend sounds like: its own room tone instead of the flat's, the
 * bedside monitors heard louder the nearer the ward, and now and then the
 * waiting room's chime calling the next number.
 *
 * World sounds, not controls: nothing here answers a tap.
 */

import { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MEND_SOUND } from '@roomate/content';
import type { MotionRef } from '../../scene/CharacterRig.tsx';
import { loopSound, playSound, setSoundGain, stopSound } from '../../audio/bus.ts';

export function WardTone({ motion }: { readonly motion: MotionRef }): null {
  const beepIn = useRef<number>(MEND_SOUND.beepEvery);
  const chimeIn = useRef<number>(MEND_SOUND.chimeFirst);
  const murmurIn = useRef<number>(MEND_SOUND.murmurEvery[0]);

  useEffect(() => {
    setSoundGain('toneWard', 1);
    loopSound('toneWard');
    return () => {
      setSoundGain('toneWard', 0);
      stopSound('toneWard');
    };
  }, []);

  useFrame((_, delta) => {
    const step = Math.min(delta, 0.25);
    const { x } = motion.current;
    /* Full in the ward, a breath of it from the far side of reception. */
    const near = Math.min(1, Math.max(MEND_SOUND.beepFloor, (x - 3) / 7));

    beepIn.current -= step;
    if (beepIn.current <= 0) {
      beepIn.current = MEND_SOUND.beepEvery;
      playSound('monitorBeep', { gain: near });
    }

    chimeIn.current -= step;
    if (chimeIn.current <= 0) {
      const [lo, hi] = MEND_SOUND.chimeEvery;
      chimeIn.current = lo + Math.random() * (hi - lo);
      playSound('callChime', { gain: 1.1 - near * 0.5 });
    }

    murmurIn.current -= step;
    if (murmurIn.current <= 0) {
      const [lo, hi] = MEND_SOUND.murmurEvery;
      murmurIn.current = lo + Math.random() * (hi - lo);
      playSound(Math.random() < 0.6 ? 'neighbourTalk' : 'cart', { gain: 0.55 });
    }
  });

  return null;
}
