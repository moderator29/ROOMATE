/**
 * The flat as the player sees it: the room, the light rig and the camera.
 *
 * The light rig is deliberately small, as the references are: one hemisphere
 * for the soft fill daylight and one sun for the gentle shadows. No image
 * based lighting, so there is nothing to download and nothing to decode.
 */

import { Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { FLAT_3B, LIGHTING, PALETTE, CAMERA, type RoomId } from '@roomate/content';
import { Apartment } from './Apartment.tsx';
import { CameraRig, cameraOffset } from './CameraRig.tsx';

interface HouseSceneProps {
  /** The point the camera follows; the player's raccoon once there is one. */
  readonly focus?: readonly [number, number, number];
  /** A moving focus, read each frame: the player's raccoon. Wins over `focus`. */
  readonly focusRef?: { readonly current: readonly [number, number, number] };
  readonly distance?: number;
  readonly children?: React.ReactNode;
  /** Dev only: look straight down, to check the plan against the data. */
  readonly plan?: boolean;
}

const SUN = LIGHTING.sun.position;

/**
 * Where the camera looks before a raccoon exists to follow: the middle of the
 * living room. The demo area is a 12 by 5 metre strip, so framing all of it
 * at once reads as a corridor; the camera is meant to sit in a room, as it
 * does in reference 04, and follow the player from there.
 */
const DEFAULT_FOCUS: readonly [number, number, number] = [5.2, 0, 2.5];

/** The Stage 0 demo: the hall you arrive in, the living room and the kitchen. */
const DEMO_ROOMS: readonly RoomId[] = ['hall', 'living', 'kitchen'];

export function HouseScene({
  focus = DEFAULT_FOCUS,
  distance,
  children,
  plan = false,
  focusRef,
}: HouseSceneProps): React.JSX.Element {
  // The rig settles the real distance once it knows the viewport; this is
  // only where the camera starts, so the first frame is not from the origin.
  const start = cameraOffset(distance ?? CAMERA.distanceNear, CAMERA.pitchLandscape);

  return (
    <Canvas
      shadows
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{
        fov: CAMERA.fov,
        near: 0.1,
        far: 100,
        position: [focus[0] + start.x, focus[1] + start.y, focus[2] + start.z],
      }}
    >
      <color attach="background" args={[PALETTE.backdrop]} />
      <hemisphereLight
        args={[LIGHTING.hemisphere.sky, LIGHTING.hemisphere.ground, LIGHTING.hemisphere.intensity]}
      />
      <directionalLight
        position={[SUN[0], SUN[1], SUN[2]]}
        color={LIGHTING.sun.colour}
        intensity={LIGHTING.sun.intensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-left={-12}
        shadow-camera-right={12}
        shadow-camera-top={12}
        shadow-camera-bottom={-12}
        shadow-camera-near={1}
        shadow-camera-far={40}
        shadow-bias={-0.0015}
      />
      <CameraRig target={focus} targetRef={focusRef} distance={distance} plan={plan} />
      <Suspense fallback={null}>
        <Apartment apartment={FLAT_3B} rooms={DEMO_ROOMS} />
        {children}
      </Suspense>
    </Canvas>
  );
}
