/**
 * The Green, drawn: the sky and the light, the land and its paths, the lake
 * and everything the lake shows upside down, the boathouse, the islet, the
 * trees, the towers of the city past them, and the life. One scene for the
 * game and for the district harness, so what is reviewed is what is played.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { GREEN_PLAN, type WeatherId } from '@roomate/content';
import { CityTowers } from '../city/CityTowers.tsx';
import { Sharpen } from '../../render/openingPicture.ts';
import { DistrictLight } from '../districts/DistrictLight.tsx';
import type { DistrictModule, DistrictSceneProps } from '../districts/types.ts';
import { Planting } from '../landscape/Planting.tsx';
import { StageRaccoon } from '../recs/StageRaccoon.tsx';
import { SeaEnvironment } from '../sea/SeaEnvironment.tsx';
import { SkyDome } from '../sea/SkyDome.tsx';
import { BankTrees } from './BankTrees.tsx';
import { winterSky } from '../winter/light.ts';
import { winterAsked } from '../winter/season.ts';
import { Winter } from '../winter/Winter.tsx';
import { addBoathouse } from './boathouse.ts';
import { emptyKit, stand } from './build.ts';
import { CafeLight } from './CafeLight.tsx';
import { GrassNear } from './GrassNear.tsx';
import { CASTS, GREEN_KEYS, greenMaterials, lightMaterials, mirrors } from './greenMaterials.ts';
import { GreenLife } from './GreenLife.tsx';
import {
  ahead,
  greenBeds,
  greenPlumes,
  greenTowers,
  greenTrees,
  groundAt,
  house,
} from './greenPlan.ts';
import { GreenWater, MIRRORED } from './GreenWater.tsx';
import { addPaths, lawnGeometry } from './landGeometry.ts';
import { addPark } from './parkPieces.ts';
import { Smoke } from './Smoke.tsx';
import { Thrift } from './Thrift.tsx';
import { addRoofSnow, addWinterPark } from './winterPark.ts';

const G = GREEN_PLAN;

function useLand(night: number, winter: boolean): React.JSX.Element {
  const meshes = useMemo(() => {
    const kit = emptyKit();
    addPaths(kit.gravel, kit.plain, winter);
    const h = house();
    stand(kit, h.at.x, 0, h.at.z, h.turn, (own) => {
      addBoathouse(own, winter);
      if (winter) addRoofSnow(own);
    });
    addPark(kit, winter);
    if (winter) addWinterPark(kit);
    const built = GREEN_KEYS.map((key) => [key, kit[key].build()] as const);
    const lawn = lawnGeometry(winter);
    return [['lawn', lawn] as const, ...built.filter(([key]) => key !== 'lawn')];
  }, [winter]);
  const materials = useMemo(() => greenMaterials(winter), [winter]);
  const mirrored = useMemo(() => mirrors(winter), [winter]);
  useEffect(() => {
    lightMaterials(materials, night);
  }, [materials, night]);
  useEffect(
    () => () => {
      for (const [, geometry] of meshes) geometry?.dispose();
    },
    [meshes],
  );
  useEffect(
    () => () => {
      for (const key of GREEN_KEYS) materials[key].dispose();
    },
    [materials],
  );
  return (
    <>
      {meshes.map(([key, geometry]) =>
        geometry === null ? null : (
          <mesh
            key={key}
            name={mirrored.has(key) ? MIRRORED : `green-${key}`}
            geometry={geometry}
            material={materials[key]}
            castShadow={CASTS.has(key)}
            receiveShadow={key !== 'glow' && key !== 'shade' && key !== 'glass' && key !== 'ice'}
          />
        ),
      )}
    </>
  );
}

function Land({
  night,
  winter,
}: {
  readonly night: number;
  readonly winter: boolean;
}): React.JSX.Element {
  return useLand(night, winter);
}

export interface GreenSceneProps extends DistrictSceneProps {
  /** Where the player is, kept up to date, for the grass at his feet and the crowd. */
  readonly viewerRef?: { readonly current: { readonly x: number; readonly z: number } };
  readonly shadows?: boolean;
  /** The city's weather today, for what falls. */
  readonly weather?: WeatherId;
}

export function GreenScene({
  minuteOfDay,
  viewer,
  raccoon,
  frozen,
  viewerRef,
  shadows = true,
  weather = 'bright',
}: GreenSceneProps): React.JSX.Element {
  const winter = useMemo(() => winterAsked(), []);
  const clock = minuteOfDay / 60;
  /* A winter afternoon is short here exactly as it is on the Row (`winter/light.ts`). */
  const hours = winter ? winterSky({ hour: clock, night: 0 }).hour : clock;
  const night = hours < 6.2 || hours > 19 ? 1 : hours > 17.8 ? (hours - 17.8) / 1.2 : 0;
  /*
   * Trees across the water are in the mirror; the few round the walk are not,
   * or their undersides would fill it with leaves.
   */
  const trees = useMemo(() => {
    const all = greenTrees();
    const close = (p: { readonly x: number; readonly z: number }): boolean =>
      ahead(p.x, p.z).ahead < 36;
    return {
      near: all.filter(close),
      over: all.filter((p) => !close(p)),
    };
  }, [winter]);
  const beds = useMemo(() => greenBeds(winter), [winter]);
  const towers = useMemo(greenTowers, []);
  const plumes = useMemo(() => greenPlumes(winter), [winter]);
  /* Without a player, the camera is who things are measured from. */
  const lens = useRef({ x: viewer.x, z: viewer.z });
  const seconds = useRef(20);
  useFrame(({ camera }, delta) => {
    lens.current.x = camera.position.x;
    lens.current.z = camera.position.z;
    if (!frozen) seconds.current += Math.min(delta, 0.1);
  });
  const here = viewerRef ?? lens;
  return (
    <>
      <SeaEnvironment hours={hours} />
      {/* The districts' shared sun and air, untouched: a new one arrives here by merging. */}
      <DistrictLight hours={hours} fogNear={G.fog.near} fogFar={G.fog.far} reach={62} />
      <group name={MIRRORED}>
        <SkyDome hours={hours} tier="mid" />
        <CityTowers boxes={towers} night={night} shadows={false} hour={hours} />
        <BankTrees trees={trees.over} shadows={shadows} winter={winter} />
      </group>
      <Land night={night} winter={winter} />
      <Sharpen />
      <BankTrees trees={trees.near} shadows={shadows} winter={winter} />
      <Planting plants={beds} wind={0.3} />
      <GreenWater hours={hours} secondsRef={seconds} winter={winter} />
      {winter ? (
        <Winter sleet={weather === 'sleet'} clear={weather === 'bright'} />
      ) : (
        <GrassNear viewerRef={here} />
      )}
      <CafeLight night={night} />
      <Thrift viewerRef={here} />
      <Smoke plumes={plumes} night={night} />
      <GreenLife secondsRef={seconds} viewerRef={here} shadows={shadows} winter={winter} />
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

const A = G.arrival;
const up = groundAt(A.x, A.z) + 0.05;
const back = { x: A.x - Math.sin(A.facing) * 4.48, z: A.z - Math.cos(A.facing) * 4.48 };

export const theGreen: DistrictModule = {
  id: 'green',
  title: 'The Green',
  bestMinute: 15 * 60 + 20,
  raccoon: { x: A.x, y: up, z: A.z, facing: A.facing },
  shots: {
    /* From the rise where a raccoon arrives, over the lake. */
    street: {
      eye: [back.x, up + 2.08, back.z],
      at: [A.x, up + 1.05, A.z],
      fov: 55,
    },
    above: { eye: [A.x - 30, 70, A.z - 40], at: [-6, 0, 0], fov: 48 },
  },
  Scene: GreenScene,
};
