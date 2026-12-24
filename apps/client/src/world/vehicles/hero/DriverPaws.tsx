/**
 * His paws on the wheel, for the lens in the driver's seat. Mounted inside
 * `HeroCar` with the wheel's own state, and drawn only while the lens is in.
 * One mesh of four joints, cut once from his own model (`pawMesh.ts`).
 */

import { useEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { Bone, Matrix4, MeshStandardMaterial, Skeleton, SkinnedMesh } from 'three';
import {
  DRIVER_PAWS,
  HERO_CAR,
  STAND_IN_MODEL,
  getCharacter,
  type CharacterId,
} from '@roomate/content';
import { bodyOf, cutPaws, type PawMesh } from './pawMesh.ts';
import { lightInside } from './cabinGlow.ts';
import { growFur } from './pawFur.ts';
import { pawOnRim, posePaws, type PawJoints } from './pawPose.ts';
import { wheelAngle, type HeroCarState } from './heroCar.ts';

export interface DriverPawsProps {
  readonly characterId: CharacterId;
  readonly state: { readonly current: HeroCarState };
  /** Whether they are to be seen this frame, and whether they are on the wheel yet. */
  readonly shown: () => boolean;
  readonly holding: () => boolean;
}

export interface DrawnPaws {
  readonly mesh: SkinnedMesh;
  readonly paws: PawMesh;
  readonly rest: readonly [Matrix4, Matrix4];
  readonly joints: PawJoints;
  readonly dispose: () => void;
}

/** Where a paw of this scale rests on what it holds: 1 is the left. */
export type PawRest = (side: 1 | -1, scale: number) => Matrix4;

function draw(paws: PawMesh, from: SkinnedMesh, restOf: PawRest): DrawnPaws {
  const skin = Array.isArray(from.material) ? from.material[0] : from.material;
  const material = new MeshStandardMaterial({ roughness: 0.86, metalness: 0 });
  if (skin instanceof MeshStandardMaterial) {
    material.map = skin.map;
    material.normalMap = skin.normalMap;
    material.color.copy(skin.color);
  }
  growFur(material, paws.scale);
  lightInside(material);
  const bones = [new Bone(), new Bone(), new Bone(), new Bone()] as const;
  const [left, right] = paws.fore.map((fore) => fore.clone().invert());
  const mesh = new SkinnedMesh(paws.geometry, material);
  mesh.name = 'driver-paws';
  mesh.add(...bones);
  for (const bone of bones) bone.matrixAutoUpdate = false;
  mesh.bind(
    new Skeleton(
      [...bones],
      [new Matrix4(), left ?? new Matrix4(), new Matrix4(), right ?? new Matrix4()],
    ),
    new Matrix4(),
  );
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  const [a, b, c, d] = bones;
  return {
    mesh,
    paws,
    rest: [restOf(1, paws.scale), restOf(-1, paws.scale)],
    joints: { joints: [a.matrix, b.matrix, c.matrix, d.matrix] },
    dispose: () => {
      material.dispose();
      mesh.skeleton.dispose();
      paws.geometry.dispose();
    },
  };
}

/** His own two paws, cut and ready to pose, resting where `restOf` puts them. */
export function useDrawnPaws(characterId: CharacterId, restOf: PawRest): DrawnPaws | null {
  const { scene } = useGLTF(getCharacter(characterId)?.model ?? STAND_IN_MODEL);
  const drawn = useMemo(() => {
    const paws = cutPaws(scene, DRIVER_PAWS.sleeved.includes(characterId));
    const body = bodyOf(scene);
    return paws === null || body === null ? null : draw(paws, body, restOf);
  }, [scene, characterId, restOf]);
  useEffect(() => () => drawn?.dispose(), [drawn]);
  return drawn;
}

export function DriverPaws({
  characterId,
  state,
  shown,
  holding,
}: DriverPawsProps): React.JSX.Element | null {
  const drawn = useDrawnPaws(characterId, pawOnRim);

  const up = useRef(0);
  useFrame((_, delta) => {
    if (drawn === null) return;
    const step = (delta * 1000) / DRIVER_PAWS.riseMs;
    up.current = Math.min(1, Math.max(0, up.current + (holding() ? step : -step)));
    drawn.mesh.visible = up.current > 0 && shown();
    if (!drawn.mesh.visible) return;
    const eased = up.current * up.current * (3 - 2 * up.current);
    posePaws(drawn.paws, drawn.rest, wheelAngle(state.current.steer), eased, drawn.joints);
    drawn.mesh.updateMatrixWorld(true);
  });

  if (drawn === null) return null;
  return (
    <group scale={HERO_CAR.fit}>
      <primitive object={drawn.mesh} />
    </group>
  );
}
