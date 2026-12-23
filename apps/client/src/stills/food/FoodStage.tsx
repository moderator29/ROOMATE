/** Stands the shop's foods on the studio floor or between a raccoon's paws. */

import type { StillFood } from './stillFood.ts';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, Group, Matrix4, Mesh, type Object3D, Vector3 } from 'three';
import { FOOD_PROPS } from '@roomate/content';
import { type FoodKind, foodParts } from '../../scene/props/food/index.ts';
import type { goodsParts } from '../../scene/props/goods/index.ts';
import { BUILDERS } from '../../scene/props/registry.ts';
import { paintedMaterialFor } from '../../scene/props/materials.ts';
import { paintParts, placeParts } from '../../scene/props/shapes.tsx';
import { loadChunk } from '../../platform/loadChunk.ts';
import { bowl } from './bowl.ts';

declare global {
  interface Window {
    /** Every food standing: its triangles, its size, and what it took to build. */
    roomateFood?: () => { name: string; triangles: number; size: number[]; ms: number }[];
  }
}

/** From the wrist to the middle of the paw. */
const PALM_M = 0.07;

function trianglesOf(root: Object3D): number {
  let sum = 0;
  root.traverse((node) => {
    if (!(node instanceof Mesh)) return;
    const { index, attributes } = (node as Mesh).geometry;
    sum += (index?.count ?? attributes['position']?.count ?? 0) / 3;
  });
  return Math.round(sum);
}

function bone(root: Object3D, name: string): Object3D | null {
  let found: Object3D | null = null;
  root.traverse((node) => {
    if (found === null && node.name.replace(/[^A-Za-z0-9]/g, '').endsWith(name)) found = node;
  });
  return found;
}

/** Drawn exactly as the game draws a prop: painted, merged, one mesh a surface. */
function stand(
  { id, far = false, prop, good }: StillFood,
  shopGoods: typeof goodsParts | null,
): Group {
  const known = FOOD_PROPS[id];
  if (known === undefined && prop === undefined && good === undefined) return bowl();
  const began = performance.now();
  const parts =
    good !== undefined && shopGoods !== null
      ? shopGoods(good, !far)
      : prop !== undefined
        ? BUILDERS[prop.kind]({ id, room: '', x: 0, z: 0, rotation: 0, solid: false, ...prop })
        : foodParts(known?.kind as FoodKind, known?.height ?? 0, !far);
  const group = new Group();
  for (const mesh of paintParts(placeParts(parts, new Matrix4()))) {
    group.add(new Mesh(mesh.geometry, paintedMaterialFor(mesh.surface, mesh.opacity)));
  }
  group.userData['ms'] = performance.now() - began;
  return group;
}

/** How far a thing reaches behind its middle: what it lies on once it is on its back. */
function backOf(shape: Group): number {
  const box = new Box3();
  for (const child of shape.children) {
    if (!(child instanceof Mesh)) continue;
    const { geometry } = child as Mesh;
    geometry.computeBoundingBox();
    if (geometry.boundingBox !== null) box.union(geometry.boundingBox);
  }
  return -box.min.z;
}

function Food({ food }: { readonly food: StillFood }): React.JSX.Element | null {
  const scene = useThree((state) => state.scene);
  const [shape, setShape] = useState<Group | null>(null);
  const spot = useRef<Group>(null);
  const { id, held, paw, far = false } = food;
  const asked = useRef(food);
  asked.current = food;
  useEffect(() => {
    let wanted = true;
    /* The shop's goods are a download of their own, fetched only for a still that has one. */
    const shop =
      asked.current.good === undefined
        ? null
        : loadChunk(() => import('../../scene/props/goods/index.ts'));
    void Promise.all([shop, document.fonts.load('800 40px "Mona Sans"')]).then(([goods]) => {
      const made = stand(asked.current, goods?.goodsParts ?? null);
      made.traverse((node) => {
        node.castShadow = true;
        node.receiveShadow = true;
      });
      if (wanted) setShape(made);
    });
    return () => {
      wanted = false;
    };
  }, [id, far]);
  const [palm, along] = useMemo(() => [new Vector3(), new Vector3()], []);
  useFrame(() => {
    if (held === undefined || spot.current === null) return;
    const holder = scene.getObjectByName(`still-${held}`);
    if (holder === undefined) return;
    const hands = [
      ...(paw === 'left' ? [] : [bone(holder, 'mixamorigRightHand')]),
      ...(paw === 'right' ? [] : [bone(holder, 'mixamorigLeftHand')]),
    ];
    spot.current.position.set(0, 0, 0);
    for (const hand of hands) {
      if (hand === null) return;
      /* The rigs have no fingers: the palm is a little way along the hand. */
      hand.getWorldPosition(palm);
      hand
        .localToWorld(along.set(0, 1, 0))
        .sub(palm)
        .setLength(PALM_M);
      spot.current.position.addScaledVector(palm.add(along), 1 / hands.length);
    }
    spot.current.position.x += food.x ?? 0;
    spot.current.position.y += food.y ?? 0;
    spot.current.position.z += food.z ?? 0;
  }, 0.6);
  if (shape === null) return null;
  return (
    <group
      ref={spot}
      name={`food-${id}${far ? '-far' : ''}`}
      position={[food.x ?? 0, food.y ?? 0, food.z ?? 0]}
      rotation-y={((food.turn ?? 0) * Math.PI) / 180}
      scale={food.size ?? 1}
    >
      <group
        rotation-x={food.lie === true ? -Math.PI / 2 : 0}
        position-y={food.lie === true ? backOf(shape) : 0}
      >
        <primitive object={shape} />
      </group>
    </group>
  );
}

export function FoodStage({ foods }: { readonly foods: readonly StillFood[] }): React.JSX.Element {
  const root = useRef<Group>(null);
  useEffect(() => {
    window.roomateFood = () =>
      (root.current?.children ?? []).map((child) => ({
        name: child.name,
        triangles: trianglesOf(child),
        size: new Box3().setFromObject(child).getSize(new Vector3()).toArray(),
        ms: Number(child.children[0]?.userData['ms'] ?? 0),
      }));
    return () => {
      delete window.roomateFood;
    };
  }, []);
  return (
    <group ref={root}>
      {foods.map((food, i) => (
        <Food key={`${food.id}-${String(i)}`} food={food} />
      ))}
    </group>
  );
}
