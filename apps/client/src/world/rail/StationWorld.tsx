/**
 * Riverside Central, drawn: the hall, the concourse, the platforms and
 * their trains, the city round them, the people and the light. The harness
 * page (`RailHarness.tsx`) and the game (`StationPlace.tsx`) both mount
 * these, so the station a film is shot in is the one a player stands in.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import {
  CITY_CROWD_LITE,
  FLOOR_SHADOW,
  GRAPHICS_TIERS,
  tailwayLine,
  RIVERSIDE_CENTRAL,
  STATION_BUSTLE,
  STATION_CITY,
  type GraphicsTier,
} from '@roomate/content';
import { tailwayPlatformShow, type CrowdPerson } from '@roomate/sim';
import { Crowd } from '../life/Crowd.tsx';
import { Concourse } from './Concourse.tsx';
import { Platforms, STOP_X, TRACKS } from './Platforms.tsx';
import { StaticBatch } from './StaticBatch.tsx';
import { StationHall } from './StationHall.tsx';
import { Surroundings } from './Surroundings.tsx';
import { STATION_CITY_BOXES } from './stationCity.ts';
import { RankTaxis } from './RankTaxis.tsx';
import { CityTowers } from '../city/CityTowers.tsx';
import { Train } from './Train.tsx';
import { stationPeople } from './stationPeople.ts';
import { createStationBustle } from './stationBustle.ts';
import type { Rider } from './trainRiders.ts';
import { useStationMaterials } from './stationMaterials.ts';

const FORECOURT_LIGHT = STATION_CITY.lamps.forecourt;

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
export function StationCrowd({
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
      shade={FLOOR_SHADOW}
    />
  );
}

/** Day: a sun with soft shadows, sky fill and a studio of light shapes for reflections. Night: lamps. */
export function StationLight({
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

interface StationProps {
  readonly night: boolean;
  readonly minuteRef: { readonly current: number };
  readonly minuteOfDay: number;
  readonly interior: boolean;
  readonly tier: GraphicsTier;
}

export function Station({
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
