/**
 * The flight in play (`state/cabinRide.ts`): the cabin's canvas, mounted by
 * the game in place of the airport while he flies, and loaded only then.
 * Its drawn frames are the flight's clock, so loading never eats the ride.
 */

import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping, Color } from 'three';
import { FLIGHT_RIDE_LENS, type CharacterId, type Outfit } from '@roomate/content';
import { useCabinRide } from '../../../../state/cabinRide.ts';
import { useProfile } from '../../../../state/profile.ts';
import type { CabinSeat } from '../CabinPeople.tsx';
import { FlightRideScene } from './FlightRideScene.tsx';

/** Spends each drawn frame on the flight. */
function Clock({ secondsRef }: { readonly secondsRef: { current: number } }): null {
  useFrame((_, delta) => {
    useCabinRide.getState().advance(delta);
    secondsRef.current = useCabinRide.getState().seconds;
  });
  return null;
}

export interface CabinRideProps {
  readonly characterId: CharacterId;
  readonly seat: CabinSeat;
  readonly worn?: Outfit | undefined;
}

export function CabinRide({ characterId, seat, worn }: CabinRideProps): React.JSX.Element {
  const build = useProfile((profile) => profile.build);
  const secondsRef = useRef(useCabinRide.getState().seconds);
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: FLIGHT_RIDE_LENS.seat.fov, near: 0.05, far: 80 }}
      scene={{ background: new Color('#cdd9df') }}
      data-testid="cabin-ride"
    >
      <Clock secondsRef={secondsRef} />
      <FlightRideScene
        secondsRef={secondsRef}
        seat={seat}
        characterId={characterId}
        build={build}
        worn={worn}
      />
    </Canvas>
  );
}
