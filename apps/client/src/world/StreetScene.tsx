/**
 * Market Row, in the game rather than in the harness.
 *
 * The district has been drawable and measured since Lane D built it; it has
 * only ever been reachable at `/world.html`. This is the same layout, the
 * same instanced kit and the same streaming plan, with the player's own
 * raccoon standing in it, the flat's camera over it and the way back into
 * Number 14 offered as a portal.
 *
 * What the art is matching: apartment references 03 to 06 for material
 * language — flat matte colour, soft even daylight, chunky masses — and
 * global reference 07 for density only, which teaches that a street reads
 * from variety of silhouette and colour rather than unique models.
 *
 * The camera ceiling is registered honestly. The district is 236 by 150
 * metres, which the `neighbourhood` stop frames and the `city` stop does
 * not: registering `city` would let a pinch climb into an empty sky, which
 * is exactly what `registerWorldFrame` exists to prevent.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import {
  CAMERA,
  DEFAULT_HOUR,
  LIGHTING,
  MARKET_ROW_MARKET,
  type CharacterId,
} from '@roomate/content';
import { weatherOnDay, type MoverState } from '@roomate/sim';
import { CameraRig } from '../scene/CameraRig.tsx';
import { cameraOffset } from '../scene/cameraFraming.ts';
import { registerWorldFrame } from '../scene/cameraView.ts';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import type { Motion } from '../scene/CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { perfStats } from '../perf/stats.ts';
import { DistrictView } from './DistrictView.tsx';
import { MARKET_ROW_LAYOUT } from './marketRow.ts';
import { MarketStalls } from './MarketStalls.tsx';
import { OutdoorLight } from './OutdoorLight.tsx';
import { CityLife } from './life/CityLife.tsx';
import { GroundShadow } from './life/GroundShadow.tsx';
import { lanesOfDistrict } from './transit/lanes.ts';
import { parkedVehiclesOf } from './transit/parked.ts';
import { Traffic } from './transit/Traffic.tsx';
import { VenueCounters } from './venue/VenueCounters.tsx';

/** How far up the raccoon the camera aims, in metres. The flat uses the same. */
const CAMERA_AIM_HEIGHT = 0.6;

export interface StreetSceneProps {
  readonly characterId: CharacterId;
  readonly start: MoverState;
  readonly arrivals: number;
  readonly input: InputSource;
  readonly hours?: number;
  /** The sim day, for the weather. Day one until the street has a clock. */
  readonly day?: number;
  /** The camera's aim, written every frame. The HUD reads it too. */
  readonly focusRef: { readonly current: [number, number, number] };
  readonly motionRef: { readonly current: Motion };
  readonly children?: React.ReactNode;
}

export function StreetScene({
  characterId,
  start,
  arrivals,
  input,
  hours,
  day = 1,
  focusRef,
  motionRef,
  children,
}: StreetSceneProps): React.JSX.Element {
  const hour = hours ?? DEFAULT_HOUR;
  const viewer = useRef({ x: start.x, z: start.z });
  /*
   * The raccoon, as the one thing on the road the traffic must not hit. An
   * array because a lane can carry several of them once other players walk
   * this street; one entry is all this scene has today.
   */
  const walkers = useRef<readonly { x: number; z: number }[]>([{ x: start.x, z: start.z }]);
  const lanes = useMemo(() => lanesOfDistrict(MARKET_ROW_LAYOUT), []);
  const parked = useMemo(() => parkedVehiclesOf(MARKET_ROW_LAYOUT), []);
  /*
   * The day's sky, rolled from the district's seed so that the light and the
   * crowd agree about the weather and so does every other device.
   */
  const sky = useMemo(() => weatherOnDay(MARKET_ROW_LAYOUT.def.seed, day), [day]);

  /*
   * The ceiling, while the street is on screen. Dropped again on unmount, so
   * a player back inside the flat cannot pinch out to a district that is no
   * longer being drawn.
   */
  useEffect(() => {
    registerWorldFrame({ topLevel: 'neighbourhood' });
    return () => {
      registerWorldFrame(null);
    };
  }, []);

  const onMove = (state: MoverState): void => {
    focusRef.current[0] = state.x;
    focusRef.current[2] = state.z;
    viewer.current.x = state.x;
    viewer.current.z = state.z;
    walkers.current = [{ x: state.x, z: state.z }];
    motionRef.current.x = state.x;
    motionRef.current.z = state.z;
    motionRef.current.facing = state.facing;
    motionRef.current.speed = state.speed;
    /*
     * Where the raccoon is on the street, for the debug read-out and for the
     * walk-through tests that have to know when it has reached a counter.
     * Behind `?debug=1` like everything else in that record: nothing is
     * attached to a player's window.
     */
    perfStats.x = state.x;
    perfStats.z = state.z;
  };

  const offset = useMemo(() => cameraOffset(CAMERA.distanceMidWide, CAMERA.pitchLandscape), []);

  return (
    <Canvas
      shadows={false}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        toneMapping: NeutralToneMapping,
        toneMappingExposure: LIGHTING.exposure,
      }}
      camera={{
        fov: CAMERA.fov,
        near: 0.3,
        far: 900,
        position: [start.x + offset.x, CAMERA_AIM_HEIGHT + offset.y, start.z + offset.z],
      }}
    >
      <OutdoorLight hours={hour} weather={sky.id} />
      <CameraRig target={[start.x, CAMERA_AIM_HEIGHT, start.z]} targetRef={focusRef} zoom="wide" />
      <DistrictView layout={MARKET_ROW_LAYOUT} viewer={viewer.current} viewerRef={viewer} />
      <Traffic
        lanes={lanes}
        seed={MARKET_ROW_LAYOUT.def.seed}
        hours={hour}
        parked={parked}
        walkersRef={walkers}
      />
      <MarketStalls layout={MARKET_ROW_LAYOUT} market={MARKET_ROW_MARKET} />
      <VenueCounters layout={MARKET_ROW_LAYOUT} />
      <CityLife
        layout={MARKET_ROW_LAYOUT}
        market={MARKET_ROW_MARKET}
        viewerRef={viewer}
        hours={hour}
        day={day}
        weather={sky.id}
      />
      {/*
        The street draws without a shadow map, so without this the raccoon
        is a sticker laid on the pavement — the founder's own reading of
        `docs/screens/lane2/street-390x844.png`. One disc under the feet,
        one draw call, and he is standing on the road instead of over it.
      */}
      <GroundShadow atRef={viewer} />
      <LocalPlayer
        characterId={characterId}
        start={start}
        arrivals={arrivals}
        obstacles={MARKET_ROW_LAYOUT.obstacles}
        input={input}
        onMove={onMove}
      />
      <AdaptiveQuality />
      {children}
    </Canvas>
  );
}
