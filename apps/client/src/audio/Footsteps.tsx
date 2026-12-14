/**
 * Footsteps, driven by how fast the raccoon is moving and by what he is
 * moving across.
 *
 * The cadence comes from speed, so a walk and a run sound different without
 * two timers. The sample comes from the floor under him: boards in the
 * living rooms, tile in the kitchen and the bathroom, a muffled thud on a
 * rug. And the two feet are not the same foot — one is a shade quieter and
 * a shade lower than the other — which, with the bus's own pitch spread, is
 * what stops a long walk sounding like a machine.
 */

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AUDIO_MIX, MOVEMENT, getCharacter, type Footwear } from '@roomate/content';
import { feetOf } from '@roomate/sim';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { useProfile } from '../state/profile.ts';
import { outfitFrom, useThings } from '../state/things.ts';
import { playSound } from './bus.ts';
import { stepFor } from './feet.ts';
import { surfaceAt, type Surface } from './surface.ts';

/** Steps a second at walking pace, and at running pace. Tuning, in content. */
const { walkCadence: WALK_CADENCE, runCadence: RUN_CADENCE } = AUDIO_MIX;

/**
 * What the player's raccoon has on his feet now: his own art, unless
 * something worn covers it (`feetOf`). Read on each step, so changing into
 * slippers is heard on the next one.
 */
function playerFeet(): Footwear {
  const own = getCharacter(useProfile.getState().characterId).ownFootwear;
  return feetOf(own, outfitFrom(useThings.getState()).feet);
}

/** How far the off foot sits from the leading one. */
const OFF_FOOT = AUDIO_MIX.offFoot;

/**
 * Where the flat's floors end.
 *
 * `surfaceAt` reads the apartment's own rooms, so out of doors it answered
 * `board` for every step a raccoon took on a pavement — which is why this
 * is a parameter rather than a lookup. The street passes its own reader
 * (`apps/client/src/world/streetSurface.ts`); the flat passes nothing and
 * gets the flat.
 */
export interface FootstepsProps {
  readonly motion: MotionRef;
  /** What is underfoot at a point. Defaults to the apartment's floors. */
  readonly surface?: (x: number, z: number) => Surface;
  /** What is on the feet. Defaults to the player's raccoon. */
  readonly feet?: () => Footwear;
}

export function Footsteps({
  motion,
  surface: surfaceOf = surfaceAt,
  feet = playerFeet,
}: FootstepsProps): null {
  const phase = useRef(0);
  const left = useRef(false);

  useFrame((_, delta) => {
    const speed = motion.current.speed;
    if (speed < 0.15) {
      // Land the next step as soon as they set off again.
      phase.current = 0.8;
      return;
    }
    const running = speed > (MOVEMENT.walkSpeed + MOVEMENT.runSpeed) / 2;
    phase.current += delta * (running ? RUN_CADENCE : WALK_CADENCE);
    if (phase.current < 1) return;

    phase.current -= 1;
    left.current = !left.current;
    const surface = surfaceOf(motion.current.x, motion.current.z);
    const step = stepFor(feet(), surface, running);
    const foot = left.current ? OFF_FOOT : { gain: 1, rate: 1 };
    playSound(step.sound, { gain: step.gain * foot.gain, rate: step.rate * foot.rate });
  });

  return null;
}
