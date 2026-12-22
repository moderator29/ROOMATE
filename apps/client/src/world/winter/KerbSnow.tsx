/**
 * The ploughed snow banked against the kerbs and the slush in front of it
 * (`kerbSnow.ts`), drawn: the bank's skin in tiles, so what is behind the
 * camera costs nothing, and one mesh for the wet strip on the road. Laid on the streets the films walk
 * (`FRONTAGE_AREAS`), where the camera is, and only while there is winter.
 */

import { useEffect, useMemo } from 'react';
import { Color, DoubleSide, Mesh, MeshStandardMaterial } from 'three';
import { FRONTAGE_AREAS, KERB_SNOW } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { bankStretches, kerbBankGeometry } from './kerbSnow.ts';
import { addSnowGrain } from './snowGrain.ts';
import { tileGeometry } from '../../perf/tileGeometry.ts';
import { stillCaster } from '../../render/stillCasters.ts';

/** How far past a film area the banks carry on, metres, so a shot's edge is not a cliff. */
const MARGIN = 24;

/** The banks run the length of the district and a phone sees one street of it. */
const BANK_TILE_M = 32;

function inFilmStreets(x: number, z: number): boolean {
  return FRONTAGE_AREAS.some(
    (a) =>
      x >= a.minX - MARGIN && x <= a.maxX + MARGIN && z >= a.minZ - MARGIN && z <= a.maxZ + MARGIN,
  );
}

export function KerbSnow({ layout }: { readonly layout: DistrictLayout }): React.JSX.Element {
  const meshes = useMemo(() => {
    const roads = layoutRoads(districtRoadNetwork(layout));
    const shapes = kerbBankGeometry(roads, bankStretches(roads, inFilmStreets));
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
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    wet.userData.roomateSnow = true;
    const banks = tileGeometry(shapes.bank, BANK_TILE_M).map((tile) => {
      const bank = new Mesh(tile, snow);
      bank.castShadow = true;
      bank.receiveShadow = true;
      return bank;
    });
    const slush = new Mesh(shapes.slush, wet);
    slush.receiveShadow = true;
    slush.renderOrder = 1;
    return [...banks, slush];
  }, [layout]);
  useEffect(
    () => () => {
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
    [meshes],
  );
  return (
    <>
      {meshes.map((mesh) => (
        <primitive key={mesh.id} object={mesh} ref={stillCaster} />
      ))}
    </>
  );
}
