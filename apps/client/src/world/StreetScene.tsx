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

import { Winter } from './winter/Winter.tsx';
import { RainStreet } from './winter/RainStreet.tsx';
import { FacadeLife, chimneyParts } from './life/FacadeLife.tsx';
import { Pigeons } from './life/Pigeons.tsx';
import { winterAsked } from './winter/season.ts';
import { useSignalClock } from '../nav/signalClock.ts';
import { winterSky } from './winter/light.ts';
import { coldOfAir } from '../scene/lighting/outdoorSun.ts';
import { SnowPile, StreetStory } from './winter/StreetStory.tsx';
import { Breath } from './winter/Breath.tsx';
import { ColdIdle } from './winter/ColdIdle.tsx';
import type { StagePose } from '../comedy/gate/blocking.ts';
import { FILM_CLOCK, FilmCamera, filmAsked } from './winter/FilmCamera.tsx';
import { FilmSlot } from '../film/FilmSlot.tsx';
import { pitch2ShotAsked } from '../film/asked.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { AgXToneMapping, PCFShadowMap } from 'three';
import {
  CAMERA,
  CITY_FILM,
  CITY_LIGHT,
  MARKET_ROW_MARKET,
  MARKET_ROW_KIT,
  pitch2Shot,
  SNOW_CREW,
  STREET_GLOW,
  SUNBURN_TINT,
  type CharacterId,
  isWetWeather,
} from '@roomate/content';
import { clockHour, createClock, signalSeconds, type MoverState } from '@roomate/sim';
import { weatherToday } from './weatherNow.ts';
import { CameraRig } from '../scene/CameraRig.tsx';
import { cameraOffset } from '../scene/cameraFraming.ts';
import { registerWorldFrame } from '../scene/cameraView.ts';
import { LocalPlayer } from '../scene/LocalPlayer.tsx';
import type { Motion } from '../scene/CharacterRig.tsx';
import type { InputSource } from '../input/useInput.ts';
import { useGameStore } from '../game/store.ts';
import { debugHour } from '../perf/stats.ts';
import { drawnRatio } from '../perf/pixelRatio.ts';
import { AfterDoor } from '../perf/AfterDoor.tsx';
import { LatePlayer } from '../perf/LatePlayer.tsx';
import { AdaptiveQuality } from '../perf/AdaptiveQuality.tsx';
import { LetGoOfCanvas } from '../perf/LetGoOfCanvas.tsx';
import { StreetCostProbe } from './StreetCostProbe.tsx';
import { perfStats } from '../perf/stats.ts';
import { DistrictView } from './DistrictView.tsx';
import { HeroCorner } from './heroCorner/HeroCorner.tsx';
import { Frontage } from './frontage/Frontage.tsx';
import { DeepEndFront } from './nightlife/deepEnd/DeepEndFront.tsx';
import { KerbSnow } from './winter/KerbSnow.tsx';
import { snowReliefGeometry } from './winter/snowRelief.ts';
import { PawPrints } from './winter/PawPrints.tsx';
import {
  HOME_LANDMARK,
  MARKET_ROW_LAYOUT,
  MARKET_ROW_OBSTACLES,
  MARKET_ROW_FRONTAGE,
  MARKET_ROW_PLANTING,
  MARKET_ROW_CAMERA_BLOCKERS,
  MARKET_ROW_WAYS,
  MARKET_ROW_CITY_BOXES,
  MARKET_ROW_KIT_LAYOUT,
  MARKET_ROW_SIGNS,
  MARKET_ROW_FACADE_SIGNS,
  MARKET_ROW_BANNERS,
  MARKET_ROW_TOWER_SIGNS,
  MARKET_ROW_KIT_PLAN,
  MARKET_ROW_BOX_LAYOUT,
} from './marketRow.ts';
import { marketRowParts } from './marketRowParts.ts';
import { marketRowStanding, parkedBoxes } from './marketRowStanding.ts';
import { reportStill, useVehicleSource } from './presence/vehicleFootprints.ts';
import { KitStreet } from './kit/KitStreet.tsx';
import { CityTowers } from './city/CityTowers.tsx';
import { CitySigns } from './city/CitySigns.tsx';
import { FacadeSigns } from './city/FacadeSigns.tsx';
import { Festoons } from './city/Festoons.tsx';
import { StreetBanners } from './city/StreetBanners.tsx';
import { SquareView } from './SquareView.tsx';
import { KerbBoards } from './rail/KerbBoards.tsx';
import { Planting } from './landscape/Planting.tsx';
import { useGarage } from '../state/garage.ts';
import { usePlace } from './place/placeStore.ts';
import { useDriving } from '../state/driving.ts';
import { installHeightFog } from '../render/heightFog.ts';
import '../render/goodPixels.ts';
import { useGraphicsTier } from '../render/graphicsTier.ts';
import { RenderFoundation } from '../render/foundation/RenderFoundation.tsx';
import { SurfaceStreamer } from '../render/SurfaceStreamer.tsx';
import { Sharpen } from '../render/openingPicture.ts';
import { CityPost } from './city/CityPost.tsx';
import { beyondReach } from './city/towerReach.ts';
import { TowerShadows } from './city/TowerShadows.tsx';
import { RowPaving } from './city/RowPaving.tsx';
import { StreetLevelView, streetLevelAsked } from '../render/StreetLevelView.tsx';
import { NightLights } from '../render/NightLights.tsx';
import { STREET_WET } from './detailMap.ts';
import { CityLife } from './life/CityLife.tsx';
import { WithCrowd } from './life/Crowd.tsx';
import { GroundShadow } from './life/GroundShadow.tsx';
import { cycleLanesOfDistrict, lanesOfDistrict } from './transit/lanes.ts';
import { Cyclists, bikeCapacity } from './transit/Cyclists.tsx';
import { createRideLink } from './life/rideLink.ts';
import { GroundProvider } from '../scene/walk/ground.ts';
import { marketRowGround } from './marketRowSolid.ts';
import { districtRoads } from './road/districtRoads.ts';
import { signalNodesOf } from './road/signalNodes.ts';
import { ownedKerbVehicles, parkedClearOf, parkedVehiclesOf } from './transit/parked.ts';
import { drivablesOf, nearestDrivable } from './transit/drivable.ts';
import { DriveSeat } from './transit/DriveSeat.tsx';
import { DrivePrompt } from './transit/DrivePrompt.tsx';
import type { DrawnVehicle } from './vehicle/drawn.ts';
import { HeroVehicles, fleetOnly, splitOwned } from './vehicles/index.ts';
import type { Ride } from '../scene/LocalPlayer.tsx';
import { Traffic } from './transit/Traffic.tsx';
import { Footsteps } from '../audio/Footsteps.tsx';
import { CharacterSunburn } from '../scene/lighting/characterEnv.ts';
import { useTrip } from '../state/trip.ts';
import { SquareTone } from '../audio/SquareTone.tsx';
import { EngineTone } from '../audio/EngineTone.tsx';
import { SoundListener } from '../audio/SoundListener.tsx';
import { streetSurfaceOf } from './streetSurface.ts';
import { WorldLens } from '../film4/WorldLens.tsx';
import { paintSkyAt } from './vehicle/paintSky.ts';

/* The street's fog lies on the ground: installed before anything compiles. */
installHeightFog();

/** How far up the raccoon the camera aims, in metres. The flat uses the same. */
const CAMERA_AIM_HEIGHT = 0.6;

/**
 * How often the street asks whether the player is beside their own car, in
 * milliseconds. Eight times a second, the rate the counter prompt polls at.
 */
const NEARBY_POLL_MS = 125;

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
  const sunburnt = useTrip((s) => s.sunburnt);
  const asked = useMemo(() => (typeof window === 'undefined' ? null : debugHour()), []);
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
  const [clockSky, setSky] = useState({ hour, night: 0 });
  const viewer = useRef({ x: start.x, z: start.z });
  /*
   * The raccoon, as the one thing on the road the traffic must not hit. An
   * array because a lane can carry several of them once other players walk
   * this street; one entry is all this scene has today.
   */
  const walkers = useRef<readonly { x: number; z: number }[]>([{ x: start.x, z: start.z }]);
  const lanes = useMemo(() => lanesOfDistrict(MARKET_ROW_LAYOUT), []);
  /* The cycle lanes, and the slots the far crowd keeps for their riders. */
  const cycleLanes = useMemo(() => cycleLanesOfDistrict(MARKET_ROW_LAYOUT), []);
  const bikeRide = useMemo(() => createRideLink(bikeCapacity(cycleLanes)), [cycleLanes]);
  /* The junctions the road kit signals, so the cars obey the same poles
     and stop on the same painted lines. */
  const signals = useMemo(() => signalNodesOf(districtRoads(MARKET_ROW_KIT_LAYOUT)), []);
  /*
   * Signal seconds, running: `CityLife` writes it from the street's own
   * clock every frame, and the heads on the poles and the cars at the lines
   * both read it, so a light changes on the second the cars move.
   */
  const signalClock = useRef(signalSeconds(today, hour * 60));
  useSignalClock(signalClock);
  /*
   * The street's parked cars, and the player's own at the kerb outside their
   * door. One fleet: a car you own is the same object as a car the generator
   * parked, so it costs matrix entries rather than draw calls — and the
   * receipt that says "it is at your kerb" is now true on the street.
   */
  const ownGarage = useGarage((s) => s.garage);
  /*
   * The player's own row, pose and record together, with anything they have
   * driven somewhere standing where they left it rather than back at their
   * own kerb. `state/driving.ts` says why that memory is there.
   */
  const left = useDriving((s) => s.left);
  const riding = useDriving((s) => s.riding);
  const row = useMemo(
    () => ownedKerbVehicles(MARKET_ROW_LAYOUT, HOME_LANDMARK, ownGarage.vehicles),
    [ownGarage],
  );
  const kerb = useMemo(
    () =>
      row.map((pair) => {
        const moved = left[pair.record.id];
        return moved === undefined
          ? pair
          : { record: pair.record, drawn: { ...pair.drawn, ...moved } };
      }),
    [row, left],
  );
  /* The one being driven is drawn by `DriveSeat` instead: a car cannot be
     at the kerb and under the player at the same time. */
  const mine = useMemo(
    () => kerb.filter((pair) => pair.record.id !== riding?.vehicleId).map((pair) => pair.drawn),
    [kerb, riding],
  );
  const drivables = useMemo(() => drivablesOf(kerb), [kerb]);
  /* Owned vehicles with a model in the collection are drawn as that model
     by `HeroVehicles`; the rest stay in the fleet's instanced meshes. */
  const owned = useMemo(() => splitOwned(mine), [mine]);
  const parked = useMemo(
    () => [
      ...parkedClearOf(
        parkedVehiclesOf(MARKET_ROW_LAYOUT),
        mine,
        row.map((pair) => pair.drawn),
      ),
      ...owned.fleet,
    ],
    [mine, owned, row],
  );
  /*
   * The day's sky, rolled from the district's seed so that the light and the
   * crowd agree about the weather and so does every other device.
   */
  const weather = useMemo(() => weatherToday(today, MARKET_ROW_LAYOUT.def.seed), [today]);
  /*
   * The graphics pipeline for this device (`docs/QUALITY-BAR.md`): which of
   * shadows, the post stack and the streamed surfaces it draws.
   */
  const { tier, settings } = useGraphicsTier();
  const farTower = useMemo(
    () => beyondReach(MARKET_ROW_LAYOUT, settings.towerReliefM),
    [settings.towerReliefM],
  );
  const streetLevel = useMemo(() => streetLevelAsked(), []);
  const winter = useMemo(() => winterAsked(), []);
  const lying = useMemo(() => (winter ? snowReliefGeometry() : undefined), [winter]);
  /* A winter afternoon is short: the light runs ahead of the clock (`winter/light.ts`). */
  const sky = useMemo(() => (winter ? winterSky(clockSky) : clockSky), [winter, clockSky]);
  const filming = useMemo(() => filmAsked(), []);
  /*
   * Pitch film 2's street shots: its own cast, no player and no street story
   * of the day. Its gameplay shots (stage `play`) are the game as played, so
   * they keep the player.
   */
  const filmShot = useMemo(() => {
    const id = pitch2ShotAsked();
    return id !== null && pitch2Shot(id)?.stage === 'street' ? id : null;
  }, []);
  /* The street story's cast where the beats have them, for their breath in the cold. */
  const staged = useRef<StagePose['actors']>([]);
  useEffect(() => {
    perfStats.tier = tier;
    return () => {
      perfStats.tier = 'none';
    };
  }, [tier]);
  /*
   * How wet the ground is: a little by day, damp after dark — the night
   * reference is a street after rain — and soaked when it is raining. One
   * uniform every ground material shares, so this is not a recompile.
   */
  const cloud = weather.id === 'bright' ? 0 : 1;
  const wetness = isWetWeather(weather.id)
    ? CITY_LIGHT.wetInRain
    : CITY_LIGHT.wetByDay + (CITY_LIGHT.wetByNight - CITY_LIGHT.wetByDay) * sky.night;
  useEffect(() => {
    STREET_WET.value = wetness;
  }, [wetness]);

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

  /*
   * The three things a drive writes every frame, and the one it reads.
   *
   * Refs rather than state: the pose of a moving car changes sixty times a
   * second, and the only things that change when a player gets in or out
   * are the mode in `state/driving.ts` and these.
   */
  const crossing = usePlace((st) => st.crossing);
  const driven = useRef<DrawnVehicle | null>(null);
  /* What the fleet is told is being driven: nothing, when a model draws it. */
  const fleetDriven = useMemo(() => fleetOnly(driven), []);
  const ride = useRef<Ride | null>(null);
  const stopped = useRef(true);
  const setNearby = useDriving((s) => s.setNearby);
  const stepOut = useDriving((s) => s.stepOut);

  const onMove = (state: MoverState, _steppedSeconds: number, stand: number): void => {
    /* Driving, the camera, the streaming viewer and the thing the traffic
       gives way to are all the car: `DriveSeat` writes them, and the mover
       is only along for the ride. */
    if (ride.current !== null) {
      motionRef.current.facing = state.facing;
      /*
       * And he is not walking. The mover is still stepped while he rides, so
       * the speed it last reported stayed on the ref: get into a car at a
       * run and the footstep bed played for the whole drive, and the rig
       * read a walking raccoon in the driver's seat.
       */
      motionRef.current.speed = 0;
      return;
    }
    focusRef.current[0] = state.x;
    /* Back down from the cabin: a drive aims the camera higher, and a
       raccoon back on his feet is framed at his own height again. */
    focusRef.current[1] = CAMERA_AIM_HEIGHT + stand;
    focusRef.current[2] = state.z;
    viewer.current.x = state.x;
    viewer.current.z = state.z;
    walkers.current = [{ x: state.x, z: state.z }];
    motionRef.current.x = state.x;
    motionRef.current.z = state.z;
    motionRef.current.facing = state.facing;
    motionRef.current.speed = state.speed;
    motionRef.current.stand = stand;
    /*
     * Where the raccoon is on the street, for the debug read-out and for the
     * walk-through tests that have to know when it has reached a counter.
     * Behind `?debug=1` like everything else in that record: nothing is
     * attached to a player's window.
     */
    perfStats.x = state.x;
    perfStats.z = state.z;
  };

  /*
   * Which of the player's own vehicles is in reach, polled eight times a
   * second — the same rate the counter prompt uses, and for the same reason:
   * walking up to your own car happens a handful of times in a session, and
   * a render on every frame of a walk costs more than the street does to
   * draw.
   */
  useEffect(() => {
    if (riding !== null || drivables.length === 0 || crossing !== null) {
      setNearby(null);
      return;
    }
    const tick = (): void => {
      setNearby(nearestDrivable(drivables, viewer.current));
    };
    tick();
    const timer = window.setInterval(tick, NEARBY_POLL_MS);
    return () => {
      window.clearInterval(timer);
      setNearby(null);
    };
  }, [drivables, riding, crossing, setNearby]);

  /* Has the car stopped, for the get-out pill. Polled at the same rate. */
  const [atRest, setAtRest] = useState(true);
  useEffect(() => {
    if (riding === null) {
      setAtRest(true);
      return;
    }
    const timer = window.setInterval(() => {
      setAtRest(stopped.current);
    }, NEARBY_POLL_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [riding]);

  /* Leaving the street puts the player back on their feet. The car stays
     where it was parked: `DriveSeat` records that as it goes. */
  useEffect(
    () => () => {
      stepOut();
    },
    [stepOut],
  );

  /*
   * The stick. Driving, the car has it and the raccoon has none of it —
   * `DriveSeat` reads the same source, and a mover still being fed would
   * walk the raccoon out through the bodywork.
   */
  const walking = useMemo<InputSource>(
    () => ({
      read: () => (ride.current === null ? input.read() : { x: 0, z: 0, run: false }),
      setStick: input.setStick,
    }),
    [input],
  );

  const offset = useMemo(
    () => cameraOffset(CAMERA.distancePortraitWide, CAMERA.pitchLandscape),
    [],
  );
  /* The blocks and the towers, so the camera behind the raccoon never ends up inside one. */
  const blockers = MARKET_ROW_CAMERA_BLOCKERS;
  /* And what stands on the street, cars at the kerb included, so nothing is between it and him. */
  const kerbSource = useVehicleSource('kerb');
  useEffect(() => {
    reportStill(kerbSource, parkedBoxes(parked));
  }, [kerbSource, parked]);
  /*
   * What is under his feet out here. The flat's reader answers for the
   * flat's rooms and `board` for everywhere else, so until now a raccoon on
   * the Row would have sounded like a raccoon on the landing — if the
   * street had had footsteps at all, which it did not.
   */
  const underfoot = useMemo(() => streetSurfaceOf(MARKET_ROW_LAYOUT), []);
  /*
   * The market's stalls and the pavement counters, drawn in the district's
   * own instanced meshes.
   *
   * They had an instanced mesh each, and the shapes are the district's own
   * — a counter is a `stall`, a leg is a `post`, a keeper's head is a
   * `crown` — so the street was paying three draw calls to draw thirty
   * boxes in materials it had already bound. `docs/FEEL.md` §6 budgets
   * forty calls for the whole frame; this is three of them back.
   */
  const kit = useMemo(() => [...marketRowParts(), ...chimneyParts(MARKET_ROW_BOX_LAYOUT)], []);

  return (
    <>
      <Canvas
        resize={{ offsetSize: true }}
        shadows={{ enabled: settings.shadows, type: PCFShadowMap }}
        dpr={drawnRatio()}
        gl={{
          /* With the post stack on, SMAA does the edges and the buffer's
             own multisampling would be paid for twice. */
          antialias: !settings.post,
          powerPreference: 'high-performance',
          toneMapping: AgXToneMapping,
          toneMappingExposure: CITY_LIGHT.exposure,
        }}
        camera={{
          fov: CAMERA.fov,
          near: 0.3,
          far: 900,
          position: [start.x + offset.x, CAMERA_AIM_HEIGHT + offset.y, start.z + offset.z],
        }}
      >
        {/*
         * The render foundation's downtown look: the hour's HDRI as the sky
         * light, a fitted soft sun shadow round the player, tinted height
         * fog. It replaces the old hemisphere and ambient fill, which lit
         * every face the same and left the street without shade.
         */}
        <RenderFoundation
          district="downtown"
          hour={sky.hour}
          cloud={cloud}
          focusRef={focusRef}
          lampsGivenBack={winter ? 1 : STREET_GLOW.bare}
        />
        <NightLights layout={MARKET_ROW_LAYOUT} tier={tier} night={sky.night} viewerRef={viewer} />
        <SurfaceStreamer enabled={settings.surfaceMaps} />
        <RowPaving />
        <Sharpen />
        {winter ? (
          <Winter
            sleet={weather.id === 'sleet'}
            clear={weather.id === 'bright'}
            cold={coldOfAir(sky.hour)}
          />
        ) : null}
        {!winter && weather.id === 'rain' ? <RainStreet /> : null}
        {winter ? <KerbSnow layout={MARKET_ROW_LAYOUT} /> : null}
        {winter ? <PawPrints /> : null}
        {winter ? (
          <SnowPile x={SNOW_CREW.feud.x} z={SNOW_CREW.feud.z} radius={SNOW_CREW.feud.heapM} />
        ) : null}
        <Frontage plan={MARKET_ROW_FRONTAGE} winter={winter} />
        <DeepEndFront winter={winter} hour={clockSky.hour} night={sky.night} />
        {winter && filmShot === null ? (
          <AfterDoor turn={1}>
            <StreetStory
              player={characterId}
              {...(filming ? { time: () => FILM_CLOCK.current - CITY_FILM.storyFromS * 1000 } : {})}
              onPose={(pose) => {
                staged.current = pose.actors.filter((a) => a.onStage);
              }}
            />
          </AfterDoor>
        ) : null}
        {winter && filmShot === null && !filming ? <ColdIdle motionRef={motionRef} /> : null}
        {winter ? (
          <Breath
            heads={() => [
              ...(filming || filmShot !== null
                ? []
                : [
                    {
                      id: 'player',
                      x: motionRef.current.x,
                      z: motionRef.current.z,
                      facing: motionRef.current.facing,
                    },
                  ]),
              ...staged.current.map((a) => ({ id: a.id, x: a.x, z: a.z, facing: a.facing })),
            ]}
            viewerRef={viewer}
          />
        ) : null}
        {/* Named, so a staged still can clear the skyline and the road (`stills/`). */}
        <group name="street-skyline">
          <CityTowers
            boxes={MARKET_ROW_CITY_BOXES}
            night={sky.night}
            shadows={settings.shadows}
            hour={sky.hour}
            far={farTower}
          />
          <TowerShadows
            boxes={MARKET_ROW_CITY_BOXES}
            hour={sky.hour}
            cloud={cloud}
            focusRef={focusRef}
          />
          <CitySigns signs={MARKET_ROW_SIGNS} night={sky.night} />
          <FacadeSigns signs={MARKET_ROW_FACADE_SIGNS} night={sky.night} />
        </group>
        <group name="street-banners">
          <Festoons night={sky.night} />
          <StreetBanners plan={MARKET_ROW_BANNERS} night={sky.night} />
          <StreetBanners plan={MARKET_ROW_TOWER_SIGNS} night={sky.night} />
        </group>
        <HeroCorner layout={MARKET_ROW_BOX_LAYOUT} winter={winter} night={sky.night} />
        {streetLevel ? (
          <StreetLevelView motionRef={motionRef} />
        ) : (
          <CameraRig
            target={[start.x, CAMERA_AIM_HEIGHT, start.z]}
            targetRef={focusRef}
            zoom="wide"
            blockers={blockers}
            ways={MARKET_ROW_WAYS}
            things={marketRowStanding()}
          />
        )}
        <DistrictView
          layout={MARKET_ROW_KIT_LAYOUT}
          street={MARKET_ROW_LAYOUT}
          viewer={viewer.current}
          viewerRef={viewer}
          night={sky.night}
          hour={sky.hour}
          extra={kit}
          wetness={wetness}
          cold={winter || isWetWeather(weather.id)}
          signalClockRef={signalClock}
        />
        {/* The buildings rebuilt with the district kit: walls with depth, real shopfronts. */}
        <KitStreet
          kit={MARKET_ROW_KIT}
          plots={MARKET_ROW_KIT_PLAN.plots}
          signs={MARKET_ROW_KIT_PLAN.signs}
          banners={MARKET_ROW_KIT_PLAN.banners}
          counters={MARKET_ROW_KIT_PLAN.counters}
          night={sky.night}
          shadows={settings.shadows}
          lying={lying}
        />
        <FacadeLife layout={MARKET_ROW_BOX_LAYOUT} cold={winter || isWetWeather(weather.id)} />
        <Pigeons
          square={MARKET_ROW_LAYOUT.square}
          buildings={MARKET_ROW_BOX_LAYOUT.buildings}
          viewerRef={viewer}
        />
        <Planting plants={MARKET_ROW_PLANTING.plants} weather={weather.id} winter={winter} />
        <group name="street-traffic">
          <Traffic
            drivenRef={fleetDriven}
            lanes={lanes}
            seed={MARKET_ROW_LAYOUT.def.seed}
            hours={clockSky.hour}
            signals={signals}
            clockRef={signalClock}
            parked={parked}
            walkersRef={walkers}
            viewerRef={viewer}
            snow={winter}
            {...(filming || filmShot !== null ? { lensClearM: CITY_FILM.lensClearM } : {})}
          />
          {/* No bicycle rides without its rider, and the crowd draws those. */}
          <AfterDoor turn={0}>
            <WithCrowd fade>
              <Cyclists
                lanes={cycleLanes}
                seed={MARKET_ROW_LAYOUT.def.seed}
                hours={clockSky.hour}
                signals={signals}
                clockRef={signalClock}
                link={bikeRide}
              />
            </WithCrowd>
          </AfterDoor>
        </group>
        <HeroVehicles
          parked={owned.models}
          riding={riding}
          drivenRef={driven}
          sky={paintSkyAt(sky.hour)}
        />
        {/*
        Fairlight Square: the park and the venue's terrace, drawn only
        while somebody is near enough to see them.
      */}
        <SquareView layout={MARKET_ROW_LAYOUT} viewerRef={viewer} />
        {/* The Loop's stops, each with its live Tailway departure panel (Lane 14). */}
        <group name="street-boards">
          <KerbBoards />
        </group>
        <group name="street-crowd">
          <GroundProvider value={marketRowGround()}>
            <CityLife
              layout={MARKET_ROW_LAYOUT}
              market={MARKET_ROW_MARKET}
              viewerRef={viewer}
              hours={hour}
              day={today}
              weather={weather.id}
              onSky={setSky}
              signalClockRef={signalClock}
              ride={bikeRide}
              breathe={winter}
              snowCrew={winter}
              putOut={MARKET_ROW_FRONTAGE.blocks}
            />
          </GroundProvider>
        </group>
        {/*
        The street draws without a shadow map, so without this the raccoon
        is a sticker laid on the pavement — the founder's own reading of
        `docs/screens/lane2/street-390x844.jpg`. One disc under the feet,
        one draw call, and he is standing on the road instead of over it.
      */}
        {settings.shadows ? null : <GroundShadow atRef={viewer} ground={marketRowGround()} />}
        {/*
        The one sound a player makes themselves. The sound engine on the
        shell has played the street's bed and its rain for a while, so out of
        doors was never truly silent — but a bed is weather and this is a
        body, and the stick answered with nothing until now. Paving and
        tarmac are two samples the flat already carries.
      */}
        <Footsteps motion={motionRef} surface={underfoot} />
        {/* Fairlight Square's garden, night and fountain, by distance. */}
        <SquareTone layout={MARKET_ROW_LAYOUT} />
        {/* The ear, at the raccoon's head, facing the way the camera faces. */}
        <SoundListener motion={motionRef} />
        {filming || filmShot !== null ? null : (
          /* Home from the coast, sunburnt (`characterEnv.ts`). */
          <CharacterSunburn value={sunburnt ? SUNBURN_TINT.amount : 0}>
            <LatePlayer>
              <GroundProvider value={marketRowGround()}>
                <LocalPlayer
                  characterId={characterId}
                  start={start}
                  arrivals={arrivals}
                  obstacles={MARKET_ROW_OBSTACLES}
                  input={walking}
                  onMove={onMove}
                  rideRef={ride}
                />
              </GroundProvider>
            </LatePlayer>
          </CharacterSunburn>
        )}
        {/*
        The drive. Mounted only while the player is in something, so a
        street nobody is driving on pays nothing for it, and it draws no
        geometry of its own: the car goes into the fleet's spare slot and
        the driver is the raccoon above.
      */}
        {riding === null ? null : (
          <DriveSeat
            vehicle={riding}
            input={input}
            obstacles={MARKET_ROW_OBSTACLES}
            ways={MARKET_ROW_WAYS}
            night={sky.night > 0.5}
            drivenRef={driven}
            rideRef={ride}
            focusRef={focusRef}
            viewerRef={viewer}
            walkersRef={walkers}
            stoppedRef={stopped}
          />
        )}
        {/* The engine of the car he drives: idle, driving, pulling away. */}
        {riding === null ? null : <EngineTone kindId={riding.kindId} drivenRef={driven} />}
        <AdaptiveQuality />
        <LetGoOfCanvas />
        <StreetCostProbe />
        <CityPost
          settings={settings}
          hour={sky.hour}
          tier={tier}
          winter={winter}
          clear={weather.id === 'bright'}
        />
        {filming ? <FilmCamera /> : null}
        <FilmSlot stage="street" />
        <WorldLens />
        {/* Everybody who shares the street stands on its pavements too. */}
        <GroundProvider value={marketRowGround()}>{children}</GroundProvider>
      </Canvas>
      <DrivePrompt parked={atRest} enabled={crossing === null} />
    </>
  );
}
