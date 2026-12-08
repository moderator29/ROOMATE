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

import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { CAMERA, LIGHTING, MARKET_ROW_MARKET, type CharacterId } from '@roomate/content';
import { clockHour, createClock, weatherOnDay, type MoverState } from '@roomate/sim';
import { cameraBlockersOf } from '@roomate/world';
import { CameraRig } from '../scene/CameraRig.tsx';
import { cameraOffset } from '../scene/cameraFraming.ts';
import { registerWorldFrame } from '../scene/cameraView.ts';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import type { Motion } from '../scene/CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import { useGameStore } from '../game/store.ts';
import { debugEnabled } from '../perf/stats.ts';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { perfStats } from '../perf/stats.ts';
import { DistrictView } from './DistrictView.tsx';
import { HOME_LANDMARK, MARKET_ROW_LAYOUT } from './marketRow.ts';
import { useGarage } from '../state/garage.ts';
import { MarketStalls } from './MarketStalls.tsx';
import { OutdoorLight } from './OutdoorLight.tsx';
import { CityLife } from './life/CityLife.tsx';
import { GroundShadow } from './life/GroundShadow.tsx';
import { lanesOfDistrict } from './transit/lanes.ts';
import { ownedVehiclesAt, parkedClearOf, parkedVehiclesOf } from './transit/parked.ts';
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
  /*
   * The street keeps the game's own clock.
   *
   * It used to be `DEFAULT_HOUR` and day one, for ever: the sun never moved,
   * the lamps never came on and the district's windows were never lit,
   * however long a player stayed out — which is `docs/SUGGESTIONS.md` 100
   * and half of what "night view" means in the founder's note. The flat has
   * read this clock since it had one; now the pavement does too.
   */
  /*
   * `?debug=1&hour=21.5` holds the street at an hour, so the proof pack can
   * photograph the same street by day and by night without waiting out a
   * sim day. Behind the same flag as the performance read-out and read
   * nowhere else: a player never reaches it.
   */
  const asked = useMemo(() => {
    if (typeof window === 'undefined' || !debugEnabled()) return null;
    const raw = new URLSearchParams(window.location.search).get('hour');
    const value = raw === null ? Number.NaN : Number(raw);
    return Number.isFinite(value) ? value : null;
  }, []);
  /*
   * The hour the street opens on, read once.
   *
   * The game's clock is pushed into the store eight times a second, and
   * `CityLife` restarts its whole crowd whenever the hour it is handed
   * changes — so the street takes the clock as a *starting* time and then
   * keeps its own, reporting back through `onSky`. Reading the store every
   * tick instead would rebuild three hundred people eight times a second.
   */
  const opened = useRef<{ hour: number; day: number } | null>(null);
  if (opened.current === null) {
    const held = useGameStore.getState().clock;
    /* Day one, minute zero is the store's "no day has started" sentinel, and
       `localGame.startClock` reads it the same way. */
    const clock = held.day === 1 && held.minuteOfDay === 0 ? createClock() : held;
    opened.current = {
      hour: hours ?? asked ?? clockHour(clock) + (clock.minuteOfDay % 60) / 60,
      day: hours === undefined ? clock.day : day,
    };
  }
  const hour = opened.current.hour;
  const today = opened.current.day;
  /* Where the street's own clock has got to since: what lights it. */
  const [sky, setSky] = useState({ hour, night: 0 });
  const viewer = useRef({ x: start.x, z: start.z });
  /*
   * The raccoon, as the one thing on the road the traffic must not hit. An
   * array because a lane can carry several of them once other players walk
   * this street; one entry is all this scene has today.
   */
  const walkers = useRef<readonly { x: number; z: number }[]>([{ x: start.x, z: start.z }]);
  const lanes = useMemo(() => lanesOfDistrict(MARKET_ROW_LAYOUT), []);
  /*
   * The street's parked cars, and the player's own at the kerb outside their
   * door. One fleet: a car you own is the same object as a car the generator
   * parked, so it costs matrix entries rather than draw calls — and the
   * receipt that says "it is at your kerb" is now true on the street.
   */
  const ownGarage = useGarage((s) => s.garage);
  const mine = useMemo(
    () => ownedVehiclesAt(MARKET_ROW_LAYOUT, HOME_LANDMARK, ownGarage.vehicles),
    [ownGarage],
  );
  const parked = useMemo(
    () => [...parkedClearOf(parkedVehiclesOf(MARKET_ROW_LAYOUT), mine), ...mine],
    [mine],
  );
  /*
   * The day's sky, rolled from the district's seed so that the light and the
   * crowd agree about the weather and so does every other device.
   */
  const weather = useMemo(() => weatherOnDay(MARKET_ROW_LAYOUT.def.seed, today), [today]);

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
  /* The blocks, so the camera behind the raccoon never ends up inside one. */
  const blockers = useMemo(() => cameraBlockersOf(MARKET_ROW_LAYOUT), []);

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
      <OutdoorLight hours={sky.hour} weather={weather.id} />
      <CameraRig
        target={[start.x, CAMERA_AIM_HEIGHT, start.z]}
        targetRef={focusRef}
        zoom="wide"
        blockers={blockers}
      />
      <DistrictView
        layout={MARKET_ROW_LAYOUT}
        viewer={viewer.current}
        viewerRef={viewer}
        night={sky.night}
        hour={sky.hour}
      />
      <Traffic
        lanes={lanes}
        seed={MARKET_ROW_LAYOUT.def.seed}
        hours={sky.hour}
        parked={parked}
        walkersRef={walkers}
        viewerRef={viewer}
      />
      <MarketStalls layout={MARKET_ROW_LAYOUT} market={MARKET_ROW_MARKET} />
      <VenueCounters layout={MARKET_ROW_LAYOUT} />
      <CityLife
        layout={MARKET_ROW_LAYOUT}
        market={MARKET_ROW_MARKET}
        viewerRef={viewer}
        hours={hour}
        day={today}
        weather={weather.id}
        onSky={setSky}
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
