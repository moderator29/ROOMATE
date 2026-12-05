/**
 * A raccoon in the world.
 *
 * `GlbRig` loads one of the three generated models, seats it through
 * `normaliseCharacter` (the files do not honour the contract on their own)
 * and blends idle, walk and run from the raccoon's own speed. `CapsuleRig`
 * stands in when a model is missing or still loading, so a player is never
 * invisible and the scene never blocks on art.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { type Group, MathUtils, type AnimationAction } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { MOVEMENT, PALETTE, getCharacter, type CharacterId } from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
} from './normaliseCharacter.ts';

export type Gait = 'idle' | 'walk' | 'run';

/** Frames to let the mixer pose the skeleton before measuring it. */
const SEAT_AFTER_FRAMES = 3;
/** A measurement outside these is the unposed file, not the raccoon. */
const MIN_PLAUSIBLE_HEIGHT = 0.3;
const MAX_PLAUSIBLE_OFFSET = 2;
/** Take whatever we have rather than leave a player invisible for ever. */
const GIVE_UP_AFTER_FRAMES = 90;

export interface CharacterRigProps {
  readonly characterId: CharacterId;
  /** Position on the floor, in metres. */
  readonly x: number;
  readonly z: number;
  /** Degrees the raccoon faces; 0 is +Z, matching the apartment data. */
  readonly facing: number;
  /** Metres a second, used to choose and time the clip. */
  readonly speed: number;
}

/** Which clip a given speed should be playing. */
export function gaitForSpeed(speed: number): Gait {
  if (speed < 0.1) return 'idle';
  return speed > (MOVEMENT.walkSpeed + MOVEMENT.runSpeed) / 2 ? 'run' : 'walk';
}

function CapsuleRig({ characterId }: { readonly characterId: CharacterId }): React.JSX.Element {
  const character = getCharacter(characterId);
  const body = CHARACTER_HEIGHT_M * 0.62;
  return (
    <group>
      <mesh position={[0, body / 2 + 0.18, 0]} castShadow>
        <capsuleGeometry args={[0.24, body * 0.5, 4, 10]} />
        <meshLambertMaterial color={character?.furColour ?? PALETTE.woodWarm} />
      </mesh>
      <mesh position={[0, CHARACTER_HEIGHT_M * 0.84, 0]} castShadow>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshLambertMaterial color={character?.furColour ?? PALETTE.woodWarm} />
      </mesh>
    </group>
  );
}

function GlbRig({
  url,
  speed,
}: {
  readonly url: string;
  readonly speed: number;
}): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const seated = useRef(false);
  const framesSeen = useRef(0);
  const gltf = useGLTF(url);
  const { actions } = useAnimations(gltf.animations, wrapper);
  const current = useRef<Gait>('idle');

  // Each raccoon needs its own copy of the scene graph, or two players
  // sharing a character would share one skeleton and animate as one.
  // Object3D.clone does not rebind a skeleton to the cloned bones, which
  // leaves the mesh skinned to the original and standing in the wrong place;
  // SkeletonUtils.clone is the one that rebinds.
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);

  useEffect(() => {
    const idle = actions['idle'];
    if (idle) idle.reset().play();
  }, [actions]);

  useFrame(() => {
    const group = wrapper.current;
    if (!group) return;

    // Seat the model once the mixer has actually posed the skeleton. A
    // skinning-aware bounding box read before the first clip has been applied
    // measures whatever pose the file was left in, which for these rigs is
    // metres away from where the raccoon stands. Waiting a few frames and
    // sanity-checking the result costs nothing and avoids a character that
    // loads in the wrong place or at the wrong size.
    if (!seated.current) {
      framesSeen.current += 1;
      if (framesSeen.current >= SEAT_AFTER_FRAMES) {
        const n = measureNormalisation(group);
        const plausible =
          n.posed &&
          n.measuredHeight > MIN_PLAUSIBLE_HEIGHT &&
          n.offset.length() < MAX_PLAUSIBLE_OFFSET;
        if (plausible || framesSeen.current > GIVE_UP_AFTER_FRAMES) {
          applyNormalisation(group, n);
          seated.current = true;
        }
      }
      // Keep the raccoon out of sight until it has been seated, rather than
      // letting one frame of the unseated pose flash up.
      group.visible = seated.current;
    }

    const want = gaitForSpeed(speed);
    if (want !== current.current) {
      const from: AnimationAction | null = actions[current.current] ?? null;
      const to: AnimationAction | null = actions[want] ?? null;
      const seconds = MOVEMENT.blendMs / 1000;
      if (to) {
        to.reset().play();
        if (from) to.crossFadeFrom(from, seconds, false);
      }
      current.current = want;
    }

    // Match the clip's pace to the real speed so the feet do not skate.
    const action = actions[current.current];
    if (action) {
      const authored =
        current.current === 'run'
          ? MOVEMENT.runClipSpeed
          : current.current === 'walk'
            ? MOVEMENT.walkClipSpeed
            : 0;
      const [min, max] = MOVEMENT.clipRateRange;
      action.timeScale = authored > 0 ? MathUtils.clamp(speed / authored, min, max) : 1;
    }
  });

  return <primitive ref={wrapper} object={scene} />;
}

export function CharacterRig({
  characterId,
  x,
  z,
  facing,
  speed,
}: CharacterRigProps): React.JSX.Element {
  const character = getCharacter(characterId);
  const model = character?.model ?? null;

  return (
    <group position={[x, 0, z]} rotation={[0, (facing * Math.PI) / 180, 0]}>
      <Suspense fallback={<CapsuleRig characterId={characterId} />}>
        {model ? <GlbRig url={model} speed={speed} /> : <CapsuleRig characterId={characterId} />}
      </Suspense>
    </group>
  );
}
