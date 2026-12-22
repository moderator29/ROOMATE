/**
 * The Galleria in the game: the whole mall, mounted round the player.
 *
 * `HouseScene` is told the place draws its own world (`outside="own"`), so
 * this brings everything: the shell, the shops and their stock, the
 * escalators and lifts, the crowd, the light through the skylight and the
 * forecourt beyond the glass. The player's plan is the ground floor's
 * concourse (`content/mall/place.ts`); the mall is built round its own
 * middle, so it is moved by `GALLERIA_OFFSET` to sit on that plan.
 */

import { useCallback, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { GALLERIA_OFFSET, GALLERIA_PLAY } from '@roomate/content';
import { useCrowdLite } from '../life/useCrowdLite.ts';
import type { Sensed } from './EntranceDoors.tsx';
import { LiftDesk } from './Lifts.tsx';
import { Mall } from './Mall.tsx';
import { MallLight } from './MallLight.tsx';
import { MallLook } from './MallLook.tsx';
import { MallOutside } from './MallOutside.tsx';

interface GalleriaPlaceProps {
  /** Where the player is, in the plan's metres. Read every frame. */
  readonly motion: { readonly current: { readonly x: number; readonly z: number } };
  /** The hour of the day, 0 to 24. */
  readonly hour: number;
}

/** A raccoon's head, for the light's focus. */
const HEAD = 0.9;

export function GalleriaPlace({ motion, hour }: GalleriaPlaceProps): React.JSX.Element {
  const desk = useMemo(() => new LiftDesk(), []);
  const began = useRef<number | null>(null);
  const seconds = useCallback((): number => {
    const now = performance.now() / 1000;
    began.current ??= now;
    return now - began.current;
  }, []);
  /* The player in the mall's own metres: the doors sense them, the crowd is drawn round them. */
  const viewer = useRef({ x: 0, z: 0, floorY: 0 });
  const focus = useRef<readonly [number, number, number]>([0, HEAD, 0]);
  const here = useRef<Sensed[]>([{ x: 0, z: 0 }]);
  useFrame(() => {
    const x = motion.current.x - GALLERIA_OFFSET.x;
    const z = motion.current.z - GALLERIA_OFFSET.z;
    viewer.current.x = x;
    viewer.current.z = z;
    focus.current = [x, HEAD, z];
    here.current = [{ x, z }];
  });
  const sensed = useCallback((): readonly Sensed[] => here.current, []);
  const lite = useCrowdLite();
  const play = useMemo(() => ({ floor: 'g' as const, crowd: GALLERIA_PLAY.crowd, lite }), [lite]);
  /* Whole hours: the light and the shops' hours do not need the minute. */
  const whole = Math.floor(hour);
  const night = whole < 7 || whole >= 19;

  return (
    <group position={[GALLERIA_OFFSET.x, 0, GALLERIA_OFFSET.z]}>
      <MallLight hour={whole} />
      <MallLook hour={whole} focusRef={focus} />
      <Mall
        desk={desk}
        seconds={seconds}
        sensed={sensed}
        ambient
        night={night}
        hour={whole}
        viewerRef={viewer}
        play={play}
      />
      <MallOutside hour={whole} />
    </group>
  );
}
