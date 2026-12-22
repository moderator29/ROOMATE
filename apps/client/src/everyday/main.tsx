/**
 * The everyday bench at `/everyday.html` (dev server only, never in a
 * build): one raccoon on a lit floor at a worktop his own height, playing
 * an everyday clip, with a camera that shows paw, thing and face. It is
 * where each action is stepped frame by frame and looked at
 * (`tests/e2e/everyday-strip.spec.ts`).
 *
 * `?who=<character>&clip=<clip>` sets him going; `window.roomateEveryday`
 * lets a test start a clip on its own clock and find his head to aim at.
 */

import { Suspense, useMemo, useRef, useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  NeutralToneMapping,
  PCFShadowMap,
  SkinnedMesh,
  Vector3,
  type Group,
  type Material,
} from 'three';
import { CHARACTERS, isAuthoredClip, type CharacterId } from '@roomate/content';
import '../styles/fonts.css';
import '../styles/tokens.css';
import { CharacterRig } from '../scene/CharacterRig.tsx';
import { PropEnvironment } from '../scene/props/PropEnvironment.tsx';
import type { Motion } from '../scene/motion.ts';

declare global {
  interface Window {
    roomateEveryday?: {
      /** Starts a clip from its first frame. */
      play: (clip: string | null) => void;
      /** Whether he is drawn: a skinned mesh in the scene, opaque. */
      ready: () => boolean;
      /** Where his head, his right paw and the worktop are, metres. */
      find: () => { head: number[]; paw: number[]; top: number };
      /** Moves the camera. */
      look: (from: readonly number[], at: readonly number[], fov?: number) => void;
    };
  }
}

const query = new URLSearchParams(window.location.search);
const who: CharacterId = CHARACTERS.find((c) => c.id === query.get('who'))?.id ?? 'boss';
const first = query.get('clip');

function Bench(): React.JSX.Element {
  const scene = useThree((s) => s.scene);
  const camera = useThree((s) => s.camera);
  const top = useRef<Group>(null);
  const actor = useRef<Group>(null);
  const motion = useMemo<{ current: Motion }>(
    () => ({ current: { x: 0, z: 0, facing: 0, speed: 0, action: null, clip: null } }),
    [],
  );
  const [, redraw] = useState(0);
  const aim = useRef({ from: [1.15, 1.0, 1.7], at: [0, 0.72, 0.1], fov: 24 });

  useEffect(() => {
    /* By the skeleton, not the scene: the joints a skinned mesh is bound to are the ones that move. */
    const bone = (name: string): Vector3 => {
      let found: Vector3 | null = null;
      actor.current?.traverse((child) => {
        if (found !== null || !(child instanceof SkinnedMesh)) return;
        const joint = child.skeleton.bones.find((b) => b.name.endsWith(name));
        if (joint !== undefined) found = joint.getWorldPosition(new Vector3());
      });
      return found ?? new Vector3(0, 0.85, 0);
    };
    window.roomateEveryday = {
      play: (clip) => {
        motion.current.clip = null;
        redraw((n) => n + 1);
        /* A frame with no clip, so the same clip asked for twice starts again. */
        requestAnimationFrame(() => {
          motion.current.clip = clip !== null && isAuthoredClip(clip) ? clip : null;
        });
      },
      ready: () => {
        let drawn = false;
        actor.current?.traverse((child) => {
          if (!(child instanceof SkinnedMesh)) return;
          const materials: readonly Material[] = Array.isArray(child.material)
            ? child.material
            : [child.material];
          if (child.visible && materials.every((m) => m.opacity >= 0.99)) drawn = true;
        });
        return drawn;
      },
      find: () => ({
        head: bone('Head').toArray(),
        paw: bone('RightHand').toArray(),
        top: top.current?.position.y ?? 0,
      }),
      look: (from, at, fov) => {
        aim.current = { from: [...from], at: [...at], fov: fov ?? aim.current.fov };
      },
    };
    if (first !== null) window.roomateEveryday.play(first);
    return () => {
      delete window.roomateEveryday;
    };
  }, [motion]);

  useFrame(() => {
    const { from, at, fov } = aim.current;
    camera.position.set(from[0] ?? 0, from[1] ?? 1, from[2] ?? 2);
    camera.lookAt(at[0] ?? 0, at[1] ?? 0.7, at[2] ?? 0);
    if ('fov' in camera && camera.fov !== fov) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    /* The worktop stands under wherever his things stand: his own reach decides its height. */
    const things = scene.getObjectByName('handheld');
    const slab = top.current;
    if (slab === null || things === undefined) return;
    things.userData['surface'] = true;
    let low = Number.POSITIVE_INFINITY;
    for (const thing of things.children) {
      if (thing.visible && thing.userData['standing'] === true)
        low = Math.min(low, thing.position.y);
    }
    if (Number.isFinite(low) && slab.userData['set'] !== true) {
      slab.position.y = low;
      slab.userData['set'] = true;
      slab.visible = true;
    }
  });

  return (
    <>
      <hemisphereLight args={['#fff6ea', '#a58f80', 1.15]} />
      <directionalLight
        position={[2.5, 4.5, 4]}
        color="#fff0da"
        intensity={2.1}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-2}
        shadow-camera-right={2}
        shadow-camera-top={2}
        shadow-camera-bottom={-2}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3, 2, -3]} color="#c9dcff" intensity={1.2} />
      <PropEnvironment />
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[12, 12]} />
        <meshStandardMaterial color="#d9d2c3" roughness={0.9} />
      </mesh>
      {/* A worktop built for a raccoon, a cupboard under it, and a wall behind him. */}
      <group ref={top} position={[0, 0.5, 0.52]} visible={false}>
        <mesh position-y={-0.02} castShadow receiveShadow>
          <boxGeometry args={[1.3, 0.04, 0.5]} />
          <meshStandardMaterial color="#b98a5a" roughness={0.55} />
        </mesh>
        <mesh position={[0, -0.54, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.24, 1, 0.44]} />
          <meshStandardMaterial color="#2f5148" roughness={0.6} />
        </mesh>
      </group>
      <mesh position={[0, 1.5, -1.1]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial color="#8fa79b" roughness={0.95} />
      </mesh>
      <group ref={actor}>
        <Suspense fallback={null}>
          <CharacterRig characterId={who} motion={motion} framed />
        </Suspense>
      </group>
    </>
  );
}

const host = document.getElementById('root');
if (host !== null) {
  createRoot(host).render(
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        dpr={1}
        shadows={{ type: PCFShadowMap }}
        gl={{ antialias: true, toneMapping: NeutralToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 24, near: 0.05, far: 40, position: [1.15, 1.0, 1.7] }}
      >
        <color attach="background" args={['#e9e4d8']} />
        <Bench />
      </Canvas>
    </div>,
  );
}
