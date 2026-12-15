/**
 * The ploughed snow banked against the kerbs (`kerbSnow.ts`), drawn: one
 * instanced mesh of soft squashed lumps that overlap into a ridge. Laid on
 * the streets the films walk (`FRONTAGE_AREAS`), where the camera is, and
 * only while there is winter.
 */

import { useEffect, useMemo } from 'react';
import {
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { FRONTAGE_AREAS, KERB_SNOW } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { kerbSnowLumps } from './kerbSnow.ts';

/** How far past a film area the ridges carry on, metres, so a shot's edge is not a cliff. */
const MARGIN = 24;

function inFilmStreets(x: number, z: number): boolean {
  return FRONTAGE_AREAS.some(
    (a) =>
      x >= a.minX - MARGIN && x <= a.maxX + MARGIN && z >= a.minZ - MARGIN && z <= a.maxZ + MARGIN,
  );
}

export function KerbSnow({ layout }: { readonly layout: DistrictLayout }): React.JSX.Element {
  const mesh = useMemo(() => {
    const roads = layoutRoads(districtRoadNetwork(layout));
    const lumps = kerbSnowLumps(roads, inFilmStreets);
    const geometry = new IcosahedronGeometry(0.5, 1);
    /* Flat-bottomed: the lower half is pressed into the road. */
    geometry.translate(0, 0.18, 0);
    const material = new MeshStandardMaterial({ color: KERB_SNOW.colour, roughness: 0.82 });
    const made = new InstancedMesh(geometry, material, Math.max(1, lumps.length));
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const p = new Vector3();
    const s = new Vector3();
    lumps.forEach((lump, i) => {
      q.setFromAxisAngle(up, lump.yaw);
      p.set(lump.x, 0, lump.z);
      s.set(lump.width, lump.height * 1.6, lump.length);
      made.setMatrixAt(i, m.compose(p, q, s));
    });
    made.count = lumps.length;
    made.instanceMatrix.needsUpdate = true;
    made.computeBoundingSphere();
    made.receiveShadow = true;
    return made;
  }, [layout]);
  useEffect(
    () => () => {
      mesh.geometry.dispose();
      (mesh.material).dispose();
      mesh.dispose();
    },
    [mesh],
  );
  return <primitive object={mesh} />;
}
