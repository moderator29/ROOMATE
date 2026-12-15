/**
 * Dev only: the characters showcase, `?showcase[&step]`. Four raccoons in a
 * plain, warmly lit room run a thirty-second script of faces, comedy clips
 * and duets, with the camera cut and moved to the script. With `&step` the
 * page's clock is `window.roomateStep(seconds)`, so the capture in
 * `docs/screens/style-frames/characters.mp4` is the same every time.
 *
 * Everything here drives the same `Motion` refs, `expression`, `clip` and
 * `DuetStage` the game uses: nothing is staged that the game cannot do.
 */

import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Vector3 } from 'three';
import { Stepper } from './Stepper.tsx';
import { CharacterRig, type Motion } from '../scene/CharacterRig.tsx';
import { CHARACTER_HEIGHT_M } from '../scene/normaliseCharacter.ts';
import {
  CAST,
  WHO,
  newDuets,
  runShowcase,
  type Cast,
  type Duets,
  type Who,
} from './showcaseScript.ts';

const H = CHARACTER_HEIGHT_M;

interface Shot {
  readonly from: number;
  readonly to: number;
  readonly eye: readonly [readonly [number, number, number], readonly [number, number, number]];
  readonly look: readonly [readonly [number, number, number], readonly [number, number, number]];
}

const SHOTS: readonly Shot[] = [
  {
    from: 0,
    to: 7,
    eye: [
      [0, H * 0.9, 3.3],
      [0, H * 0.86, 2.75],
    ],
    look: [
      [0, H * 0.74, 0.6],
      [0, H * 0.74, 0.6],
    ],
  },
  {
    from: 7,
    to: 17,
    eye: [
      [-1.05, H * 1.0, 1.75],
      [-1.25, H * 0.94, 1.15],
    ],
    look: [
      [-1.75, H * 0.55, -1.7],
      [-1.75, H * 0.6, -1.7],
    ],
  },
  {
    from: 17,
    to: 22.4,
    eye: [
      [0.2, H * 1.25, 3.5],
      [0.1, H * 1.15, 3.1],
    ],
    look: [
      [0.1, H * 0.4, -0.2],
      [0.1, H * 0.4, -0.2],
    ],
  },
  {
    from: 22.4,
    to: 26.6,
    eye: [
      [-0.2, H * 1.05, 2.7],
      [0.1, H * 1.0, 2.4],
    ],
    look: [
      [-0.1, H * 0.6, 0.1],
      [-0.1, H * 0.6, 0.1],
    ],
  },
  {
    from: 26.6,
    to: 31,
    eye: [
      [0.3, H * 1.15, 3.4],
      [0.2, H * 1.0, 2.6],
    ],
    look: [
      [0.2, H * 0.6, -0.3],
      [0.2, H * 0.6, -0.3],
    ],
  },
];

function ease(t: number): number {
  const c = Math.min(1, Math.max(0, t));
  return c * c * (3 - 2 * c);
}

function Director({ cast }: { readonly cast: Cast }): null {
  const clock = useRef(0);
  const started = useRef(new Set<string>());
  const duets = useMemo<Duets>(newDuets, []);
  const camera = useThree((state) => state.camera);
  const eye = useMemo(() => new Vector3(), []);
  const look = useMemo(() => new Vector3(), []);
  useFrame((_, delta) => {
    clock.current += Math.min(delta, 0.1);
    const t = clock.current;
    runShowcase(t, delta, cast, duets, started.current);
    const shot = SHOTS.find((s) => t >= s.from && t < s.to) ?? SHOTS[SHOTS.length - 1];
    if (shot === undefined) return;
    const u = ease((t - shot.from) / (shot.to - shot.from));
    eye.set(...shot.eye[0]).lerp(new Vector3(...shot.eye[1]), u);
    look.set(...shot.look[0]).lerp(new Vector3(...shot.look[1]), u);
    camera.position.copy(eye);
    camera.lookAt(look);
  }, -2);
  return null;
}

/** A plain room: warm boards, cream walls, a counter, a fridge, a sofa, a rug. */
function Room(): React.JSX.Element {
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[14, 10]} />
        <meshStandardMaterial color="#b98e66" roughness={0.72} />
      </mesh>
      <mesh position={[0, 1.6, -3]} receiveShadow>
        <planeGeometry args={[14, 3.2]} />
        <meshStandardMaterial color="#efe1c9" roughness={0.9} />
      </mesh>
      <mesh position={[-4.2, 1.6, 0]} rotation-y={Math.PI / 2} receiveShadow>
        <planeGeometry args={[10, 3.2]} />
        <meshStandardMaterial color="#6d5480" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.06, -2.96]}>
        <boxGeometry args={[14, 0.12, 0.04]} />
        <meshStandardMaterial color="#f7efe2" roughness={0.6} />
      </mesh>
      {/* Kitchen: a run of counter and a tall fridge with its light on. */}
      <mesh position={[-1.2, 0.45, -2.62]} castShadow receiveShadow>
        <boxGeometry args={[2.4, 0.9, 0.62]} />
        <meshStandardMaterial color="#d9c6aa" roughness={0.7} />
      </mesh>
      <mesh position={[-1.2, 0.92, -2.6]} castShadow receiveShadow>
        <boxGeometry args={[2.46, 0.05, 0.68]} />
        <meshStandardMaterial color="#f4efe6" roughness={0.35} />
      </mesh>
      <mesh position={[-3.2, 0.95, -2.55]} castShadow receiveShadow>
        <boxGeometry args={[0.85, 1.9, 0.75]} />
        <meshStandardMaterial color="#e8ebec" roughness={0.4} />
      </mesh>
      <pointLight position={[-3.0, 1.1, -2.0]} color="#fff1c8" intensity={2.4} distance={3.2} />
      {/* Living side: a sofa and a round rug. */}
      <group position={[2.6, 0, -2.4]}>
        <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[2.2, 0.5, 0.9]} />
          <meshStandardMaterial color="#7a5a8c" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0.62, -0.36]} castShadow>
          <boxGeometry args={[2.2, 0.7, 0.22]} />
          <meshStandardMaterial color="#6e4f80" roughness={0.85} />
        </mesh>
      </group>
      <mesh position={[0.2, 0.005, 0]} rotation-x={-Math.PI / 2} receiveShadow>
        <circleGeometry args={[1.9, 48]} />
        <meshStandardMaterial color="#d9b25f" roughness={0.95} />
      </mesh>
      <mesh position={[2.9, 1.7, -2.98]}>
        <planeGeometry args={[1.1, 0.8]} />
        <meshStandardMaterial color="#f3c86a" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Lights(): React.JSX.Element {
  return (
    <>
      <hemisphereLight args={['#fff4e2', '#8a6a52', 1.1]} />
      <directionalLight
        position={[2.5, 4.5, 3.5]}
        color="#ffe7c4"
        intensity={2.2}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-5}
        shadow-camera-right={5}
        shadow-camera-top={5}
        shadow-camera-bottom={-5}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight position={[-3, 2.5, -2]} color="#b7c4ff" intensity={0.6} />
      <pointLight position={[1.5, 2.4, 1.5]} color="#ffd9a6" intensity={3} distance={7} />
    </>
  );
}

export function Showcase({ query }: { readonly query: URLSearchParams }): React.JSX.Element {
  const stepped = query.has('step');
  const cast = useMemo<Cast>(() => {
    const motion = (x: number): Motion => ({ x, z: 0, facing: 0, speed: 0, action: null });
    return { a: motion(-0.6), b: motion(0.6), c: motion(0), d: motion(3) };
  }, []);
  const refs = useMemo(
    () =>
      Object.fromEntries(WHO.map((who) => [who, { current: cast[who] }])) as Record<
        Who,
        { current: Motion }
      >,
    [cast],
  );
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#1c1424' }}>
      <Canvas
        camera={{ fov: 34, near: 0.05, far: 60 }}
        dpr={[1, 2]}
        shadows="percentage"
        frameloop={stepped ? 'never' : 'always'}
      >
        <color attach="background" args={['#efe1c9']} />
        <Lights />
        <Room />
        <Director cast={cast} />
        {stepped ? <Stepper /> : null}
        <Suspense fallback={null}>
          {WHO.map((who) => (
            <CharacterRig key={who} characterId={CAST[who]} motion={refs[who]} />
          ))}
        </Suspense>
      </Canvas>
    </div>
  );
}
