/**
 * Tower Quay in play: the district (`QuayScene.tsx`) with the player in it.
 * Mounted by the game in place of the Row while he is here, and loaded only
 * then, so none of it is in the first load.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AgXToneMapping, PCFShadowMap } from 'three';
import { KERB, type CharacterId } from '@roomate/content';
import type { MoverState } from '@roomate/sim';
import type { InputSource } from '../../input/useInput.ts';
import { CameraRig } from '../../scene/CameraRig.tsx';
import { LocalPlayer } from '../../scene/LocalPlayer.tsx';
import { CharacterEnvIntensity, OUTDOOR_ENV_INTENSITY } from '../../scene/lighting/characterEnv.ts';
import type { Motion } from '../../scene/motion.ts';
import { quayCameraBlockers, quayKitPlan, quayObstacles } from './quayPlan.ts';
import { QuayScene } from './QuayScene.tsx';

const AIM = 0.6;
/** Pavements, the square and the quay are all at the kerb's height. */
const GROUND = KERB.height;

export interface QuayPlayProps {
  readonly characterId: CharacterId;
  readonly start: MoverState;
  readonly arrivals: number;
  readonly input: InputSource;
  /** The game's hour when he arrives, for the sun. */
  readonly hours: number;
  readonly focusRef: { current: [number, number, number] };
  readonly motionRef: { current: Motion };
  readonly children?: React.ReactNode;
}

export function QuayPlay({
  characterId,
  start,
  arrivals,
  input,
  hours,
  focusRef,
  motionRef,
  children,
}: QuayPlayProps): React.JSX.Element {
  const obstacles = useMemo(quayObstacles, []);
  const blockers = useMemo(() => quayCameraBlockers(quayKitPlan().plots), []);
  /* The sun is set on arrival: the sky and the crowd are not rebuilt for each tick of the clock. */
  const [arrivedAt] = useState(hours);
  const viewerRef = useRef({ x: start.x, z: start.z });
  const viewer = useMemo(() => ({ x: start.x, z: start.z }), [start.x, start.z]);
  const onMove = useCallback(
    (state: MoverState) => {
      const m = motionRef.current;
      m.x = state.x;
      m.z = state.z;
      m.facing = state.facing;
      m.speed = state.speed;
      viewerRef.current.x = state.x;
      viewerRef.current.z = state.z;
      focusRef.current[0] = state.x;
      focusRef.current[1] = GROUND + AIM;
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
      data-testid="quay-play"
    >
      <QuayScene
        minuteOfDay={Math.round(arrivedAt * 60)}
        frozen={false}
        viewer={viewer}
        viewerRef={viewerRef}
        raccoon={null}
      />
      <CameraRig
        target={[start.x, GROUND + AIM, start.z]}
        targetRef={focusRef}
        zoom="wide"
        blockers={blockers}
      />
      <group position-y={GROUND}>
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
      </group>
      {children}
    </Canvas>
  );
}
