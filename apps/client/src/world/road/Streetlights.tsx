/**
 * Streetlights: tapered steel columns, a slim arm, a flat LED lantern.
 *
 * Instanced, four draw calls for every lamp on the street (column, arm,
 * lantern, lens) and one more for the glow round each lens after dark,
 * which is a point sprite so it always faces the camera. The light they
 * throw is not a scene light: `roadLightsOf` turns each lantern into a
 * `RoadLight`, which the road's materials light themselves with.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import {
  AdditiveBlending,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  type InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  MeshStandardMaterial,
  PointsMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { STREETLIGHT } from '@roomate/content';
import type { RoadLight } from './RoadKit.tsx';
import type { StreetlightSpot } from './streetlights.ts';
import { libraryParameters } from '../../scene/materials/sharedMaterial.ts';

/** The lamps as lights on the road. */
export function roadLightsOf(spots: readonly StreetlightSpot[]): readonly RoadLight[] {
  return spots.map((spot) => {
    const spec = STREETLIGHT[spot.classId];
    return {
      x: spot.lamp.x,
      y: spot.lamp.y - 0.1,
      z: spot.lamp.z,
      colour: spec.colour,
      intensity: spec.intensity,
      range: spec.range,
      coneCos: STREETLIGHT.coneCos,
    };
  });
}

const COLUMN = new CylinderGeometry(0.055, 0.09, 1, 10, 1);
COLUMN.translate(0, 0.5, 0);
const ARM = new BoxGeometry(1, 0.06, 0.06);
ARM.translate(0.5, 0, 0);
const LANTERN = new BoxGeometry(0.62, 0.09, 0.26);
const LENS = new BoxGeometry(0.5, 0.01, 0.18);
const STEEL = new MeshStandardMaterial(libraryParameters('black-steel'));

function glowTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const g = canvas.getContext('2d');
  if (g) {
    const grad = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    grad.addColorStop(0, 'rgba(255,255,255,1)');
    grad.addColorStop(0.18, 'rgba(255,255,255,0.55)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.12)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

export function Streetlights({
  spots,
  on,
}: {
  readonly spots: readonly StreetlightSpot[];
  /** 0 by day, 1 when the lamps are fully lit. */
  readonly on: number;
}): React.JSX.Element {
  const column = useRef<InstancedMesh>(null);
  const arm = useRef<InstancedMesh>(null);
  const lantern = useRef<InstancedMesh>(null);
  const lens = useRef<InstancedMesh>(null);
  const lensMaterial = useMemo(
    () => new MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
    [],
  );
  const glow = useMemo(() => {
    const geometry = new BufferGeometry();
    const pos = new Float32Array(spots.length * 3);
    const col = new Float32Array(spots.length * 3);
    spots.forEach((spot, i) => {
      pos.set([spot.lamp.x, spot.lamp.y - 0.12, spot.lamp.z], i * 3);
      const c = new Color(STREETLIGHT[spot.classId].colour);
      col.set([c.r, c.g, c.b], i * 3);
    });
    geometry.setAttribute('position', new BufferAttribute(pos, 3));
    geometry.setAttribute('color', new BufferAttribute(col, 3));
    const material = new PointsMaterial({
      size: 2.6,
      map: glowTexture(),
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      sizeAttenuation: true,
    });
    return { geometry, material };
  }, [spots]);

  lensMaterial.color.set('#fff6e8').multiplyScalar(0.35 + on * 3.2);
  glow.material.opacity = on * 0.85;

  useLayoutEffect(() => {
    const m = new Matrix4();
    const q = new Quaternion();
    const up = new Vector3(0, 1, 0);
    const p = new Vector3();
    const sc = new Vector3();
    spots.forEach((spot, i) => {
      const yaw = Math.atan2(-spot.toRoad.z, spot.toRoad.x);
      q.setFromAxisAngle(up, yaw);
      p.set(spot.foot.x, 0.14, spot.foot.z);
      sc.set(1, spot.height - 0.14, 1);
      column.current?.setMatrixAt(i, m.compose(p, new Quaternion(), sc));
      p.set(spot.foot.x, spot.height - 0.08, spot.foot.z);
      sc.set(spot.reach + 0.25, 1, 1);
      arm.current?.setMatrixAt(i, m.compose(p, q, sc));
      p.set(spot.lamp.x, spot.lamp.y, spot.lamp.z);
      sc.set(1, 1, 1);
      lantern.current?.setMatrixAt(i, m.compose(p, q, sc));
      p.set(spot.lamp.x, spot.lamp.y - 0.05, spot.lamp.z);
      lens.current?.setMatrixAt(i, m.compose(p, q, sc));
    });
    for (const mesh of [column.current, arm.current, lantern.current, lens.current]) {
      if (!mesh) continue;
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }, [spots]);

  const n = spots.length;
  return (
    <group>
      <instancedMesh ref={column} args={[COLUMN, STEEL, n]} castShadow receiveShadow />
      <instancedMesh ref={arm} args={[ARM, STEEL, n]} castShadow />
      <instancedMesh ref={lantern} args={[LANTERN, STEEL, n]} castShadow />
      <instancedMesh ref={lens} args={[LENS, lensMaterial, n]} />
      {on > 0.01 ? <points geometry={glow.geometry} material={glow.material} /> : null}
    </group>
  );
}
