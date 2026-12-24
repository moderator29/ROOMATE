/**
 * How everybody in a busy place throws a shadow: one part, for every place.
 *
 * - The sun takes each shadow from the lightest copy of a body, a quarter of
 *   the triangles, on the same bones (`castLight` in `perf/characterLod.ts`).
 * - Only a shadow that could be seen is drawn (`shadowSeen`).
 * - Under every foot lies a soft dark spot, one draw for all of them, so that
 *   nobody floats where the sun's shade does not reach, or far off, or at night.
 *
 * To switch it on:
 * - a room or a hall: `crowded: true` in its `INTERIOR_SETTINGS`;
 * - a place that brings its own light: `<PeopleShadows light={sun} />` beside
 *   that light, whose shadow is the one people are to throw. One light a scene:
 *   a second one would not see the light bodies;
 * - a street with the foundation's sun (`SunShadow.tsx`) throws them already.
 *   There, `<FootSpots />` alone adds the spots.
 */

import { useEffect, useMemo, type RefObject } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import {
  CanvasTexture,
  DynamicDrawUsage,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  type DirectionalLight,
} from 'three';
import { PEOPLE_SHADOWS } from '@roomate/content';
import { bodiesHere } from '../scene/bodiesHere.ts';
import { drawFront } from './sendUsed.ts';
import { takeShadowOnly } from './shadowOnly.ts';

const SPOT = PEOPLE_SHADOWS.spot;

/** Dark in the middle, gone at the edge. */
function softRound(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const pen = canvas.getContext('2d');
  if (pen !== null) {
    const middle = size / 2;
    const fade = pen.createRadialGradient(middle, middle, 0, middle, middle, middle);
    fade.addColorStop(0, '#ffffff');
    fade.addColorStop(0.45, '#dadada');
    fade.addColorStop(0.75, '#666666');
    fade.addColorStop(1, '#000000');
    pen.fillStyle = fade;
    pen.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

/** The soft spot under everybody who stands or walks here, wherever he goes. */
export function FootSpots(): React.JSX.Element {
  const spots = useMemo(() => {
    const geometry = new PlaneGeometry(SPOT.acrossM, SPOT.acrossM);
    geometry.rotateX(-Math.PI / 2);
    const material = new MeshBasicMaterial({
      color: '#000000',
      alphaMap: softRound(),
      transparent: true,
      opacity: SPOT.dark,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    const mesh = new InstancedMesh(geometry, material, SPOT.most);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.renderOrder = 1;
    mesh.name = 'foot-spots';
    mesh.count = 0;
    return { mesh, geometry, material };
  }, []);
  useEffect(
    () => () => {
      spots.geometry.dispose();
      spots.material.alphaMap?.dispose();
      spots.material.dispose();
      spots.mesh.dispose();
    },
    [spots],
  );
  const at = useMemo(() => new Matrix4(), []);
  useFrame(() => {
    let n = 0;
    for (const { x, y, z, resting } of bodiesHere()) {
      /* On a seat his feet hang: the seat has its own shade. */
      if (resting || n >= SPOT.most) continue;
      /* Where he is drawn, on the floor he is on: his step aside is in it already. */
      at.makeTranslation(x, y + SPOT.liftM, z);
      spots.mesh.setMatrixAt(n, at);
      n += 1;
    }
    drawFront(spots.mesh, n);
  });
  return <primitive object={spots.mesh} />;
}

export function PeopleShadows({
  light,
}: {
  readonly light: RefObject<DirectionalLight | null>;
}): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  useEffect(
    () =>
      light.current === null
        ? undefined
        : takeShadowOnly(scene, light.current, PEOPLE_SHADOWS.thrownWithinM),
    [light, scene],
  );
  return <FootSpots />;
}
