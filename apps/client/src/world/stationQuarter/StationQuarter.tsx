/**
 * Kestrel Rise, the station quarter, as a district module (ref 13): the
 * raised island platform under its canopy in the low morning sun, the
 * network's trains calling on both tracks, people waiting and sitting, and
 * the quarter of shops and wires below fading into the haze. Loaded only
 * when the district is visited.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  RAIL_REAL_SECONDS_PER_SIM_MINUTE,
  STATION_QUARTER,
  STATION_QUARTER_LAND,
  REST,
} from '@roomate/content';
import { Crowd } from '../life/Crowd.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { Landforms, type CrownDraw } from '../districts/Landforms.tsx';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { Train } from '../rail/Train.tsx';
import { useStationMaterials } from '../rail/stationMaterials.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { Quarter } from './Quarter.tsx';
import { PLATFORM_TOP, Viaduct } from './Viaduct.tsx';
import { lightHour } from '../winter/light.ts';

const DAY = 1440;
const Q = STATION_QUARTER;
const EAST = Math.PI / 2;
const WEST = -Math.PI / 2;

/** The tracks: the platform is toward -z of the car on the +z track, and the other way round. */
const TRACKS = [
  { z: Q.trackZ, direction: 0, heading: 1, side: -1 },
  { z: -Q.trackZ, direction: 1, heading: -1, side: 1 },
] as const;

/**
 * The ridges stand 230 metres off and more: one crown for a clump of trees,
 * and none behind the crest. They were ten thousand crowns, 800,000
 * triangles, most of them on the far side of the hill. Fewer and wider than
 * this, the crest against the sky was a row of separate balls.
 */
export const RIDGES: CrownDraw = {
  share: 0.45,
  detail: 0,
  groundStep: 10,
  clump: 1.4,
  eyes: [Q.lotsFrom, 0, Q.lotsTo].flatMap((x) =>
    [-Q.backFrontZ, 0, Q.backFrontZ].map((z) => [x, PLATFORM_TOP + 3, z] as const),
  ),
};

function platformSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  /* Waiting behind the tactile strip, along both edges. */
  for (const [x, s, f] of [
    [-30, 1, EAST],
    [-22.5, -1, 0],
    [-9, 1, Math.PI],
    [-4, -1, WEST],
    [4.5, 1, 0.4],
    [13, -1, 0],
    [19.5, 1, Math.PI],
    [27, -1, EAST],
    [36, 1, Math.PI],
  ] as const) {
    out.push({ x, z: s * (Q.islandHalf - 1.75), facing: f, activity: 'standing' });
  }
  /* On the benches. */
  for (const [x, s] of [
    [-44, 1],
    [-28, -1],
    [4, 1],
    [20, -1],
    [36, 1],
  ] as const) {
    out.push({
      x: x + 0.4,
      z: s * 0.95,
      facing: s === 1 ? 0 : Math.PI,
      activity: 'sitting',
      seatY: REST.seat.cut.cushionM,
    });
  }
  /* At the machines. */
  out.push({ x: -37, z: 0.2, facing: Math.PI, activity: 'queuing' });
  out.push({ x: 7.1, z: -0.2, facing: 0, activity: 'standing' });
  return out;
}

function streetSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (const s of [-1, 1] as const) {
    for (let x = -110; x < 120; x += 17) {
      const k = Math.abs(x * 7 + s * 13) % 5;
      out.push({
        x: x + k,
        z: s * (Q.frontZ - 1.2 - (k % 2) * 0.8),
        facing: k % 2 === 0 ? EAST : WEST,
        activity: k === 3 ? 'queuing' : 'standing',
      });
    }
  }
  return out;
}

function Scene({ minuteOfDay, frozen, viewer, raccoon }: DistrictSceneProps): React.JSX.Element {
  const hours = lightHour(minuteOfDay / 60);
  const night = hours < 5.5 || hours > 19.4;
  const minuteRef = useRef(DAY + minuteOfDay);
  const materials = useStationMaterials(night);
  const deck = useMemo(() => placePeople('kestrel-deck', platformSpots()), []);
  const street = useMemo(() => placePeople('kestrel-street', streetSpots()), []);
  const deckRef = useRef(deck);
  const streetRef = useRef(street);
  const viewerRef = useRef(viewer);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());

  useFrame((_, delta) => {
    if (!frozen) minuteRef.current += Math.min(delta, 0.25) / RAIL_REAL_SECONDS_PER_SIM_MINUTE;
  });

  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} fogNear={Q.fog.near} fogFar={Q.fog.far} />
      <Landforms specs={STATION_QUARTER_LAND} crowns={RIDGES} />
      <Viaduct night={night} />
      <Quarter night={night} />
      <group position-y={PLATFORM_TOP}>
        {TRACKS.map((t) => (
          <Train
            key={t.z}
            lineId="moss"
            direction={t.direction}
            trackZ={t.z}
            heading={t.heading}
            platformSide={t.side}
            minuteRef={minuteRef}
            materials={materials}
          />
        ))}
        <Crowd peopleRef={deckRef} capacity={24} viewerRef={viewerRef} rolesRef={rolesRef} />
      </group>
      <Crowd peopleRef={streetRef} capacity={40} viewerRef={viewerRef} rolesRef={rolesRef} />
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

const EYE = PLATFORM_TOP + 1.7;

export const stationQuarter: DistrictModule = {
  id: 'station',
  title: 'Kestrel Rise',
  /* Morning, a train standing at the platform with its doors open (ref 13). */
  bestMinute: 8 * 60 + 12,
  raccoon: { x: -26, y: PLATFORM_TOP, z: -1.9, facing: Math.PI / 2 },
  shots: {
    street: { eye: [-47, EYE, -2.4], at: [10, PLATFORM_TOP + 2.2, 2.6], fov: 58 },
    edge: { eye: [-20, EYE, 2.2], at: [30, PLATFORM_TOP + 1.2, 8], fov: 58 },
    below: { eye: [-40, 1.7, Q.streetZ - 1.5], at: [30, 6, 6], fov: 60 },
    above: { eye: [70, 60, 85], at: [-10, 6, 0], fov: 45 },
  },
  Scene,
};
