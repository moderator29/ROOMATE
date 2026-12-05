/**
 * A live raccoon for the shell: the real GLB, playing its idle clip.
 *
 * The founder's rule is that the only character reference is the Meshy
 * raccoons, and that a still render of one is not good enough. So the shell
 * shows the same files the flat does, animated, and drags them round on
 * Create. The scene's own `CharacterRig` belongs to the world and to A2; this
 * is the shell's small cousin, which only ever shows one raccoon standing on
 * the spot.
 *
 * Three.js only loads when a screen asks for this, through `RaccoonPreview`,
 * which also owns the loading skeleton: the GLB suspends this whole canvas.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { useAnimations, useGLTF, ContactShadows } from '@react-three/drei';
import { BufferAttribute, BufferGeometry, MathUtils, Mesh, type Group } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import {
  DEFAULT_BUILD,
  getCharacter,
  LIGHTING,
  type CharacterBuild,
  type CharacterId,
} from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
} from '../scene/normaliseCharacter.ts';

/** Frames to let the mixer pose the skeleton before it is measured. */
const SEAT_AFTER_FRAMES = 3;
const GIVE_UP_AFTER_FRAMES = 90;
/** How far the raccoon sways when nobody is touching it, in radians. */
const SWAY = 0.22;
const SWAY_SPEED = 0.45;

/** Shared between the pointer handlers and the render loop. */
export interface StageTurn {
  /** Radians the player has dragged the raccoon round. */
  yaw: number;
  /** True while a finger is down, which stops the idle sway. */
  dragging: boolean;
}

/** The clips every generated raccoon carries. */
export type StageClip = 'idle' | 'walk' | 'run';

interface ModelProps {
  readonly url: string;
  readonly animated: boolean;
  readonly clip: StageClip;
  readonly turn: { readonly current: StageTurn };
  readonly build: CharacterBuild;
  readonly onStats?: ((stats: StageStats) => void) | undefined;
}

/** What the character test prints under the raccoon. */
export interface StageStats {
  readonly triangles: number;
  readonly clips: readonly string[];
}

function Model({ url, animated, clip, turn, build, onStats }: ModelProps): React.JSX.Element {
  const wrapper = useRef<Group>(null);
  const seated = useRef(false);
  const frames = useRef(0);
  const gltf = useGLTF(url);
  // One copy per mount: three pedestals must not share a skeleton.
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, wrapper);

  useEffect(() => {
    const action = actions[clip];
    if (!action) return;
    action.reset().fadeIn(0.2).play();
    return () => {
      action.fadeOut(0.2);
    };
  }, [actions, clip]);

  useEffect(() => {
    if (!onStats) return;
    let triangles = 0;
    scene.traverse((child) => {
      if (!(child instanceof Mesh)) return;
      // `Mesh.geometry` is loosely typed on a traversed node, so the geometry
      // is narrowed the same way the node was.
      const geometry: unknown = child.geometry;
      if (!(geometry instanceof BufferGeometry)) return;
      const index: unknown = geometry.getIndex();
      if (index instanceof BufferAttribute) {
        triangles += index.count / 3;
        return;
      }
      const position: unknown = geometry.getAttribute('position');
      if (position instanceof BufferAttribute) triangles += position.count / 3;
    });
    onStats({ triangles: Math.round(triangles), clips: gltf.animations.map((a) => a.name) });
  }, [scene, gltf.animations, onStats]);

  useFrame((state, delta) => {
    const group = wrapper.current;
    if (!group) return;

    // The files do not honour the model contract, so the raccoon is measured
    // and seated once the mixer has posed it, exactly as the world rig does.
    if (!seated.current) {
      frames.current += 1;
      if (frames.current >= SEAT_AFTER_FRAMES) {
        const n = measureNormalisation(group, CHARACTER_HEIGHT_M);
        if ((n.posed && n.measuredHeight > 0.3) || frames.current > GIVE_UP_AFTER_FRAMES) {
          applyNormalisation(group, n);
          seated.current = true;
        }
      }
      group.visible = seated.current;
    }

    const target = turn.current.dragging
      ? turn.current.yaw
      : turn.current.yaw + Math.sin(state.clock.elapsedTime * SWAY_SPEED) * SWAY;
    group.rotation.y = MathUtils.damp(group.rotation.y, target, 8, delta);
    if (!animated) group.rotation.y = target;
  });

  // Height and build scale the whole raccoon, outside the group the
  // normalisation seats, so the two never fight over one transform.
  return (
    <group scale={[build.girth, build.height, build.girth]}>
      <primitive ref={wrapper} object={scene} />
    </group>
  );
}

export interface RaccoonStageProps {
  readonly characterId: CharacterId;
  /** Play the clip. Every raccoon on Create is alive; this is the seam for
   * turning the two side cards still if a phone ever needs it. */
  readonly animated: boolean;
  /** Which clip loops. Idle everywhere but the character test. */
  readonly clip?: StageClip;
  readonly turn: { readonly current: StageTurn };
  /** Height and build. Defaults to the raccoon exactly as it was generated. */
  readonly build?: CharacterBuild;
  /** Called once the model is in, for the character test's read-out. */
  readonly onStats?: ((stats: StageStats) => void) | undefined;
}

/** One raccoon on a transparent canvas, sized by its container. */
export function RaccoonStage({
  characterId,
  animated,
  clip = 'idle',
  turn,
  build = DEFAULT_BUILD,
  onStats,
}: RaccoonStageProps): React.JSX.Element | null {
  const model = getCharacter(characterId).model;
  if (model === null) return null;

  return (
    <Canvas
      camera={{ position: [0, 0.62, 2.35], fov: 32 }}
      dpr={[1, 2]}
      gl={{ antialias: true, alpha: true }}
      frameloop={animated ? 'always' : 'demand'}
      onCreated={({ camera }) => {
        camera.lookAt(0, CHARACTER_HEIGHT_M * 0.46, 0);
      }}
    >
      <hemisphereLight
        args={[LIGHTING.hemisphere.sky, LIGHTING.hemisphere.ground, LIGHTING.hemisphere.intensity]}
      />
      <directionalLight
        position={[2.4, 4.2, 3.2]}
        color={LIGHTING.sun.colour}
        intensity={LIGHTING.sun.intensity}
      />
      <Model
        url={model}
        animated={animated}
        clip={clip}
        turn={turn}
        build={build}
        onStats={onStats}
      />
      <ContactShadows
        position={[0, 0.001, 0]}
        scale={2.2}
        blur={2.4}
        opacity={0.35}
        far={1.4}
        color={LIGHTING.contactShadow.colour}
      />
    </Canvas>
  );
}
