/**
 * Gull Point in play: the coast district (`../CoastTown.tsx`) with the
 * player in it, walking from the halt to the water. Mounted by the game in
 * place of the street or a room while he is on holiday (`state/trip.ts`),
 * and loaded only then, so none of it is in the first load.
 *
 * The district's scene is the same one the district harness shows, so the
 * beach, its people and its staff, the tram and the crossing are the ones
 * that were approved there. The player walks on `coastGround.ts`: up the
 * ramp, over the line at the crossing, down the steps and onto the sand,
 * with his feet at the ground's own height.
 */

import { Suspense, useCallback, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping, PCFShadowMap, type Group } from 'three';
import type { CharacterId } from '@roomate/content';
import type { MoverState } from '@roomate/sim';
import { PlaceComing } from '../../../perf/PlaceComing.tsx';
import { WorldWarmUp } from '../../../perf/WorldWarmUp.tsx';
import { CameraRig } from '../../../scene/CameraRig.tsx';
import { LocalPlayer } from '../../../scene/LocalPlayer.tsx';
import {
  CharacterEnvIntensity,
  OUTDOOR_ENV_INTENSITY,
} from '../../../scene/lighting/characterEnv.ts';
import type { InputSource } from '../../../input/useInput.ts';
import type { Motion } from '../../../scene/motion.ts';
import { coastTown } from '../CoastTown.tsx';
import { coastCameraBlockers, coastGroundY, coastObstacles } from './coastGround.ts';

const AIM = 0.6;

export interface CoastPlayProps {
  readonly characterId: CharacterId;
  readonly start: MoverState;
  readonly arrivals: number;
  readonly input: InputSource;
  /** The game's hour when he lands, for the sun. */
  readonly hours: number;
  readonly focusRef: { current: [number, number, number] };
  readonly motionRef: { current: Motion };
  readonly children?: React.ReactNode;
}

/** Lifts the player to the ground under his feet, every frame. */
function Grounded({
  motionRef,
  from,
  children,
}: {
  readonly motionRef: { readonly current: Motion };
  /** The ground at the arrival point, so he does not rise into it. */
  readonly from: number;
  readonly children: React.ReactNode;
}): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(() => {
    const g = group.current;
    if (g === null) return;
    const m = motionRef.current;
    const want = coastGroundY(m.x, m.z);
    /* Eased a little, so a step down is a step and not a drop. */
    g.position.y += (want - g.position.y) * 0.35;
  });
  return (
    <group ref={group} position-y={from}>
      {children}
    </group>
  );
}

export function CoastPlay({
  characterId,
  start,
  arrivals,
  input,
  hours,
  focusRef,
  motionRef,
  children,
}: CoastPlayProps): React.JSX.Element {
  const obstacles = useMemo(coastObstacles, []);
  const blockers = useMemo(coastCameraBlockers, []);
  /* The sun is set once, on landing: the game's clock ticks eight times a
     second, and the coast's sky and crowd are not rebuilt for each tick. */
  const [landedAt] = useState(hours);
  const Scene = coastTown.Scene;
  const viewer = useMemo(() => ({ x: start.x, z: start.z }), [start.x, start.z]);
  const onMove = useCallback(
    (state: MoverState) => {
      const m = motionRef.current;
      m.x = state.x;
      m.z = state.z;
      m.facing = state.facing;
      m.speed = state.speed;
      focusRef.current[0] = state.x;
      focusRef.current[1] = coastGroundY(state.x, state.z) + AIM;
      focusRef.current[2] = state.z;
    },
    [motionRef, focusRef],
  );
  return (
    <Canvas
      shadows={{ enabled: true, type: PCFShadowMap }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance', toneMapping: AgXToneMapping }}
      camera={{ fov: 50, near: 0.3, far: 2400, position: [start.x, 8, start.z + 10] }}
      data-testid="coast-play"
    >
      <WorldWarmUp post={false} />
      <Suspense fallback={<PlaceComing />}>
        <Scene
          minuteOfDay={Math.round(landedAt * 60)}
          frozen={false}
          viewer={viewer}
          raccoon={null}
        />
        <CameraRig
          target={[start.x, coastGroundY(start.x, start.z) + AIM, start.z]}
          targetRef={focusRef}
          zoom="wide"
          blockers={blockers}
        />
        <Grounded motionRef={motionRef} from={coastGroundY(start.x, start.z)}>
          {/* Out of doors: the flat's walls at full strength turn his fur beige. */}
          <CharacterEnvIntensity value={OUTDOOR_ENV_INTENSITY}>
            <LocalPlayer
              characterId={characterId}
              start={start}
              arrivals={arrivals}
              obstacles={obstacles}
              input={input}
              onMove={onMove}
            />
          </CharacterEnvIntensity>
        </Grounded>
      </Suspense>
      {children}
    </Canvas>
  );
}
