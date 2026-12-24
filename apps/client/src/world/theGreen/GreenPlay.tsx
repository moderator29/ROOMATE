/**
 * The Green in play: the park (`GreenScene.tsx`) with the player in it.
 * Mounted by the game in place of the Row while he is here, and loaded only
 * then, so none of it is in the first load.
 */

import { useCallback, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AgXToneMapping, PCFShadowMap, type Group, type Mesh } from 'three';
import { THE_GREEN, type CharacterId } from '@roomate/content';
import type { MoverState } from '@roomate/sim';
import type { InputSource } from '../../input/useInput.ts';
import { useGameStore } from '../../game/store.ts';
import { DressLate } from '../../perf/arriveLate.ts';
import { AdaptiveQuality } from '../../perf/AdaptiveQuality.tsx';
import { drawnRatio } from '../../perf/pixelRatio.ts';
import { RestWhenCovered } from '../../perf/RestWhenCovered.tsx';
import { WorldWarmUp } from '../../perf/WorldWarmUp.tsx';
import { CameraRig } from '../../scene/CameraRig.tsx';
import { LocalPlayer } from '../../scene/LocalPlayer.tsx';
import type { Motion } from '../../scene/motion.ts';
import { StreetCostProbe } from '../StreetCostProbe.tsx';
import { weatherToday } from '../weatherNow.ts';
import { winterAsked } from '../winter/season.ts';
import { greenCameraBlockers, greenObstacles, indoors, standAt } from './greenPlan.ts';
import { contactShade } from './greenMaterials.ts';
import { GreenScene } from './GreenScene.tsx';

const AIM = 0.6;

export interface GreenPlayProps {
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

export function GreenPlay({
  characterId,
  start,
  arrivals,
  input,
  hours,
  focusRef,
  motionRef,
  children,
}: GreenPlayProps): React.JSX.Element {
  /* The day he arrives on, as the street takes it: the sky is not rolled again at midnight. */
  const [day] = useState(() => useGameStore.getState().clock.day);
  const weather = useMemo(() => weatherToday(day), [day]);
  const obstacles = useMemo(() => greenObstacles(winterAsked()), []);
  const blockers = useMemo(greenCameraBlockers, []);
  /* The sun is set on arrival: the sky and the crowd are not rebuilt for each tick of the clock. */
  const [arrivedAt] = useState(hours);
  const viewerRef = useRef({ x: start.x, z: start.z });
  /* The park has a rise in it: he is lifted to the ground he stands on. */
  const lift = useRef<Group>(null);
  const shade = useRef<Mesh>(null);
  const shadeMaterial = useMemo(contactShade, []);
  const ground = useMemo(() => standAt(start.x, start.z), [start.x, start.z]);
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
      const here = standAt(state.x, state.z);
      if (lift.current !== null) lift.current.position.y = here;
      if (shade.current !== null) {
        shade.current.visible = indoors(state.x, state.z);
        shade.current.position.set(state.x, here + 0.02, state.z);
      }
      focusRef.current[1] = here + AIM;
      focusRef.current[2] = state.z;
    },
    [motionRef, focusRef],
  );
  return (
    <Canvas
      resize={{ offsetSize: true }}
      shadows={{ enabled: true, type: PCFShadowMap }}
      dpr={drawnRatio()}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: AgXToneMapping,
      }}
      camera={{ fov: 50, near: 0.3, far: 2400, position: [start.x, 8, start.z + 10] }}
      data-testid="green-play"
    >
      <DressLate.Provider value>
        <GreenScene
          minuteOfDay={Math.round(arrivedAt * 60)}
          frozen={false}
          viewer={viewer}
          viewerRef={viewerRef}
          raccoon={null}
          weather={weather.id}
        />
      </DressLate.Provider>
      {/* Behind the door (`docs/design/ARRIVALS.md`): it opens on a park already drawn. */}
      <WorldWarmUp place={THE_GREEN} />
      <RestWhenCovered />
      <AdaptiveQuality />
      <StreetCostProbe />
      <CameraRig
        target={[start.x, ground + AIM, start.z]}
        targetRef={focusRef}
        zoom="wide"
        blockers={blockers}
      />
      <mesh ref={shade} material={shadeMaterial} rotation-x={-Math.PI / 2} visible={false}>
        <planeGeometry args={[0.86, 0.86]} />
      </mesh>
      <group ref={lift} position-y={ground}>
        <LocalPlayer
          characterId={characterId}
          start={start}
          arrivals={arrivals}
          obstacles={obstacles}
          input={input}
          onMove={onMove}
        />
      </group>
      {children}
    </Canvas>
  );
}
