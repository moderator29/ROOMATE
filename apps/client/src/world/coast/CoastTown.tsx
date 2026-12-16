/**
 * The coastal tram town as a district module: its sky and light, its
 * clock, the place, and its people on the ground, on the platform and
 * riding the tram. Loaded only when the district is visited.
 *
 * The sky, the environment map and the key light are Lane 38's coastal
 * set (`../sea/`), with the fog pushed out so the islands and the far cape
 * fade into the horizon colour instead of the near water washing out. The
 * water and the beach are `beach/GullBeach.tsx`.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  COAST_LAYOUT,
  COAST_CROWD_LITE,
  COAST_SHADOW_REACH_M,
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
} from '@roomate/content';
import {
  coastCrossingState,
  type CoastTramPose,
  type CrossingState,
  type CrowdPerson,
} from '@roomate/sim';
import { Crowd } from '../life/Crowd.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { ShadowOnlyLayer } from './MergeLocal.tsx';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { CoastPlace } from './CoastPlace.tsx';
import { GullBeach } from './beach/GullBeach.tsx';
import { coastPeople } from './coastPeople.ts';
import { useCoastDetail } from './coastTier.ts';

const DAY = 1440;
const L = COAST_LAYOUT;
const FAR = 1e5;

function Scene({ minuteOfDay, frozen, viewer, raccoon }: DistrictSceneProps): React.JSX.Element {
  const hours = minuteOfDay / 60;
  const night = hours < 5.5 || hours > 19.6;
  const minuteRef = useRef(DAY + minuteOfDay);
  const crossingRef = useRef<CrossingState>(coastCrossingState(DAY + minuteOfDay));
  const posesRef = useRef<CoastTramPose[]>([]);
  const detail = useCoastDetail();
  const people = useMemo(() => coastPeople(), []);
  const deckRef = useRef(people.deck);
  const groundRef = useRef(people.ground);
  const ridersRef = useRef<readonly CrowdPerson[]>(people.riders.map((r) => r.person));
  const viewerRef = useRef(viewer);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());

  useFrame((_, delta) => {
    if (!frozen) minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    crossingRef.current = coastCrossingState(minuteRef.current);
    /* The riders move with whichever tram is on the visible track. */
    const pose = posesRef.current.find((p) => p.phase !== 'away');
    ridersRef.current = people.riders.map((r) => {
      if (pose === undefined) return { ...r.person, x: FAR, z: FAR };
      const h = pose.heading;
      return {
        ...r.person,
        x: pose.frontX - h * r.back,
        z: L.trackZ + h * r.across,
        facing:
          r.person.activity === 'sitting'
            ? h === 1
              ? r.facing
              : r.facing + Math.PI
            : r.facing * h,
      };
    });
  });

  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} reach={COAST_SHADOW_REACH_M} />
      <ShadowOnlyLayer />
      <CoastPlace
        detail={detail}
        night={night}
        minuteRef={minuteRef}
        crossingRef={crossingRef}
        posesRef={posesRef}
      />
      <GullBeach
        detail={detail}
        hours={hours}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        posesRef={posesRef}
      />
      <Crowd
        peopleRef={groundRef}
        capacity={16}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
        lite={COAST_CROWD_LITE}
      />
      <group position-y={L.platform.height}>
        <Crowd
          peopleRef={deckRef}
          capacity={32}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
          lite={COAST_CROWD_LITE}
        />
      </group>
      <group position-y={L.railTop + 1.0}>
        <Crowd
          peopleRef={ridersRef}
          capacity={12}
          viewerRef={viewerRef}
          rolesRef={rolesRef}
          lite={COAST_CROWD_LITE}
        />
      </group>
      {raccoon === null ? null : (
        <StageRaccoon
          characterId="boss"
          x={raccoon.x}
          y={raccoon.y}
          z={raccoon.z}
          facing={(raccoon.facing * 180) / Math.PI}
        />
      )}
    </>
  );
}

const ROAD_Z = (L.coastRoad.seaKerbZ + L.coastRoad.landKerbZ) / 2;

export const coastTown: DistrictModule = {
  id: 'coast',
  title: 'Gull Point',
  /* Golden hour, the outbound tram rolling in toward the halt (refs 02 and 16). */
  bestMinute: 18 * 60 + 54.5,
  raccoon: { x: -52, y: 0.15, z: L.seawall.topZ - 1.2, facing: -Math.PI / 2 },
  shots: {
    /* Ref 02: by the fence between the line and the road, looking along both to the headland. */
    street: { eye: [-6, 1.75, -3.3], at: [-120, 3.5, -7.5], fov: 55 },
    /* Ref 16, 7 s: at the crossing, looking over the plates to the sea. */
    crossing: {
      eye: [L.crossing.centreX - 1.8, 1.6, 12.5],
      at: [L.crossing.centreX + 4, 1.2, -60],
      fov: 54,
    },
    /* Ref 16, 11 s: on the platform, the tram in, the sea beyond. */
    platform: { eye: [-34, 2.6, 3.8], at: [8, 1.8, -2.4], fov: 58, minute: 18 * 60 + 4 },
    /* Along the promenade on the seawall, back toward the town. */
    promenade: { eye: [60, 1.75, -16.4], at: [-40, 3, -6], fov: 54 },
    road: { eye: [40, 1.4, ROAD_Z + 2.3], at: [-80, 2.5, ROAD_Z - 1], fov: 56 },
    /* From the promenade by the bar, down over the umbrellas to the surf. */
    beach: { eye: [-10, 2.2, -16.2], at: [-40, -1.2, -38], fov: 56, minute: 14 * 60 },
    /* At the waterline, back up the beach to the bar, the tower and the halt. */
    shore: { eye: [3, 0.1, -45.2], at: [-16, 0.6, -20], fov: 52, minute: 15 * 60 + 20 },
    /* On the sand in front of the Salty Gull: the counter, its flap, the awning and the menu. */
    bar: { eye: [-16.5, 1.55, -29.5], at: [-22.5, 1.5, -21], fov: 54, minute: 14 * 60 },
    above: { eye: [90, 70, 95], at: [-20, 0, -4], fov: 45 },
  },
  Scene,
};
