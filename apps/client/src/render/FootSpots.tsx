/**
 * The soft dark spot under everybody who stands or walks here, wherever he
 * goes: one part for halls, streets and homes, one draw for all of them.
 *
 * A scene has one set of them. Were two asked for, under a hall's sun and
 * under a home's lamps, every foot would be twice as dark: the first to draw
 * is the only one that does, until it is gone.
 */

import { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  type Object3D,
} from 'three';
import { FOOT_SPOTS, type FootSpotLook } from '@roomate/content';
import { bodiesHere } from '../scene/bodiesHere.ts';
import { spot } from '../scene/home/featherMap.ts';
import { drawFront } from './sendUsed.ts';

/** Whose spots each scene draws. */
const owner = new WeakMap<Object3D, InstancedMesh>();

export function FootSpots({
  look = FOOT_SPOTS.hall,
  dark = look.dark,
}: {
  readonly look?: FootSpotLook;
  /** Darker than the look has it, on pale boards. */
  readonly dark?: number;
}): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  const spots = useMemo(() => {
    const geometry = new PlaneGeometry(look.acrossM, look.acrossM);
    geometry.rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      color: look.colour,
      alphaMap: spot(look.fades),
      transparent: true,
      opacity: dark,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new InstancedMesh(geometry, material, look.most);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    /* Over the shade of what stands in the room. */
    mesh.renderOrder = 2;
    mesh.name = 'foot-spots';
    mesh.count = 0;
    return { mesh, geometry, material };
  }, [look, dark]);
  useEffect(
    () => () => {
      if (owner.get(scene) === spots.mesh) owner.delete(scene);
      spots.geometry.dispose();
      spots.material.alphaMap?.dispose();
      spots.material.dispose();
      spots.mesh.dispose();
    },
    [scene, spots],
  );
  const at = useMemo(() => new Matrix4(), []);
  useFrame(() => {
    if (!owner.has(scene)) owner.set(scene, spots.mesh);
    if (owner.get(scene) !== spots.mesh) {
      spots.mesh.count = 0;
      return;
    }
    let n = 0;
    for (const { x, y, z, resting } of bodiesHere()) {
      /* On a seat his feet hang: the seat has its own shade. */
      if (resting || n >= look.most) continue;
      /* Where he is drawn, on the floor he is on: his step aside is in it already. */
      at.makeTranslation(x, y + look.liftM, z);
      spots.mesh.setMatrixAt(n, at);
      n += 1;
    }
    drawFront(spots.mesh, n);
  });
  return <primitive object={spots.mesh} />;
}
