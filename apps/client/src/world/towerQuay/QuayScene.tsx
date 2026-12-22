/**
 * Tower Quay, drawn: the sky, the light, the ground and the square, the
 * roads with their lamps and signals, the kit's stone podiums, arcades and
 * warehouses, the towers over them and across the river, the trees, the
 * parked cars and the people. One scene for the game and for the district
 * harness, so what is reviewed is what is played.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  QUAY_PLAN,
  ROAD_CLASSES,
  TOWER_QUAY_KIT,
  TOWER_QUAY_ROADS,
  vehicleKind,
  type SpeciesId,
  type VehicleKindId,
} from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { CityTowers } from '../city/CityTowers.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { hash2 } from '../districts/noise.ts';
import { placePeople } from '../districts/people.ts';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { KitRoads } from '../kit/KitRoads.tsx';
import { KitStreet } from '../kit/KitStreet.tsx';
import { Planting } from '../landscape/Planting.tsx';
import { Crowd } from '../life/Crowd.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { QuayCars } from './QuayCars.tsx';
import { QuayGround } from './QuayGround.tsx';
import { corridorHalf, quayDoors, quayKitPlan, quayPeople, quayTowerBoxes } from './quayPlan.ts';

const Q = QUAY_PLAN;
const KIT = TOWER_QUAY_KIT;

function plants(): PlantRecord[] {
  const out: PlantRecord[] = [];
  const add = (species: SpeciesId, x: number, z: number, height: number, spread: number): void => {
    const i = out.length;
    out.push({
      id: `tower-quay-${species}-${String(i)}`,
      species,
      x,
      z,
      y: 0.14,
      rotationY: hash2(i, 0.5) * Math.PI * 2,
      height: height * (0.9 + hash2(i, 3.5) * 0.2),
      spread: spread * (0.9 + hash2(i, 4.5) * 0.2),
      lean: 0.015,
      leanToward: hash2(i, 1.5) * Math.PI * 2,
      tint: hash2(i, 2.5) * 2 - 1,
    });
  };
  const avenue = KIT.trees[0] ?? 'street-plane';
  const second = KIT.trees[1] ?? avenue;
  const kerb = corridorHalf('main') - ROAD_CLASSES.main.pavement + 1.1;
  /* An avenue down both pavements of Quay Street, clear of the junctions. */
  for (const side of [-1, 1] as const) {
    for (let x = -144; x <= 144; x += KIT.furniture.treeEvery) {
      if (Math.abs(x - Q.plumbLaneX) < 16 || Math.abs(x - Q.halyardStreetX) < 16) continue;
      add(avenue, x + (side === 1 ? 5 : 0), Q.boulevardZ + side * kerb, 9.5, 6.4);
    }
  }
  /* The median: a smaller tree between the lamp columns. */
  for (let x = -138; x <= 138; x += 18) {
    if (Math.abs(x - Q.plumbLaneX) < 22 || Math.abs(x - Q.halyardStreetX) < 22) continue;
    add(second, x, Q.boulevardZ, 6.2, 4.2);
  }
  /* Meridian Square: a grove at each end, out of the clock's way. */
  const p = Q.plaza;
  for (const [x, z] of [
    [p.minX + 7, p.minZ + 9],
    [p.minX + 7, p.minZ + 19],
    [p.minX + 7, p.maxZ - 8],
    [p.minX + 17, p.minZ + 8],
    [p.maxX - 6, p.minZ + 16],
    [p.maxX - 16, p.minZ + 8],
    [p.minX + 17, p.maxZ - 7],
  ] as const) {
    add(second, x, z, 7.4, 5);
  }
  /* The quay: a line of trees between the terrace and the walk. */
  for (let x = -140; x <= 140; x += 20) {
    if (Math.abs(x - Q.plumbLaneX) < 12 || Math.abs(x - Q.halyardStreetX) < 12) continue;
    add(avenue, x + 6, Q.quay.fromZ - 5.4, 8, 5.4);
  }
  return out;
}

/** What people who work in towers leave at the kerb. */
const PARKED: readonly VehicleKindId[] = ['sedan', 'compact', 'suv', 'hatchback', 'coupe', 'van'];

/** Cars at the kerb in the parking bays of the two lanes. */
function parked(): DrawnVehicle[] {
  const out: DrawnVehicle[] = [];
  const half = ROAD_CLASSES.commercial.bands.reduce((total, band) => total + band.width, 0) / 2;
  for (const laneX of [Q.plumbLaneX, Q.halyardStreetX]) {
    for (const side of [-1, 1] as const) {
      for (let z = 52; z <= 108; z += 6.2) {
        if (hash2(laneX + side, z) < 0.34) continue;
        const kindId = PARKED[(out.length * 5 + 1) % PARKED.length] ?? 'sedan';
        const { colours } = vehicleKind(kindId);
        out.push({
          x: laneX + side * (half - 1.15),
          z,
          facing: side === 1 ? 0 : Math.PI,
          kindId,
          colour: colours[(out.length * 3) % colours.length] ?? '#8a9097',
        });
      }
    }
  }
  return out;
}

export interface QuaySceneProps extends DistrictSceneProps {
  /** Where the player is, kept up to date, for the tiers of the kit and the crowd. */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows?: boolean;
}

export function QuayScene({
  minuteOfDay,
  viewer,
  raccoon,
  frozen,
  viewerRef,
  shadows = true,
}: QuaySceneProps): React.JSX.Element {
  const hours = minuteOfDay / 60;
  const night = hours < 6.2 || hours > 18.6 ? 1 : hours > 17.4 ? (hours - 17.4) / 1.2 : 0;
  const plan = useMemo(quayKitPlan, []);
  const doors = useMemo(() => quayDoors(plan.plots), [plan]);
  const towers = useMemo(quayTowerBoxes, []);
  const plantList = useMemo(plants, []);
  const cars = useMemo(parked, []);
  const peopleRef = useRef(useMemo(() => placePeople('tower-quay', quayPeople()), []));
  /* Without a player, the camera is who the tiers are measured from. */
  const lens = useRef({ x: viewer.x, z: viewer.z });
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  const minuteRef = useRef(minuteOfDay);
  const seconds = useRef(0);
  useFrame(({ camera }, delta) => {
    lens.current.x = camera.position.x;
    lens.current.z = camera.position.z;
    if (frozen) return;
    seconds.current += delta;
    minuteRef.current = minuteOfDay + seconds.current / 60;
  });
  const here = viewerRef ?? lens;
  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} fogNear={Q.fog.near} fogFar={Q.fog.far} reach={90} />
      <QuayGround night={night} minuteRef={minuteRef} shadows={shadows} />
      <KitRoads
        network={TOWER_QUAY_ROADS}
        doors={doors}
        night={night}
        seconds={() => seconds.current}
      />
      <KitStreet
        kit={KIT}
        plots={plan.plots}
        signs={plan.signs}
        night={night}
        viewerRef={here}
        shadows={shadows}
      />
      <CityTowers boxes={towers} night={night} shadows={false} hour={hours} />
      <Planting plants={plantList} wind={0.3} />
      <QuayCars cars={cars} night={night > 0.5} />
      <Crowd
        peopleRef={peopleRef}
        capacity={peopleRef.current.length}
        viewerRef={here}
        rolesRef={rolesRef}
      />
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

const A = Q.arrival;

export const towerQuay: DistrictModule = {
  id: 'quay',
  title: 'Tower Quay',
  bestMinute: 16 * 60 + 20,
  raccoon: { x: A.x, y: 0.14, z: A.z, facing: -Math.PI / 2 },
  shots: {
    /* Eye level on the south pavement, looking west down Quay Street at the towers. */
    street: { eye: [A.x + 7, 1.5, A.z - 0.6], at: [-60, 16, 14], fov: 62 },
    /* Meridian Square, the clock and the kiosk. */
    square: { eye: [-58, 1.5, 0], at: [-86, 4.6, -16], fov: 58 },
    /* The quay walk, the warehouses on the left, the river and the far bank. */
    quay: { eye: [34, 1.5, -44], at: [-40, 5, -52], fov: 62 },
    above: { eye: [70, 95, 150], at: [-10, 0, -10], fov: 48 },
  },
  Scene: QuayScene,
};
