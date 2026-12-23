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
  HARBOUR,
  PIER,
  isWetWeather,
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
import { seaSkyAt } from '../sea/seaSkyState.ts';
import type { Wake } from '../sea/Ocean.tsx';
import { Harbour } from '../sea/harbour/Harbour.tsx';
import { Rainfall } from '../winter/Rainfall.tsx';
import { weatherAsked } from '../weatherNow.ts';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { ShadowOnlyLayer } from './MergeLocal.tsx';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { CoastPlace } from './CoastPlace.tsx';
import { GullBeach } from './beach/GullBeach.tsx';
import { coastPeople } from './coastPeople.ts';
import { useCoastDetail } from './coastTier.ts';
import { lightHour } from '../winter/light.ts';

const DAY = 1440;
const L = COAST_LAYOUT;
const FAR = 1e5;

function Scene({
  minuteOfDay,
  frozen,
  viewer,
  raccoon,
  lightAt: staged,
}: DistrictSceneProps): React.JSX.Element {
  const hours = staged ?? lightHour(minuteOfDay / 60);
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
  /* The sky the review page asks for (`&weather=rain`); the game's own roll is the street's. */
  const asked = useMemo(weatherAsked, []);
  const wet = asked !== null && isWetWeather(asked.id) ? 1 : 0;
  const nightShare = useMemo(() => seaSkyAt(hours, wet).night, [hours, wet]);
  const secondsRef = useRef(0);
  const wakesRef = useRef<Wake[]>([]);

  useFrame((_, delta) => {
    if (!frozen) minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
    crossingRef.current = coastCrossingState(minuteRef.current);
    secondsRef.current = minuteRef.current * RAIL_REAL_SECONDS_PER_SIM_MINUTE;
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
      <SkyDome hours={hours} tier="mid" wet={wet} />
      <SeaEnvironment hours={hours} wet={wet} />
      <DistrictLight hours={hours} reach={COAST_SHADOW_REACH_M} wet={wet} />
      {wet > 0 ? <Rainfall /> : null}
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
        wet={wet}
        wakesRef={wakesRef}
      />
      <Harbour
        night={nightShare}
        wet={wet}
        peopleShare={Math.min(1, detail.peopleShare * 2.2)}
        secondsRef={secondsRef}
        wakesRef={wakesRef}
        viewerRef={viewerRef}
        rolesRef={rolesRef}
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
    /* The harbour by day: from the quay over the pontoons, the boats, the mole and its lighthouse. */
    harbour: {
      eye: [176, 3.2, HARBOUR.apron.quayZ + 2.5],
      at: [110, -0.5, -92],
      fov: 52,
      minute: 11 * 60 + 20,
    },
    /* Sunset from the pier's head, out over the sea to the ship on the horizon. */
    sunset: {
      eye: [PIER.x + 3, 2.4, PIER.toZ + 2],
      at: [PIER.x - 260, 4, PIER.toZ - 900],
      fov: 50,
      minute: 19 * 60 + 25,
    },
    /* Night on the harbour front: the cafes lit, the lamps drawn out across the basin. */
    night: {
      eye: [96, 2.1, -104],
      at: [150, -0.4, -48],
      fov: 54,
      minute: 22 * 60 + 10,
    },
    /* The boarding: the couple coming down the gangway to the speedboat (`BOARDING`). */
    boarding: { eye: [152, 0.5, -59.4], at: [138, -0.9, -61.5], fov: 54, minute: 590 },
    /* From the quay behind the couple, down the gangway and the pontoon's timber to the speedboat. */
    jetty: { eye: [138.6, 1.4, -46.5], at: [140.6, -1.5, -62], fov: 54, minute: 593.2 },
    /* Into the speedboat's cockpit: the two at the wheel, about to cast off. */
    helm: { eye: [142.9, 1.0, -60.4], at: [140.6, -1.4, -67], fov: 56, minute: 598.6 },
    /* Over the driver's shoulder as the speedboat runs out of the harbour: dash, wheel, the bay ahead. */
    drive: { eye: [105.9, 1.25, -147.1], at: [100.5, -1.3, -160.5], fov: 60, minute: 608.67 },
    /* Yacht Row from the pontoon's end: the moored yachts, people aboard, the breakwater behind. */
    yachts: { eye: [148, 3.2, -84], at: [188, -0.4, -101], fov: 54, minute: 12 * 60 + 30 },
    /* On the hero yacht's aft deck, looking forward through the open doors into the lit saloon. */
    saloon: { eye: [178.9, 1.55, -95.9], at: [166, 0.9, -94.6], fov: 66, minute: 12 * 60 + 30 },
    /* The anchorage: the superyacht and its neighbours out in the bay. */
    anchorage: { eye: [96, 5, -150], at: [30, -0.5, -262], fov: 50, minute: 12 * 60 + 30 },
    /* From the mole's head, out over the bay: yachts, speedboats, the ferry and the ships. */
    bay: { eye: [90, 3.4, -126], at: [-20, -1, -330], fov: 54, minute: 12 * 60 + 10 },
    /* Rain on the basin, down from the gangway (with `&weather=rain`). */
    rain: {
      eye: [146, 2.4, HARBOUR.apron.quayZ + 1],
      at: [128, -1.6, -66],
      fov: 54,
      minute: 15 * 60,
    },
  },
  Scene,
};
