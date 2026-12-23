/**
 * Stillwater Lodge, the lakeside resort, as a district module (ref 06): a
 * clear summer afternoon, the pool deck busy, the lake a mirror under the
 * conifer ridges. Loaded only when the district is visited.
 */

import { useMemo, useRef } from 'react';
import { LAKE_RESORT, LAKE_RESORT_LAND, type SpeciesId } from '@roomate/content';
import type { PlantRecord } from '@roomate/world';
import { Crowd } from '../life/Crowd.tsx';
import { Planting } from '../landscape/Planting.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import { DistrictSea } from '../districts/DistrictSea.tsx';
import { Landforms, type CrownDraw } from '../districts/Landforms.tsx';
import { hash2 } from '../districts/noise.ts';
import { placePeople, type PersonSpot } from '../districts/people.ts';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { Resort, TERRACE_TOP } from './Resort.tsx';
import { lightHour } from '../winter/light.ts';

const R = LAKE_RESORT;
const D = R.deck;
const LO = R.lodge;

/**
 * The woods on the ridges round the lake: every tree that shows from the
 * grounds or the lodge's terrace, and none behind a crest. The nearest are
 * under a hundred metres off, so each tree stays a tree.
 */
export const WOODS: CrownDraw = {
  share: 1,
  detail: 1,
  groundStep: 9,
  eyes: [-150, 0, LO.x1].flatMap((x) => [R.lake.shoreZ, 60].map((z) => [x, 12, z] as const)),
};

function clearOfBuilt(x: number, z: number, margin: number): boolean {
  const onDeck = x > D.x0 - margin && x < D.x1 + margin && z > D.z0 - margin && z < D.z1 + margin;
  const onLodge =
    x > LO.x0 - margin &&
    x < LO.x1 + margin &&
    z > LO.back - margin &&
    z < LO.front + LO.wing + margin;
  const onShore = z < R.lake.shoreZ + 5;
  /* The paths' corridors, roughly. */
  const onPath =
    Math.abs(z - (R.lake.shoreZ + 3)) < 3 ||
    (x < D.x0 && x > -150 && Math.abs(z - (D.z1 + (x - D.x0) * -0.6)) < 4);
  return !onDeck && !onLodge && !onShore && !onPath;
}

function plants(): PlantRecord[] {
  const out: PlantRecord[] = [];
  const add = (species: SpeciesId, x: number, z: number, height: number, spread: number): void => {
    const i = out.length;
    out.push({
      id: `stillwater-${species}-${i}`,
      species,
      x,
      z,
      y: 0,
      rotationY: hash2(i, 0.4) * Math.PI * 2,
      height,
      spread,
      lean: hash2(i, 0.8) * 0.03,
      leanToward: hash2(i, 1.6) * Math.PI * 2,
      tint: hash2(i, 2.4) * 2 - 1,
    });
  };
  /* Conifers scattered over the lawn round the deck and lodge, thickening outward. */
  for (let i = 0; i < 420 && out.length < 150; i++) {
    const a = hash2(i, 3.1) * Math.PI * 2;
    const r = 26 + hash2(i, 4.2) ** 0.7 * 150;
    const x = -5 + Math.cos(a) * r * 1.3;
    const z = 10 + Math.sin(a) * r;
    if (!clearOfBuilt(x, z, 4)) continue;
    const pine = hash2(i, 5.3) > 0.35;
    const h = 9 + hash2(i, 6.4) * 11;
    add(pine ? 'snow-spruce' : 'scots-pine', x, z, h, h * 0.45);
  }
  /* Beds of hydrangea and lavender in the deck's planters, low box on the lawn edge. */
  for (let x = D.x0 + 3; x < D.x1 - 2; x += 5.5) {
    add(hash2(x, 1) > 0.5 ? 'hydrangea' : 'lavender', x - 1, D.z1 - 1.1, 0.9, 1.4);
    add('round-box', x + 1.2, D.z1 - 1.1, 0.8, 1.1);
  }
  for (let z = D.z0 + 2; z < D.z1 - 2; z += 3.4) {
    add(hash2(z, 2) > 0.4 ? 'lavender' : 'round-box', D.x0 - 1.4, z, 0.7, 1.2);
  }
  /* Planting on the lodge terrace. */
  for (let x = LO.x0 + 5; x < LO.x1 - 5; x += 6) {
    for (const dx of [-1.4, 0, 1.4]) {
      add(
        hash2(x + dx, 3) > 0.5 ? 'round-box' : 'feather-grass',
        x + dx,
        LO.front + LO.wing - 0.7,
        0.8,
        0.9,
      );
    }
  }
  return out;
}

/** Terrace plants stand on the wing's roof: lift those records. */
function lifted(all: readonly PlantRecord[]): PlantRecord[] {
  return all.map((p) =>
    p.x > LO.x0 && p.x < LO.x1 && Math.abs(p.z - (LO.front + LO.wing - 0.7)) < 0.1
      ? { ...p, y: TERRACE_TOP + 0.5 }
      : p,
  );
}

function deckSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  R.loungerRows.forEach((row, r) => {
    for (let x = row.from; x <= row.to; x += row.every) {
      if (hash2(x, r + 1) > 0.55) {
        out.push({
          x,
          z: row.z,
          /* Away from the raised end, which is the pool's side (`lounger` in `Resort.tsx`). */
          facing: row.z < R.pool.z ? Math.PI : 0,
          activity: 'sitting',
          seatY: 0.3,
          legsAlong: true,
        });
      }
    }
  });
  for (const [x, z, f] of [
    [-24, -7.6, 0.3],
    [6, 7.5, Math.PI],
    [-12, 7.6, 2.8],
    [12, -8, 0],
    [20, 14, -1.2],
  ] as const) {
    out.push({ x, z, facing: f, activity: 'standing' });
  }
  return out;
}

function lawnSpots(): PersonSpot[] {
  return [
    { x: -60, z: R.lake.shoreZ + 3.2, facing: Math.PI, activity: 'standing' },
    { x: -58.8, z: R.lake.shoreZ + 3.4, facing: Math.PI, activity: 'standing' },
    { x: -70, z: R.lake.shoreZ - 26, facing: Math.PI, activity: 'standing' },
    { x: -100, z: 52, facing: 1.0, activity: 'standing' },
    { x: 40, z: 22, facing: 2.2, activity: 'standing' },
    { x: 41, z: 21, facing: -0.9, activity: 'standing' },
  ];
}

function terraceSpots(): PersonSpot[] {
  const out: PersonSpot[] = [];
  for (let x = LO.x0 + 9; x < LO.x1 - 8; x += 8) {
    if (hash2(x, 9) > 0.4) {
      out.push({
        x: x - 1.6,
        z: LO.front + LO.wing / 2 + 0.3,
        facing: Math.PI,
        activity: 'sitting',
        seatY: 0.3,
        legsAlong: true,
      });
    }
    if (hash2(x, 11) > 0.6) {
      out.push({ x: x + 0.4, z: LO.front + LO.wing - 1.6, facing: 0, activity: 'standing' });
    }
  }
  return out;
}

function Scene({ minuteOfDay, viewer, raccoon }: DistrictSceneProps): React.JSX.Element {
  const hours = lightHour(minuteOfDay / 60);
  const night = hours < 5.5 || hours > 20;
  const plantList = useMemo(() => lifted(plants()), []);
  const deckRef = useRef(useMemo(() => placePeople('stillwater-deck', deckSpots()), []));
  const lawnRef = useRef(useMemo(() => placePeople('stillwater-lawn', lawnSpots()), []));
  const terraceRef = useRef(useMemo(() => placePeople('stillwater-terrace', terraceSpots()), []));
  const viewerRef = useRef(viewer);
  const rolesRef = useRef<ReadonlyMap<string, string>>(new Map());
  return (
    <>
      <SkyDome hours={hours} tier="mid" />
      <SeaEnvironment hours={hours} />
      <DistrictLight hours={hours} fogNear={R.fog.near} fogFar={R.fog.far} />
      <DistrictSea
        shoreZ={R.lake.shoreZ}
        seaward={-1}
        level={R.lake.level}
        shallow={R.lake.shallow}
        deep={R.lake.deep}
        calm={1}
      />
      <Landforms specs={LAKE_RESORT_LAND} crowns={WOODS} />
      <Resort night={night} />
      <Planting plants={plantList} wind={0.15} />
      <group position-y={D.height}>
        <Crowd peopleRef={deckRef} capacity={48} viewerRef={viewerRef} rolesRef={rolesRef} />
      </group>
      <group position-y={TERRACE_TOP}>
        <Crowd peopleRef={terraceRef} capacity={20} viewerRef={viewerRef} rolesRef={rolesRef} />
      </group>
      <Crowd peopleRef={lawnRef} capacity={8} viewerRef={viewerRef} rolesRef={rolesRef} />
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

export const lakeResort: DistrictModule = {
  id: 'lake',
  title: 'Stillwater Lodge',
  /* A clear afternoon, the sun high enough to light the water's colour (ref 06). */
  bestMinute: 15 * 60 + 30,
  raccoon: { x: -20, y: D.height, z: 13.2, facing: Math.PI },
  shots: {
    street: { eye: [-34, D.height + 1.75, 19], at: [24, 2.5, -36], fov: 58 },
    lake: { eye: [-80, 1.8, R.lake.shoreZ + 4], at: [-10, 10, -400], fov: 55 },
    above: { eye: [-46, 40, 74], at: [10, 0, -30], fov: 50 },
  },
  Scene,
};
