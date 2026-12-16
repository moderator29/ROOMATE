/**
 * The flight in play: the player in the seat on his pass, the cabin around
 * him in the air, and the camera a little ahead in the aisle, turned back
 * to his row (`state/cabinRide.ts`). Mounted by the game in place of the
 * airport while the flight is up, and loaded only then.
 *
 * The cabin, its passengers and its crew are the studio's (`/cabin.html`),
 * with his seat left empty for him.
 */

import { useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping, Color } from 'three';
import {
  AIRLINER_CABIN as C,
  cabinRowZ,
  cabinSeatX,
  type CharacterId,
  type Outfit,
} from '@roomate/content';
import { useCabinRide } from '../../../../state/cabinRide.ts';
import { useProfile } from '../../../../state/profile.ts';
import { AirlinerCabin } from '../AirlinerCabin.tsx';
import { CABIN_FRONT_Z } from '../cabinKit.ts';
import { SeatedRaccoon, type CabinSeat } from '../CabinPeople.tsx';

const CAM = C.ride.camera;
const SWAY = C.ride.sway;
/** How far behind the forward bulkhead the camera may stand. */
const BULKHEAD_CLEAR = 0.3;

/** Ahead of his row in the aisle, looking back at him, with a slow sway in the air. */
function RideCamera({ seat }: { readonly seat: CabinSeat }): null {
  const airborne = useCabinRide((s) => s.airborne);
  const shot = useMemo(() => {
    const x = cabinSeatX(seat.seat);
    const z = cabinRowZ(seat.row) + C.sitForward;
    return {
      at: [x * CAM.towardSeat, CAM.height, Math.min(z + CAM.ahead, CABIN_FRONT_Z - BULKHEAD_CLEAR)],
      look: [x, CAM.aimY, z],
    } as const;
  }, [seat]);
  useFrame(({ camera, clock }) => {
    /* The first frame drawn starts the flight's clock (it is a no-op after). */
    airborne();
    const phase = (clock.elapsedTime / SWAY.seconds) * Math.PI * 2;
    camera.position.set(
      shot.at[0] + Math.sin(phase) * SWAY.metres,
      shot.at[1] + Math.sin(phase * 0.7) * SWAY.metres * 0.5,
      shot.at[2],
    );
    camera.lookAt(shot.look[0], shot.look[1], shot.look[2]);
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
  return (
    <Canvas
      dpr={[1, 2]}
      gl={{ antialias: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.1 }}
      camera={{ fov: CAM.fov, near: 0.05, far: 80 }}
      scene={{ background: new Color('#cdd9df') }}
      data-testid="cabin-ride"
    >
      <RideCamera seat={seat} />
      <hemisphereLight args={['#f6f3ee', '#8a8f96', 1.4]} />
      <directionalLight position={[2, 6, 3]} intensity={0.8} color="#eef4ff" />
      <ambientLight intensity={0.35} />
      <AirlinerCabin airborne free={seat} />
      <SeatedRaccoon
        row={seat.row}
        seat={seat.seat}
        who={characterId}
        build={build}
        worn={worn}
        player
      />
    </Canvas>
  );
}
