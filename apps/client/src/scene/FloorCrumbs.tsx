/**
 * The floor's dirt, drawn: crumbs, dust and fluff on each patch of Flat 3B
 * as the household's floor levels say (`clean/floorDirt.ts`), and, while a
 * patch is being swept, every crumb where the broom has pushed it: stroke by
 * stroke into a pile, and then into the dustpan.
 *
 * One instanced mesh per patch: a whole floor of crumbs is one draw call.
 * Where each crumb lies is the sim's pure function of the patch, its level,
 * the house seed and the sweep's progress, so the picture can never disagree
 * with what the flat's cleanliness says.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  Color,
  DodecahedronGeometry,
  type InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
} from 'three';
import { FLOOR_DIRT, FLOOR_PATCHES, type FloorPatchDef } from '@roomate/content';
import { crumbsOn, dirtOn, sweptCrumbs, type FloorDirt } from '@roomate/sim';
import { useGameStore } from '../game/store.ts';
import { useSteadyHousehold } from '../game/steady.ts';

/** A sweep under way: which patch, and how far through, 0 to 1. */
export interface SweepNow {
  readonly patchId: string;
  readonly progress: number;
}

const DUST = new Color(FLOOR_DIRT.colours.dust);
const CRUMB = new Color(FLOOR_DIRT.colours.crumb);
const geometry = new DodecahedronGeometry(0.5, 0);
const material = new MeshStandardMaterial({ roughness: 0.95, metalness: 0 });

const matrix = new Matrix4();
const at = new Vector3();
const turn = new Quaternion();
const scale = new Vector3();
const UP = new Vector3(0, 1, 0);
const tint = new Color();

function PatchCrumbs({
  patch,
  level,
  seed,
  sweep,
}: {
  readonly patch: FloorPatchDef;
  readonly level: number;
  readonly seed: number;
  /** Read every frame: how far through a sweep of this patch, or null. */
  readonly sweep: () => number | null;
}): React.JSX.Element | null {
  const mesh = useRef<InstancedMesh>(null);
  const lying = useMemo(() => crumbsOn(patch, level, seed), [patch, level, seed]);
  const count = lying.length;

  useEffect(() => {
    const instances = mesh.current;
    if (instances === null) return;
    lying.forEach((crumb, i) => {
      tint.copy(DUST).lerp(CRUMB, crumb.tone);
      instances.setColorAt(i, tint);
    });
    if (instances.instanceColor) instances.instanceColor.needsUpdate = true;
  }, [lying]);

  useFrame(() => {
    const instances = mesh.current;
    if (instances === null) return;
    const progress = sweep();
    const now = progress === null ? lying : sweptCrumbs(lying, patch, progress);
    now.forEach((crumb, i) => {
      const left = 1 - crumb.binned;
      at.set(crumb.x, crumb.size * 0.25 * left + 0.004, crumb.z);
      turn.setFromAxisAngle(UP, crumb.turn);
      scale.set(crumb.size, crumb.size * 0.45, crumb.size).multiplyScalar(Math.max(0.0001, left));
      instances.setMatrixAt(i, matrix.compose(at, turn, scale));
    });
    instances.instanceMatrix.needsUpdate = true;
  });

  if (count === 0) return null;
  return (
    <instancedMesh
      key={count}
      ref={mesh}
      args={[geometry, material, count]}
      receiveShadow
      frustumCulled={false}
    />
  );
}

export interface FloorCrumbsProps {
  readonly floor: FloorDirt | undefined;
  readonly seed: number;
  /** The sweeps under way, read every frame: none when nobody is sweeping. */
  readonly sweeps: () => readonly SweepNow[];
}

/** Every patch's crumbs at the levels given, with any sweep in progress. */
export function FloorCrumbs({ floor, seed, sweeps }: FloorCrumbsProps): React.JSX.Element {
  return (
    <group>
      {FLOOR_PATCHES.map((patch) => {
        const level = dirtOn(floor, patch.id);
        if (level < FLOOR_DIRT.visibleFrom) return null;
        return (
          <PatchCrumbs
            key={patch.id}
            patch={patch}
            level={level}
            seed={seed}
            sweep={() => sweeps().find((now) => now.patchId === patch.id)?.progress ?? null}
          />
        );
      })}
    </group>
  );
}

/** The flat's own floor: the household's levels, and the player's and the roommates' sweeps. */
export function FlatFloorCrumbs({ seed }: { readonly seed: number }): React.JSX.Element {
  const floor = useSteadyHousehold().floorDirt;
  return (
    <FloorCrumbs
      floor={floor}
      seed={seed}
      sweeps={() => {
        const { action, agents } = useGameStore.getState();
        const theirs = agents.flatMap((agent) => (agent.sweeping === null ? [] : [agent.sweeping]));
        return action === null || action.sweptPatch === null
          ? theirs
          : [{ patchId: action.sweptPatch, progress: action.progress }, ...theirs];
      }}
    />
  );
}
