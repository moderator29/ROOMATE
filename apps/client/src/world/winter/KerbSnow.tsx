/**
 * The ploughed snow banked against the kerbs (`kerbSnow.ts`), drawn: one
 * instanced mesh of soft squashed lumps that overlap into a ridge. Laid on
 * the streets the films walk (`FRONTAGE_AREAS`), where the camera is, and
 * only while there is winter.
 */

import { useEffect, useMemo } from 'react';
import { Color, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from 'three';
import { FRONTAGE_AREAS, KERB_SNOW } from '@roomate/content';
import type { DistrictLayout } from '@roomate/world';
import { districtRoadNetwork } from '../road/districtNetwork.ts';
import { layoutRoads } from '../road/layout.ts';
import { kerbSnowLumps } from './kerbSnow.ts';
import { snowLumpGeometry } from './snowLump.ts';

/** How far past a film area the ridges carry on, metres, so a shot's edge is not a cliff. */
const MARGIN = 24;

function inFilmStreets(x: number, z: number): boolean {
  return FRONTAGE_AREAS.some(
    (a) =>
      x >= a.minX - MARGIN && x <= a.maxX + MARGIN && z >= a.minZ - MARGIN && z <= a.maxZ + MARGIN,
  );
}

export function KerbSnow({ layout }: { readonly layout: DistrictLayout }): React.JSX.Element {
  const meshes = useMemo(() => {
    const roads = layoutRoads(districtRoadNetwork(layout));
    const lumps = kerbSnowLumps(roads, inFilmStreets);
    const material = new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.88,
      emissive: new Color(KERB_SNOW.glow),
    });
    /* Already snow: the lying-snow cover would whiten its dirty foot. */
    material.userData.roomateSnow = true;
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const p = new Vector3();
    const s = new Vector3();
    return Array.from({ length: KERB_SNOW.shapes }, (_, shape) => {
      const mine = lumps.filter((lump) => lump.shape === shape);
      const made = new InstancedMesh(
        snowLumpGeometry(shape * 13),
        material,
        Math.max(1, mine.length),
      );
      mine.forEach((lump, i) => {
        q.setFromAxisAngle(up, lump.yaw);
        p.set(lump.x, 0, lump.z);
        s.set(lump.width, lump.height * 2, lump.length);
        made.setMatrixAt(i, m.compose(p, q, s));
      });
      made.count = mine.length;
      made.instanceMatrix.needsUpdate = true;
      made.computeBoundingSphere();
      made.receiveShadow = true;
      made.castShadow = true;
      return made;
    });
  }, [layout]);
  useEffect(
    () => () => {
      const [first] = meshes;
      first?.material.dispose();
      for (const mesh of meshes) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
    },
    [meshes],
  );
  return (
    <>
      {meshes.map((mesh) => (
        <primitive key={mesh.id} object={mesh} />
      ))}
    </>
  );
}
