/**
 * The raccoon in front of the hero: the Freeloader, out on Late Lane with
 * nowhere to be. He checks his phone, looks round to see who saw, waves at
 * the camera, does a small dance about it and goes back to the phone, on a
 * loop that crossfades between the model's own clips so it never snaps.
 *
 * Seated the way the title's cast is (`welcome/scene/Cast.tsx`): measured
 * over the first frames and hidden until then, so he never pops in at the
 * wrong size. A soft shadow under his feet ties him to the pavement.
 */

import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useAnimations, useGLTF } from '@react-three/drei';
import { CanvasTexture, type Group, type Mesh } from 'three';
import { clone as cloneSkeleton } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { getCharacter, type CharacterId } from '@roomate/content';
import {
  CHARACTER_HEIGHT_M,
  applyNormalisation,
  measureNormalisation,
  type Normalisation,
} from '../../scene/normaliseCharacter.ts';
import { tuneCharacterMaterials } from '../../scene/studio/characterMaterial.ts';

const SEAT_AFTER = 3;
const SEAT_OVER = 10;
/** Seconds the clips take to blend into one another. */
const BLEND = 0.45;

/** The loop: which clip, for how many seconds. */
const BEATS: readonly { readonly clip: string; readonly seconds: number }[] = [
  { clip: 'phone', seconds: 5.5 },
  { clip: 'look-around', seconds: 3.2 },
  { clip: 'wave', seconds: 2.8 },
  { clip: 'dance', seconds: 4.2 },
  { clip: 'idle', seconds: 1.6 },
];

/** A soft round shadow, drawn once: darker in the middle, gone at the edge. */
function shadowTexture(): CanvasTexture {
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const paint = canvas.getContext('2d');
  if (paint !== null) {
    const fall = paint.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
    fall.addColorStop(0, 'rgba(0,0,0,0.62)');
    fall.addColorStop(0.55, 'rgba(0,0,0,0.3)');
    fall.addColorStop(1, 'rgba(0,0,0,0)');
    paint.fillStyle = fall;
    paint.fillRect(0, 0, size, size);
  }
  return new CanvasTexture(canvas);
}

export interface HeroRaccoonProps {
  readonly characterId: CharacterId;
  readonly position: readonly [number, number, number];
  /** Radians round the vertical, 0 facing +Z. */
  readonly turn: number;
}

export function HeroRaccoon({ characterId, position, turn }: HeroRaccoonProps): React.JSX.Element {
  const url = getCharacter(characterId).model ?? '';
  const wrapper = useRef<Group>(null);
  const ground = useRef<Mesh>(null);
  const gltf = useGLTF(url);
  const scene = useMemo(() => cloneSkeleton(gltf.scene), [gltf.scene]);
  const { actions } = useAnimations(gltf.animations, wrapper);
  const renderer = useThree((state) => state.gl);
  const frames = useRef(0);
  const tallest = useRef<Normalisation | null>(null);
  const seated = useRef(false);
  const beat = useRef({ index: 0, left: BEATS[0]?.seconds ?? 1 });
  const shadow = useMemo(shadowTexture, []);

  useEffect(() => {
    tuneCharacterMaterials(scene, renderer, characterId);
  }, [scene, renderer, characterId]);

  useEffect(() => {
    const first = actions[BEATS[0]?.clip ?? 'idle'];
    first?.reset().play();
    return () => {
      for (const action of Object.values(actions)) action?.stop();
    };
  }, [actions]);

  useEffect(
    () => () => {
      shadow.dispose();
    },
    [shadow],
  );

  useFrame((_, delta) => {
    const group = wrapper.current;
    if (group === null) return;
    if (!seated.current) {
      frames.current += 1;
      group.visible = false;
      if (frames.current < SEAT_AFTER) return;
      const n = measureNormalisation(group, CHARACTER_HEIGHT_M);
      if (
        n.posed &&
        (tallest.current === null || n.measuredHeight > tallest.current.measuredHeight)
      )
        tallest.current = n;
      if (frames.current >= SEAT_OVER) {
        applyNormalisation(group, tallest.current ?? n);
        seated.current = true;
        group.visible = true;
        if (ground.current !== null) ground.current.visible = true;
      }
      return;
    }
    const now = beat.current;
    now.left -= delta;
    if (now.left > 0) return;
    const from = actions[BEATS[now.index]?.clip ?? 'idle'];
    now.index = (now.index + 1) % BEATS.length;
    const next = BEATS[now.index];
    if (next === undefined) return;
    now.left = next.seconds;
    const to = actions[next.clip];
    if (to === undefined || to === null) return;
    to.reset().play();
    if (from !== undefined && from !== null && from !== to) to.crossFadeFrom(from, BLEND, true);
  });

  return (
    <group position={[position[0], position[1], position[2]]} rotation-y={turn}>
      <group ref={wrapper} visible={false}>
        <primitive object={scene} />
      </group>
      <mesh
        ref={ground}
        visible={false}
        rotation-x={-Math.PI / 2}
        position={[0, 0.02, 0]}
        renderOrder={1}
      >
        <planeGeometry args={[1.1, 0.8]} />
        <meshBasicMaterial map={shadow} transparent depthWrite={false} />
      </mesh>
    </group>
  );
}
