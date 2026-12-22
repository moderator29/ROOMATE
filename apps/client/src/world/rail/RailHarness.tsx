/**
 * The Riverside Central harness at `/rail.html`: the station at the new
 * level, until Lane 2 places it in the city layout. A developer tool, like
 * `transit.html`, and not a screen in the game; `build:web` leaves it out.
 *
 * `?view=` forecourt, concourse, platform, interior or aerial; `?hour=` and
 * `?minute=` the sim time (default 08:12, a Moss Line train boarding at
 * platform 3); `?freeze=1` holds the clock for a still; `?tier=` low, mid or
 * high (default high) draws at that graphics tier; `?panel=off` hides the
 * read-out of draw calls, triangles and textures.
 */

import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, Sky } from '@react-three/drei';
import { ACESFilmicToneMapping, Color, Vector3 } from 'three';
import {
  CITY_CROWD_LITE,
  GRAPHICS_TIERS,
  tailwayLine,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  RIVERSIDE_CENTRAL,
  STATION_BUSTLE,
  STATION_CITY,
  type GraphicsTier,
} from '@roomate/content';
import { clockAt, tailwayPlatformShow, type CrowdPerson } from '@roomate/sim';
import { FilmSlot } from '../../film/FilmSlot.tsx';
import { pitch2ShotAsked } from '../../film/asked.ts';
import { SHOT_CLOCK } from '../../film/shotClock.ts';
import { STATION_CLOCK } from '../../stills/stationClock.ts';
import { Measure, type RenderCost } from '../preview/Measure.tsx';
import { Crowd } from '../life/Crowd.tsx';
import { Concourse } from './Concourse.tsx';
import { Platforms, TRACKS } from './Platforms.tsx';
import { StaticBatch } from './StaticBatch.tsx';
import { StationHall } from './StationHall.tsx';
import { Surroundings } from './Surroundings.tsx';
import { STATION_CITY_BOXES } from './stationCity.ts';
import { RankTaxis } from './RankTaxis.tsx';
import { CityTowers } from '../city/CityTowers.tsx';
import { Train } from './Train.tsx';
import { stationPeople } from './stationPeople.ts';
import { createStationBustle } from './stationBustle.ts';
import { trainRiders, type Rider } from './trainRiders.ts';
import { STOP_X } from './Platforms.tsx';
import { useStationMaterials } from './stationMaterials.ts';
import '../transit/harness.css';
import { WorldLens } from '../../film4/WorldLens.tsx';

const DAY = 1440;
const FORECOURT_LIGHT = STATION_CITY.lamps.forecourt;

function query(name: string): string | null {
  if (typeof window === 'undefined') return null;
  return new URLSearchParams(window.location.search).get(name);
}

type View = 'forecourt' | 'concourse' | 'platform' | 'interior' | 'aerial';
const VIEWS: readonly View[] = ['forecourt', 'concourse', 'platform', 'interior', 'aerial'];

function isView(value: string | null): value is View {
  return VIEWS.some((view) => view === value);
}

const TIERS: readonly GraphicsTier[] = ['low', 'mid', 'high'];

function isTier(value: string | null): value is GraphicsTier {
  return TIERS.some((tier) => tier === value);
}

/** Where the camera stands and what it looks at, per view. */
const DEBUG_EYE =
  typeof window === 'undefined' ? null : new URLSearchParams(window.location.search).get('eye');
const SHOTS: Record<
  View,
  { eye: readonly [number, number, number]; at: readonly [number, number, number]; fov: number }
> = {
  forecourt: { eye: [-14, 4.4, 64], at: [2, 7, -8], fov: 48 },
  concourse: { eye: [-19, 1.7, -2.6], at: [-3, 2.6, -12.5], fov: 55 },
  platform: { eye: [-28, 1.75, -38.2], at: [22, 1.5, -33.2], fov: 55 },
  interior: { eye: [31.4, 1.55, -31.1], at: [47, 1.25, -31.6], fov: 62 },
  aerial: { eye: [48, 58, 118], at: [-4, 0, -20], fov: 42 },
};

function Camera({ view }: { readonly view: View }): null {
  const camera = useThree((state) => state.camera);
  const size = useThree((state) => state.size);
  const custom = DEBUG_EYE?.split(',').map(Number);
  const shot =
    custom !== undefined && custom.length === 6
      ? {
          eye: [custom[0] ?? 0, custom[1] ?? 0, custom[2] ?? 0] as const,
          at: [custom[3] ?? 0, custom[4] ?? 0, custom[5] ?? 0] as const,
          fov: 55,
        }
      : SHOTS[view];
  useLayoutEffect(() => {
    camera.position.set(...shot.eye);
    camera.lookAt(new Vector3(...shot.at));
    if ('fov' in camera) {
      /* Keep the horizontal field on narrow, tall screens: widen as the aspect falls. */
      const aspect = size.width / Math.max(1, size.height);
      camera.fov = aspect < 1.5 ? shot.fov * (1.5 / aspect) ** 0.6 : shot.fov;
      camera.updateProjectionMatrix();
    }
  }, [camera, shot, size.width, size.height]);
  return null;
}

/**
 * Advances the sim minute in real time unless frozen. Filming, it runs with
 * the shot's own clock from the asked minute instead, so the timetable is in
 * step with the shot however long the page took to load.
 */
function Clock({
  minuteRef,
  frozen,
  from,
}: {
  readonly minuteRef: { current: number };
  readonly frozen: boolean;
  readonly from: number;
}): null {
  const filming = useMemo(() => pitch2ShotAsked() !== null, []);
  useFrame((_, delta) => {
    if (STATION_CLOCK.seconds !== null) {
      minuteRef.current = from + STATION_CLOCK.seconds / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
      return;
    }
    if (filming) {
      minuteRef.current = from + SHOT_CLOCK.current / 1000 / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
      return;
    }
    if (frozen) return;
    minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
  });
  return null;
}

/** The platform edges: the calm few who stood there are now the moving boarders. */
const PLATFORM_SIDE_Z = RIVERSIDE_CENTRAL.concourse.gateLineZ - 5;

/**
 * Where each train's riders are this frame: carried with their train, and
 * left out while it is not in. Filming, the trains carry nobody but the cast.
 */
function ridersAt(
  lines: readonly (ReturnType<typeof tailwayLine> | undefined)[],
  riders: readonly Rider[],
  minute: number,
  parkedTrack: number | undefined,
): CrowdPerson[] {
  const at = TRACKS.map((track, t) => {
    if (t === parkedTrack) return track.heading * STOP_X;
    const line = lines[t];
    if (line === undefined) return null;
    const show = tailwayPlatformShow(line, 'central', track.direction, minute);
    return show.phase === 'empty' ? null : track.heading * (STOP_X + show.offsetMetres);
  });
  const out: CrowdPerson[] = [];
  for (const rider of riders) {
    const x = at[rider.track];
    if (x === null || x === undefined) continue;
    out.push({ ...rider.person, x: x + rider.dx });
  }
  return out;
}

/**
 * The station's people: the calm few seated and standing (`stationPeople`),
 * the commuters moving round them (`stationBustle`) and the riders inside
 * each train, on the station's own clock, drawn by the street's crowd renderer.
 */
function StationCrowd({
  interior,
  minuteRef,
  viewerRef,
  riders,
  parkedTrack,
}: {
  readonly interior: boolean;
  readonly minuteRef: { readonly current: number };
  readonly viewerRef: { readonly current: { readonly x: number; readonly z: number } };
  readonly riders: readonly Rider[];
  readonly parkedTrack: number | undefined;
}): React.JSX.Element {
  const bustle = useMemo(
    () =>
      createStationBustle(
        stationPeople(interior).filter(
          (p: CrowdPerson) => p.activity !== 'standing' || p.z > PLATFORM_SIDE_Z,
        ),
      ),
    [interior],
  );
  const lines = useMemo(() => TRACKS.map((t) => tailwayLine(t.line)), []);
  const peopleRef = useRef<readonly CrowdPerson[]>(bustle.people);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  useFrame(() => {
    const minute = minuteRef.current;
    bustle.step(minute, (((minute % 1440) + 1440) % 1440) / 60);
    const inTrains = ridersAt(lines, riders, minute, parkedTrack);
    peopleRef.current = inTrains.length === 0 ? bustle.people : [...bustle.people, ...inTrains];
  });
  return (
    <Crowd
      peopleRef={peopleRef}
      capacity={STATION_BUSTLE.capacity + riders.length}
      viewerRef={viewerRef}
      rolesRef={rolesRef}
      lite={CITY_CROWD_LITE}
    />
  );
}

/** Day: a sun with soft shadows, sky fill and a studio of light shapes for reflections. Night: lamps. */
function Light({
  night,
  tier,
}: {
  readonly night: boolean;
  readonly tier: GraphicsTier;
}): React.JSX.Element {
  const { shadows, shadowMapSize } = GRAPHICS_TIERS[tier];
  return (
    <>
      <hemisphereLight
        args={[night ? '#25324a' : '#d6e6f2', night ? '#1c1812' : '#b8ad9b', night ? 0.35 : 0.95]}
      />
      <ambientLight intensity={night ? 0.08 : 0.22} />
      <directionalLight
        position={night ? [-60, 90, 40] : [-70, 95, 60]}
        intensity={night ? 0.25 : 2.6}
        color={night ? '#9fb4e0' : '#fff1dc'}
        castShadow={shadows}
        shadow-mapSize={[shadowMapSize, shadowMapSize]}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
        shadow-camera-left={-110}
        shadow-camera-right={110}
        shadow-camera-top={110}
        shadow-camera-bottom={-110}
        shadow-camera-far={300}
      />
      {/* A warm wash under each platform canopy, day and night. */}
      {!night &&
        RIVERSIDE_CENTRAL.platforms.islands.flatMap((z) =>
          [-30, 10].map((x) => (
            <pointLight
              key={`canopy${x}:${z}`}
              position={[x, RIVERSIDE_CENTRAL.platforms.canopyHeight - 0.5, z]}
              intensity={90}
              distance={30}
              color={STATION_CITY.lamps.pool}
            />
          )),
        )}
      {night && (
        <>
          {[-20, 0, 20].map((x) => (
            <pointLight
              key={`hall${x}`}
              position={[x, 8, -10]}
              intensity={260}
              distance={34}
              color="#ffe2b8"
            />
          ))}
          {[-20, 20].flatMap((x) =>
            RIVERSIDE_CENTRAL.platforms.islands.map((z) => (
              <pointLight
                key={`plat${x}:${z}`}
                position={[x, 4, z]}
                intensity={140}
                distance={26}
                color="#f3f0ff"
              />
            )),
          )}
          {FORECOURT_LIGHT.xs.map((x) => (
            <pointLight
              key={`forecourt${x}`}
              position={[x, FORECOURT_LIGHT.yM, 14]}
              intensity={FORECOURT_LIGHT.intensity}
              distance={FORECOURT_LIGHT.distanceM}
              color={FORECOURT_LIGHT.colour}
            />
          ))}
        </>
      )}
      <Environment resolution={128} frames={1}>
        <Lightformer
          intensity={night ? 0.25 : 2}
          position={[0, 30, 0]}
          rotation-x={Math.PI / 2}
          scale={[80, 80, 1]}
          color={night ? '#334466' : '#ffffff'}
        />
        <Lightformer
          intensity={night ? 0.15 : 1}
          position={[-40, 10, 20]}
          scale={[40, 12, 1]}
          color={night ? '#ffb070' : '#dfeaf5'}
        />
        <Lightformer
          intensity={night ? 0.1 : 0.8}
          position={[40, 8, -20]}
          rotation-y={Math.PI}
          scale={[40, 10, 1]}
          color="#c8d6e4"
        />
      </Environment>
    </>
  );
}

export function RailHarness(): React.JSX.Element {
  const asked = query('view');
  const view: View = isView(asked) ? asked : 'forecourt';
  const hourAsked = Number(query('hour') ?? '8');
  const minuteAsked = Number(query('minute') ?? '12');
  const hour = Number.isFinite(hourAsked) ? hourAsked : 8;
  const minute = Number.isFinite(minuteAsked) ? minuteAsked : 12;
  const frozen = query('freeze') === '1';
  const tierAsked = query('tier');
  const tier: GraphicsTier = isTier(tierAsked) ? tierAsked : 'high';
  const showPanel = query('panel') !== 'off';
  const night = hour >= 19 || hour < 6;
  const minuteRef = useRef(DAY + hour * 60 + minute);
  const [cost, setCost] = useState<RenderCost | null>(null);
  const filming = useMemo(() => pitch2ShotAsked() !== null, []);
  const riders = useMemo(() => (filming ? [] : trainRiders(view === 'interior')), [filming, view]);
  const viewerRef = useRef({ x: SHOTS[view].eye[0], z: SHOTS[view].eye[2] });
  const background = night ? '#0b1220' : '#bcd4e6';

  return (
    <div className="harness">
      <Canvas
        shadows={GRAPHICS_TIERS[tier].shadows ? 'percentage' : false}
        dpr={[1, 2]}
        camera={{ near: 0.1, far: 1600 }}
        gl={{
          antialias: true,
          toneMapping: ACESFilmicToneMapping,
          toneMappingExposure: night ? 1.05 : 0.85,
        }}
        onCreated={({ scene }) => {
          scene.background = new Color(background);
        }}
      >
        <fog
          attach="fog"
          args={[night ? '#0b1220' : '#cbd9e3', night ? 90 : 160, night ? 520 : 900]}
        />
        {!night && (
          <Sky
            distance={4500}
            sunPosition={[-70, 95, 60]}
            turbidity={6}
            rayleigh={1.2}
            mieCoefficient={0.004}
          />
        )}
        <Camera view={view} />
        <Clock minuteRef={minuteRef} frozen={frozen} from={DAY + hour * 60 + minute} />
        <Light night={night} tier={tier} />
        <Station
          night={night}
          minuteRef={minuteRef}
          minuteOfDay={hour * 60 + minute}
          interior={view === 'interior'}
          tier={tier}
        />
        <StationCrowd
          interior={view === 'interior'}
          minuteRef={minuteRef}
          viewerRef={viewerRef}
          riders={riders}
          parkedTrack={view === 'interior' ? 0 : undefined}
        />
        {/* Film 2's station and train shots (`&film=pitch2&shot=`), in the station's own frame. */}
        <FilmSlot stage="station" />
        <WorldLens />
        <Measure onSample={setCost} />
      </Canvas>
      {showPanel && (
        <div className="harness__panel">
          <h1 className="harness__title">Riverside Central</h1>
          <dl className="harness__stats">
            <div>
              <dt>View</dt>
              <dd>{view}</dd>
            </div>
            <div>
              <dt>Tier</dt>
              <dd>{tier}</dd>
            </div>
            <div>
              <dt>Time</dt>
              <dd>{clockAt(hour * 60 + minute)}</dd>
            </div>
            <div>
              <dt>Draw calls</dt>
              <dd>{cost?.calls ?? '…'}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost?.triangles ?? '…'}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost?.textures ?? '…'}</dd>
            </div>
          </dl>
        </div>
      )}
    </div>
  );
}

interface StationProps {
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  readonly minuteOfDay: number;
  readonly interior: boolean;
  readonly tier: GraphicsTier;
}

function Station({
  night,
  minuteRef,
  minuteOfDay,
  interior,
  tier,
}: StationProps): React.JSX.Element {
  const materials = useStationMaterials(night);
  return (
    <group>
      <StaticBatch key={night ? 'night' : 'day'}>
        <StationHall materials={materials} night={night} />
        <Concourse materials={materials} minuteRef={minuteRef} minuteOfDay={minuteOfDay} />
        <Platforms
          materials={materials}
          minuteRef={minuteRef}
          parkedTrack={interior ? 0 : undefined}
        />
        <Surroundings materials={materials} night={night} />
      </StaticBatch>
      <CityTowers
        boxes={STATION_CITY_BOXES}
        night={night ? 1 : 0}
        shadows={false}
        hour={minuteOfDay / 60}
      />
      <RankTaxis />
      {TRACKS.map((track, i) => (
        <Train
          key={track.platform}
          lineId={track.line}
          direction={track.direction}
          trackZ={track.z}
          heading={track.heading}
          platformSide={track.side}
          minuteRef={minuteRef}
          materials={materials}
          parked={interior && i === 0}
          tier={tier}
        />
      ))}
    </group>
  );
}
