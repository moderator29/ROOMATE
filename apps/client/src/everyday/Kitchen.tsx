/**
 * The corner of a kitchen the everyday bench is shot in: a tiled wall, a
 * shelf with the shop's own food on it, and a worktop at his own height with
 * a cupboard under it. Dev only, like the bench.
 */

import { useLayoutEffect, useMemo, useRef, type Ref } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  CanvasTexture,
  Color,
  Matrix4,
  Mesh,
  SRGBColorSpace,
  type Group,
  type InstancedMesh,
} from 'three';
import { RoundedBox } from '@react-three/drei';
import { FOOD_PROPS } from '@roomate/content';
import { foodParts, type FoodKind } from '../scene/props/food/index.ts';
import { paintedMaterialFor } from '../scene/props/materials.ts';
import { paintParts, placeParts } from '../scene/props/shapes.tsx';

const HERE = new Matrix4();
const WALL_Z = -0.62;
const TILE = 0.13;
const ACROSS = 26;
const UP = 10;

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
    const glaze = new Color();
    for (let i = 0; i < ACROSS * UP; i += 1) {
      const row = Math.floor(i / ACROSS);
      const x = ((i % ACROSS) - ACROSS / 2 + (row % 2) / 2) * TILE * 1.5;
      /* No two fired quite the same. */
      glaze.setHSL(0.48, 0.3, 0.36 + 0.07 * Math.abs(Math.sin(i * 12.9)));
      tiles.current?.setColorAt(i, glaze);
      tiles.current?.setMatrixAt(i, at.makeTranslation(x, 0.06 + row * TILE, WALL_Z));
    }
    if (tiles.current) {
      tiles.current.instanceMatrix.needsUpdate = true;
      if (tiles.current.instanceColor) tiles.current.instanceColor.needsUpdate = true;
    }
  }, []);
  return (
    <instancedMesh ref={tiles} args={[undefined, undefined, ACROSS * UP]} receiveShadow>
      <boxGeometry args={[TILE * 1.5 - 0.007, TILE - 0.007, 0.02]} />
      <meshStandardMaterial roughness={0.28} />
    </instancedMesh>
  );
}

/** A note on a cupboard door, in somebody's own hand, held by a strip of tape. */
function Note({ lines }: { lines: readonly string[] }) {
  const paper = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 384;
    const texture = new CanvasTexture(canvas);
    const write = (): void => {
      const pen = canvas.getContext('2d');
      if (!pen) return;
      pen.fillStyle = '#fff3b8';
      pen.fillRect(0, 0, 512, 384);
      pen.fillStyle = '#2f3a52';
      pen.textAlign = 'center';
      pen.font = '700 74px "Baloo 2", sans-serif';
      lines.forEach((line, i) => pen.fillText(line, 256, 120 + i * 88, 470));
      texture.needsUpdate = true;
    };
    write();
    /* Again in the game's own type once it is here. */
    void document.fonts.load('700 74px "Baloo 2"').then(write);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 8;
    return texture;
  }, [lines]);
  return (
    <group rotation-z={0.05}>
      <mesh receiveShadow>
        <planeGeometry args={[0.2, 0.15]} />
        <meshStandardMaterial map={paper} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.075, 0.001]} rotation-z={-0.1}>
        <planeGeometry args={[0.06, 0.022]} />
        <meshStandardMaterial color="#d9c98f" roughness={0.5} transparent opacity={0.8} />
      </mesh>
    </group>
  );
}

/** A tea towel over a handle, moving a little in the draught. */
function Towel() {
  const cloth = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (cloth.current) cloth.current.rotation.x = 0.04 + 0.03 * Math.sin(clock.elapsedTime * 1.3);
  });
  return (
    <group ref={cloth}>
      <mesh position={[0, -0.1, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.1, 0.22, 0.012]} />
        <meshStandardMaterial color="#f3ead9" roughness={0.95} />
      </mesh>
      {[-0.04, -0.075, -0.16].map((y) => (
        <mesh key={y} position={[0, y, 0.0065]}>
          <planeGeometry args={[0.1, 0.014]} />
          <meshStandardMaterial color="#c2452d" roughness={0.95} />
        </mesh>
      ))}
    </group>
  );
}

/** A ladle or a slice hung from the shelf by its loop, swinging a little. */
function Hung({ x, flat }: { x: number; flat: boolean }) {
  const swing = useRef<Group>(null);
  useFrame(({ clock }) => {
    if (swing.current) swing.current.rotation.z = 0.05 * Math.sin(clock.elapsedTime * 1.9 + x * 9);
  });
  return (
    <group ref={swing} position={[x, -0.04, 0.06]}>
      <mesh position-y={-0.085} castShadow>
        <cylinderGeometry args={[0.006, 0.006, 0.17, 12]} />
        <meshStandardMaterial color="#8a5a34" roughness={0.55} />
      </mesh>
      {flat ? (
        <RoundedBox args={[0.055, 0.08, 0.006]} radius={0.003} position-y={-0.21} castShadow>
          <meshStandardMaterial color="#d8d4cc" roughness={0.25} metalness={0.7} />
        </RoundedBox>
      ) : (
        <mesh position={[0, -0.19, 0.012]} rotation-x={0.5} castShadow>
          <sphereGeometry args={[0.034, 20, 12]} />
          <meshStandardMaterial color="#d8d4cc" roughness={0.25} metalness={0.7} />
        </mesh>
      )}
    </group>
  );
}

const NOTE = ['NOT YOUR', 'WATER.', 'I counted it.'] as const;

export function Kitchen({ top }: { top: Ref<Group> }) {
  return (
    <>
      <mesh position={[0, 1.5, WALL_Z - 0.01]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#efe2c8" roughness={0.95} />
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
        <Hung x={-0.5} flat={false} />
        <Hung x={-0.36} flat />
        <Hung x={0.42} flat={false} />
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
            <RoundedBox args={[0.3, 0.016, 0.022]} radius={0.007} position={[0, 0.15, 0.024]}>
              <meshStandardMaterial color="#b8862f" roughness={0.3} metalness={0.8} />
            </RoundedBox>
          </group>
        ))}
        <group position={[0.2, -0.24, 0.236]}>
          <Note lines={NOTE} />
        </group>
        <group position={[0.35, -0.12, 0.257]}>
          <Towel />
        </group>
        <group position={[0, 0, 0.02]}>
          <Food kind="food-jam-jar" x={0.36} turn={0.3} />
        </group>
      </group>
    </>
  );
}
