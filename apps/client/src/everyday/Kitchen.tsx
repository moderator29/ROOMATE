/**
 * The corner of a kitchen the everyday bench is shot in: a tiled wall, a
 * shelf with the shop's own food on it, and a worktop at his own height with
 * a cupboard under it. Dev only, like the bench.
 */

import { useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import { type InstancedMesh, Matrix4, Mesh, type Group } from 'three';
import { RoundedBox } from '@react-three/drei';
import { FOOD_PROPS } from '@roomate/content';
import { foodParts, type FoodKind } from '../scene/props/food/index.ts';
import { paintedMaterialFor } from '../scene/props/materials.ts';
import { paintParts, placeParts } from '../scene/props/shapes.tsx';

const HERE = new Matrix4();
const WALL_Z = -0.62;
const TILE = 0.13;
const ACROSS = 26;
const UP = 9;

function Food({ kind, x, turn = 0 }: { kind: FoodKind; x: number; turn?: number }) {
  const made = useMemo(() => {
    const tall = FOOD_PROPS[kind]?.height ?? 0.15;
    return paintParts(placeParts(foodParts(kind, tall), HERE)).map((painted) => {
      const mesh = new Mesh(painted.geometry, paintedMaterialFor(painted.surface, painted.opacity));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    });
  }, [kind]);
  return (
    <group position-x={x} rotation-y={turn}>
      {made.map((mesh) => (
        <primitive key={mesh.uuid} object={mesh} />
      ))}
    </group>
  );
}

function Tiles() {
  const tiles = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const at = new Matrix4();
    for (let i = 0; i < ACROSS * UP; i += 1) {
      const row = Math.floor(i / ACROSS);
      const x = ((i % ACROSS) - ACROSS / 2 + (row % 2) / 2) * TILE * 1.5;
      tiles.current?.setMatrixAt(i, at.makeTranslation(x, 0.06 + row * TILE, WALL_Z));
    }
    if (tiles.current) tiles.current.instanceMatrix.needsUpdate = true;
  }, []);
  return (
    <instancedMesh ref={tiles} args={[undefined, undefined, ACROSS * UP]} receiveShadow>
      <boxGeometry args={[TILE * 1.5 - 0.007, TILE - 0.007, 0.02]} />
      <meshStandardMaterial color="#4f8d86" roughness={0.28} />
    </instancedMesh>
  );
}

export function Kitchen({ top }: { top: Ref<Group> }) {
  return (
    <>
      <mesh position={[0, 1.5, WALL_Z - 0.01]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#d7c39f" roughness={0.95} />
      </mesh>
      <Tiles />
      <group position={[0, 1.3, WALL_Z + 0.12]}>
        <RoundedBox
          args={[3, 0.035, 0.22]}
          radius={0.008}
          position-y={-0.0175}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#8a5a34" roughness={0.6} />
        </RoundedBox>
        <Food kind="food-dried-pasta" x={-0.98} />
        <Food kind="food-honey-jar" x={-0.8} />
        <Food kind="food-breakfast-cereal" x={-0.6} turn={0.25} />
        <Food kind="food-tinned-tomatoes" x={-0.4} />
        <Food kind="food-jam-jar" x={-0.27} />
        <Food kind="food-tea-bags" x={-0.1} turn={-0.2} />
        <Food kind="food-good-coffee" x={0.1} />
        <Food kind="food-long-rice" x={0.3} />
        <Food kind="food-biscuit-tin" x={0.52} />
        <Food kind="food-peanut-butter" x={0.7} />
      </group>
      <group ref={top} position={[0, 0.5, 0.52]} visible={false}>
        <RoundedBox
          args={[1.9, 0.04, 0.5]}
          radius={0.01}
          position-y={-0.02}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#b98a5a" roughness={0.5} />
        </RoundedBox>
        <mesh position={[0, -0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.84, 1, 0.43]} />
          <meshStandardMaterial color="#c9b48d" roughness={0.6} />
        </mesh>
        {[-0.69, -0.23, 0.23, 0.69].map((x) => (
          <group key={x} position={[x, -0.27, 0.22]}>
            <RoundedBox args={[0.44, 0.42, 0.025]} radius={0.01} castShadow receiveShadow>
              <meshStandardMaterial color="#e3d2ad" roughness={0.55} />
            </RoundedBox>
            <RoundedBox args={[0.13, 0.016, 0.022]} radius={0.007} position={[0, 0.15, 0.024]}>
              <meshStandardMaterial color="#b8862f" roughness={0.3} metalness={0.8} />
            </RoundedBox>
          </group>
        ))}
        <group position={[0.62, 0, -0.06]}>
          <Food kind="food-bread-loaf" x={0} turn={0.5} />
        </group>
      </group>
    </>
  );
}
