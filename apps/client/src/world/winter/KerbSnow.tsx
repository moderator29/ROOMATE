/**
 * The ploughed snow banked against the kerbs and the slush in front of it
 * (`kerbSnow.ts`), drawn: the bank's skin in tiles, so what is behind the
 * camera costs nothing, and one mesh for the wet strip on the road. Laid on the streets the films walk
 * (`FRONTAGE_AREAS`), where the camera is, and only while there is winter.
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, MeshStandardMaterial } from 'three';
import { FRONTAGE_AREAS, KERB_SNOW } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { districtRoads } from '../road/districtRoads.ts';
import { kerbGaps } from './kerbGaps.ts';
import { bankStretches, kerbBankGeometry } from './kerbSnow.ts';
import { snowReliefGeometry } from './snowRelief.ts';
import { addSnowGrain } from './snowGrain.ts';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { TileBatch } from '../../render/TileBatch.tsx';
import { LevelTileBatch } from '../../render/LevelTileBatch.tsx';
import { pairTiles } from '../../render/levelTiles.ts';

/** How far past a film area the banks carry on, metres, so a shot's edge is not a cliff. */
const MARGIN = 24;

/** The banks run the length of the district and a phone sees one street of it. */
const BANK_TILE_M = 12;

function inFilmStreets(x: number, z: number): boolean {
  return FRONTAGE_AREAS.some(
    (a) =>
      x >= a.minX - MARGIN && x <= a.maxX + MARGIN && z >= a.minZ - MARGIN && z <= a.maxZ + MARGIN,
  );
}

export function KerbSnow({ layout }: { readonly layout: DistrictLayout }): React.JSX.Element {
  const { banks, snow, slush, wet, relief } = useMemo(() => {
    const roads = districtRoads(layout);
    const stretches = bankStretches(roads, inFilmStreets, kerbGaps(layout));
    const shapes = kerbBankGeometry(roads, stretches);
    const plain = kerbBankGeometry(roads, stretches, true);
    plain.slush.dispose();
    const snow = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      side: DoubleSide,
      emissive: new Color(KERB_SNOW.glow),
    });
    /* Already snow: the lying-snow cover would whiten its dirty foot. */
    snow.userData.roomateSnow = true;
    snow.onBeforeCompile = addSnowGrain;
    snow.customProgramCacheKey = () => 'roomate-snow-grain';
    const wet = new MeshStandardMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      roughness: KERB_SNOW.slush.roughness,
      metalness: 0,
      side: DoubleSide,
      /* Flat on the ground: its far side is never in front of its near one, so once is enough. */
      forceSinglePass: true,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    wet.userData.roomateSnow = true;
    const banks = pairTiles(
      tileGeometry(shapes.bank, BANK_TILE_M),
      tileGeometry(plain.bank, BANK_TILE_M),
    );
    return {
      banks,
      snow,
      slush: tileGeometry(shapes.slush, BANK_TILE_M),
      wet,
      relief: snowReliefGeometry(),
    };
  }, [layout]);
  useEffect(
    () => () => {
      for (const tile of [...banks.flatMap(({ near, far }) => [near, far]), ...slush])
        tile.dispose();
      relief.dispose();
      snow.dispose();
      wet.dispose();
    },
    [banks, snow, slush, wet, relief],
  );
  return (
    <>
      <LevelTileBatch tiles={banks} material={snow} castShadow receiveShadow />
      {/* No shadow of its own: nothing in it stands higher than a paw. */}
      <mesh geometry={relief} material={snow} receiveShadow />
      <TileBatch tiles={slush} material={wet} castShadow={false} receiveShadow renderOrder={1} />
    </>
  );
}
