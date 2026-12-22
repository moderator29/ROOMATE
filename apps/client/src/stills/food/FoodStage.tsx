/** Stands the pilot's foods on the studio floor or between a raccoon's paws. */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { Box3, type Group, Mesh, type Object3D, Vector3 } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { type FoodId, kitFood } from './kit.ts';
import { MADE } from './made.ts';

export interface StillFood {
  readonly id: FoodId;
  readonly route: 'made' | 'kit';
  readonly x?: number;
  readonly y?: number;
  readonly z?: number;
  readonly turn?: number;
  readonly size?: number;
  /** The raccoon who holds it in both paws, in place of a spot on the floor. */
  readonly held?: string;
}

declare global {
  interface Window {
    /** Weighs every food standing: its triangles, and itself as a file. */
    roomateFood?: () => Promise<{ name: string; triangles: number; size: number[]; glb: string }[]>;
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

function Food({ food }: { readonly food: StillFood }): React.JSX.Element | null {
  const scene = useThree((state) => state.scene);
  const [shape, setShape] = useState<Group | null>(null);
  const spot = useRef<Group>(null);
  const { id, route, held } = food;
  useEffect(() => {
    let wanted = true;
    void document.fonts
      .load('800 40px "Mona Sans"')
      .then(() => (route === 'made' ? MADE[id]() : kitFood(id)))
      .then((made) => {
        made.traverse((node) => {
          node.castShadow = true;
          node.receiveShadow = true;
        });
        if (wanted) setShape(made);
      });
    return () => {
      wanted = false;
    };
  }, [id, route]);
  const [palm, along] = useMemo(() => [new Vector3(), new Vector3()], []);
  useFrame(() => {
    if (held === undefined || spot.current === null) return;
    const holder = scene.getObjectByName(`still-${held}`);
    if (holder === undefined) return;
    const hands = [bone(holder, 'mixamorigRightHand'), bone(holder, 'mixamorigLeftHand')];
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
      name={`food-${route}-${id}`}
      position={[food.x ?? 0, food.y ?? 0, food.z ?? 0]}
      rotation-y={((food.turn ?? 0) * Math.PI) / 180}
      scale={food.size ?? 1}
    >
      <primitive object={shape} />
    </group>
  );
}

export function FoodStage({ foods }: { readonly foods: readonly StillFood[] }): React.JSX.Element {
  const root = useRef<Group>(null);
  useEffect(() => {
    window.roomateFood = () =>
      Promise.all(
        (root.current?.children ?? []).map(async (child) => {
          const file = (await new GLTFExporter().parseAsync(child, {
            binary: true,
            maxTextureSize: 1024,
          })) as ArrayBuffer;
          let text = '';
          for (const byte of new Uint8Array(file)) text += String.fromCharCode(byte);
          const size = new Box3().setFromObject(child).getSize(new Vector3()).toArray();
          return { name: child.name, triangles: trianglesOf(child), size, glb: btoa(text) };
        }),
      );
    return () => {
      delete window.roomateFood;
    };
  }, []);
  return (
    <group ref={root}>
      {foods.map((food, i) => (
        <Food key={`${food.route}-${food.id}-${String(i)}`} food={food} />
      ))}
    </group>
  );
}
