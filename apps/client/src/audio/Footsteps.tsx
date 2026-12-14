/**
 * Footsteps, driven by how fast the raccoon is moving and by what he is
 * moving across, barefoot unless he has shoes on.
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
import {
  AUDIO_MIX,
  BAREFOOT_RUN,
  FOOTSTEP_SOUND,
  WET_PAD,
  MOVEMENT,
  type StepFootwear,
} from '@roomate/content';
import type { MotionRef } from '../scene/CharacterRig.tsx';
import { playSound } from './bus.ts';
import { surfaceAt, type Surface } from './surface.ts';

/** Steps a second at walking pace, and at running pace. Tuning, in content. */
const { walkCadence: WALK_CADENCE, runCadence: RUN_CADENCE } = AUDIO_MIX;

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
  /**
   * What is on his feet, in Lane 6's five kinds (`feetOf`). His own bare
   * feet unless the wardrobe says otherwise (decision of 10 December), so
   * the default is the pad, not the shoe.
   */
  readonly feet?: StepFootwear;
  /** Rain on the ground: bare feet slap water on paving and tarmac. */
  readonly wet?: boolean;
}

export function Footsteps({
  motion,
  surface: surfaceOf = surfaceAt,
  feet = 'none',
  wet = false,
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
    const dry = FOOTSTEP_SOUND[feet][surface];
    const splash = wet && feet === 'none' ? WET_PAD[surface] : undefined;
    const step = splash === undefined ? dry : { ...dry, walk: splash, run: splash };
    // A run on a pad is the same pad landing harder, not another recording.
    const land = running && feet !== 'shoes' ? BAREFOOT_RUN : { gain: 1, rate: 1 };
    const foot = left.current ? OFF_FOOT : { gain: 1, rate: 1 };
    playSound(running ? step.run : step.walk, {
      gain: (step.gain ?? 1) * land.gain * foot.gain,
      rate: (step.rate ?? 1) * land.rate * foot.rate,
    });
  });

  return null;
}
