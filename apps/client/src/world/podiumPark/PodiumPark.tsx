/**
 * Terrace Gardens, the podium park, as a district module (ref 03): a warm
 * evening, the deck busy, people sitting all down the stair of seats and
 * round the fire pits, the planting so deep the ground hardly shows.
 * Loaded only when the district is visited.
 */

import { useMemo, useRef } from 'react';
import { PODIUM_PARK, REST, type SpeciesId } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { Crowd } from '../life/Crowd.tsx';
import { Planting } from '../landscape/Planting.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { hash2 } from '../districts/noise.ts';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { DECK_Y, Park } from './Park.tsx';
import { lightHour } from '../winter/light.ts';

const P = PODIUM_PARK;
const PD = P.podium;
const S = P.steps;
const STEPS_END = PD.z1 + S.count * S.tread;
/** How far back from the edge of a step his hips are: his knees bend over it. */
const KNEES_M = 0.14;

/** Keep planting off the paths, the circles, the podium, the stair and the towers. */
function open(x: number, z: number): boolean {
  if (x > PD.x0 - 1.5 && x < PD.x1 + 1.5 && z > PD.z0 - 1.5 && z < STEPS_END + 2) return false;
  for (const c of P.circles) if (Math.hypot(x - c.x, z - c.z) < c.r + 1) return false;
  for (const t of P.towers)
    if (x > t.x0 - 4 && x < t.x1 + 4 && z > t.z0 - 4 && z < t.z1 + 4) return false;
  return true;
}

function nearPath(x: number, z: number): boolean {
  /* The paths' centre lines, sampled coarsely (`Park.tsx` lays the same curves). */
  const lines: [number, number, number, number][] = [
    [-70, -40, -6, STEPS_END + 6],
    [-6, STEPS_END + 6, 60, 60],
    [28, -30, 34, 70],
    [-60, 70, -6, STEPS_END + 6],
  ];
  return lines.some(([ax, az, ex, ez]) => {
    const dx = ex - ax;
    const dz = ez - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(x - (ax + dx * t), z - (az + dz * t)) < 11;
  });
}

function plants(): PlantRecord[] {
  const out: PlantRecord[] = [];
  const add = (
    species: SpeciesId,
    x: number,
    z: number,
    y: number,
    height: number,
    spread: number,
  ): void => {
    const i = out.length;
    out.push({
      id: `terrace-${species}-${i}`,
      species,
      x,
      z,
      y,
      rotationY: hash2(i, 0.7) * Math.PI * 2,
      height,
      spread,
      lean: hash2(i, 1.1) * 0.03,
      leanToward: hash2(i, 1.9) * Math.PI * 2,
      tint: hash2(i, 2.7) * 2 - 1,
    });
  };
  /* Trees, then a deep layer of shrubs and grasses on a jittered grid. */
  for (let i = 0; i < 260 && out.length < 70; i++) {
    const x = (hash2(i, 3.3) * 2 - 1) * 75;
    const z = -40 + hash2(i, 4.4) * 120;
    if (!open(x, z) || nearPath(x, z)) continue;
    const r = hash2(i, 5.5);
    const species: SpeciesId =
      r < 0.4 ? 'street-plane' : r < 0.75 ? 'field-maple' : 'flowering-cherry';
    add(species, x, z, 0, 7 + r * 5, 5 + r * 3);
  }
  for (let gx = -76; gx < 76; gx += 3.0) {
    for (let gz = -44; gz < 84; gz += 3.0) {
      const x = gx + (hash2(gx, gz) - 0.5) * 2;
      const z = gz + (hash2(gz, gx) - 0.5) * 2;
      if (!open(x, z)) continue;
      const path = nearPath(x, z);
      if (path && hash2(x, z) > 0.18) continue;
      const r = hash2(x * 1.7, z * 0.3);
      const species: SpeciesId =
        r < 0.3
          ? 'round-box'
          : r < 0.5
            ? 'laurel-hedge'
            : r < 0.68
              ? 'hydrangea'
              : r < 0.85
                ? 'feather-grass'
                : 'fountain-grass';
      add(species, x, z, 0, 1.0 + r * 1.3, 2.4 + r * 1.2);
      if (out.length > 1400) return out;
    }
  }
  /* The podium's planters, spilling over the edge. */
  for (let x = PD.x0 + 1; x < PD.x1; x += 1.8)
    add(hash2(x, 1) > 0.5 ? 'round-box' : 'fountain-grass', x, PD.z0 + 0.9, DECK_Y + 0.6, 1.0, 1.6);
  for (let z = PD.z0 + 2; z < PD.z1; z += 1.8) {
    add(
      hash2(z, 2) > 0.5 ? 'laurel-hedge' : 'feather-grass',
      PD.x0 + 0.9,
      z,
      DECK_Y + 0.6,
      1.1,
      1.6,
    );
    add(hash2(z, 3) > 0.5 ? 'round-box' : 'hydrangea', PD.x1 - 0.9, z, DECK_Y + 0.6, 1.0, 1.6);
  }
  /* Ivy-dark hedges either side of the stair of seats. */
  for (let z = PD.z1 + 1; z < STEPS_END; z += 2) {
    add('laurel-hedge', S.x0 - 1.6, z, 0, 2.2 + (STEPS_END - z) * 0.2, 2);
  }
  return out;
}

function stepSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (let i = 0; i < S.count; i++) {
    const y = DECK_Y - (i + 1) * S.rise;
    /* Up at the edge of his own row, his feet towards the one below. */
    const below = Math.max(0, y - S.rise);
    const z = PD.z1 + (i + 1) * S.tread - KNEES_M;
    for (let x = S.x0 + 1; x < S.x1 - 0.5; x += 1.3) {
      if (hash2(x, i) > 0.42) continue;
      out.push({
        x,
        z,
        facing: 0,
        activity: 'sitting',
        seatY: y + 0.05 - below,
        floorY: below,
      });
    }
  }
  return out;
}

function groundSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (const c of P.circles) {
    for (let k = 0; k < 7; k++) {
      if (hash2(c.x, k) > 0.7) continue;
      const a = (k / 7) * Math.PI * 2 + hash2(c.x, k) * 0.3;
      out.push({
        /* A hand forward of the chair's middle, his knees at its front edge (`Park.tsx`). */
        x: c.x + Math.cos(a) * (c.r - 2.24),
        z: c.z + Math.sin(a) * (c.r - 2.24),
        facing: -a - Math.PI / 2,
        activity: 'sitting',
        seatY: REST.seat.cut.cushionM,
      });
    }
  }
  /* A crowd gathering at the foot of the stair and along the paths. */
  for (let k = 0; k < 26; k++) {
    const x = -10 + hash2(k, 1) * 22;
    const z = STEPS_END + 1 + hash2(k, 2) * 9;
    out.push({ x, z, facing: hash2(k, 3) * Math.PI * 2, activity: 'standing' });
  }
  return out;
}

function deckSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (const row of P.sunbeds) {
    if (!('x' in row) || row.turn < 0) continue;
    for (let z = row.zFrom; z <= row.zTo; z += row.every * 2) {
      if (hash2(z, 4) > 0.5)
        out.push({
          x: row.x,
          z,
          facing: Math.PI / 2,
          activity: 'sitting',
          seatY: 0.29,
          legsAlong: true,
        });
    }
  }
  for (const [x, z, f] of [
    [-6, 2, 0.4],
    [-4.8, 2.4, 3.6],
    [2, 3, 0],
    [6, -1, 2.2],
    [-12, -3, 1],
  ] as const) {
    out.push({ x, z, facing: f, activity: 'standing' });
  }
  return out;
}

/** Ground-cover beds: low leafy mounds wherever there is planting, so from above it reads as one mass. */
function bedCells(): readonly (readonly [number, number, number])[] {
  const out: [number, number, number][] = [];
  for (let x = -76; x < 76; x += 4) {
    for (let z = -44; z < 84; z += 4) {
      if (!open(x, z) || nearPath(x, z)) continue;
      out.push([x, z, 0.25 + hash2(x * 0.3, z * 0.7) * 0.6]);
    }
  }
  return out;
}

function Scene({ minuteOfDay, viewer, raccoon }: DistrictSceneProps): React.JSX.Element {
  const hours = lightHour(minuteOfDay / 60);
  const night = hours < 5.5 || hours > 19.8;
  const plantList = useMemo(plants, []);
  const beds = useMemo(bedCells, []);
  const stepsRef = useRef(useMemo(() => placePeople('terrace-steps', stepSpots()), []));
  const groundRef = useRef(useMemo(() => placePeople('terrace-ground', groundSpots()), []));
  const deckRef = useRef(useMemo(() => placePeople('terrace-deck', deckSpots()), []));
  const viewerRef = useRef(viewer);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} fogNear={P.fog.near} fogFar={P.fog.far} />
      <Park night={night} beds={beds} />
      <Planting plants={plantList} wind={0.2} />
      <Crowd peopleRef={stepsRef} capacity={80} viewerRef={viewerRef} rolesRef={rolesRef} />
      <Crowd peopleRef={groundRef} capacity={48} viewerRef={viewerRef} rolesRef={rolesRef} />
      <group position-y={DECK_Y}>
        <Crowd peopleRef={deckRef} capacity={20} viewerRef={viewerRef} rolesRef={rolesRef} />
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

export const podiumPark: DistrictModule = {
  id: 'park',
  title: 'Terrace Gardens',
  /* Mid-afternoon, the sun high enough to clear the towers (ref 03). */
  bestMinute: 15 * 60,
  raccoon: { x: 0, y: 0, z: STEPS_END + 12, facing: Math.PI },
  shots: {
    above: { eye: [6, 78, 62], at: [-2, 0, 4], fov: 50 },
    street: { eye: [-14, 1.7, STEPS_END + 18], at: [-2, 5, PD.z1 - 4], fov: 60 },
    deck: { eye: [-17, DECK_Y + 1.7, -24], at: [8, DECK_Y, 6], fov: 60 },
  },
  Scene,
};
