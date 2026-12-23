/**
 * The line-up, like a team walking out before a televised match: a lit
 * tunnel, a spot on the mark, the floodlights and the flashes of the
 * stands. Each of the five walks out, lands his move on the mark, and says
 * his line to a close-up while his stat card comes up (the overlays). The
 * last one trips on the way out. Then the rest of the cast in quick cuts,
 * and the five together.
 *
 * Everything is a function of the film's frame: the walks, the lens, the
 * flashes. The raccoons are the game's own rigs with their own clips and
 * faces, and their mouths move with their voiced takes.
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AgXToneMapping,
  Color,
  MathUtils,
  Object3D,
  PCFShadowMap,
  PerspectiveCamera,
  type PointLight,
  type SpotLight,
} from 'three';
import {
  MEET_ROSTER,
  MEET_STARS,
  ROSTER_CUT,
  STAR_ARRIVES,
  TRIP_AT,
  TRIP_UP,
  meetSet,
  starStarts,
  type CharacterId,
  type MeetStar,
} from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import { ModelBoundary, ShownAtOnce } from '../../scene/ModelBoundary.tsx';
import type { Motion } from '../../scene/motion.ts';
import { filmSeconds, smooth } from '../clock.ts';
import { waitFor } from '../loading.ts';
import { talkAt, useFilmLips } from '../lips.ts';

const SET = meetSet('lineup');
const STARTS = starStarts();
const STARS_END =
  (STARTS[STARTS.length - 1] ?? 0) + (MEET_STARS[MEET_STARS.length - 1]?.seconds ?? 0);
const ROSTER_END = STARS_END + MEET_ROSTER.length * ROSTER_CUT;

/** Where a raccoon stands to be introduced, and where the walk out starts. */
const MARK_Z = 0.4;
const WALK_FROM = -2.6;
const TUNNEL_Z = -10;
/** Where the five stand for the team shot, left to right. */
const TEAM_X = [-1.5, -0.75, 0, 0.75, 1.5] as const;

/** Who is on, and how far into his turn, at a moment of the set. */
interface Moment {
  readonly kind: 'star' | 'roster' | 'team';
  readonly index: number;
  readonly into: number;
}

function momentAt(s: number): Moment {
  for (let i = 0; i < MEET_STARS.length; i += 1) {
    const from = STARTS[i] ?? 0;
    const star = MEET_STARS[i];
    if (star !== undefined && s >= from && s < from + star.seconds) {
      return { kind: 'star', index: i, into: s - from };
    }
  }
  if (s < (STARTS[0] ?? 0)) return { kind: 'star', index: 0, into: s - (STARTS[0] ?? 0) };
  if (s < ROSTER_END) {
    const index = Math.min(MEET_ROSTER.length - 1, Math.floor((s - STARS_END) / ROSTER_CUT));
    return { kind: 'roster', index, into: s - STARS_END - index * ROSTER_CUT };
  }
  return { kind: 'team', index: 0, into: s - ROSTER_END };
}

function local(): number {
  return filmSeconds() - SET.from;
}

/** His walk out: an even pace, then planted on the mark. */
function walkOut(m: Motion, star: MeetStar, into: number): void {
  const walkTime = STAR_ARRIVES;
  const speed = (MARK_Z - WALK_FROM) / walkTime;
  m.x = 0;
  m.facing = 0;
  if (star.trips === true) {
    /* Down on his face a metre and a half out, up again, then the last steps. */
    if (into < TRIP_AT) {
      m.z = WALK_FROM + speed * Math.max(0, into);
      m.speed = speed;
      m.clip = null;
    } else if (into < TRIP_UP) {
      m.z = WALK_FROM + speed * TRIP_AT;
      m.speed = 0;
      m.clip = 'slip-fall';
    } else {
      const k = Math.min(1, (into - TRIP_UP) / 0.7);
      const z0 = WALK_FROM + speed * TRIP_AT;
      m.z = z0 + (MARK_Z - z0) * k;
      m.speed = k < 1 ? (MARK_Z - z0) / 0.7 : 0;
      m.clip = k < 1 ? null : star.pose;
    }
    m.expression =
      into < TRIP_AT ? 'happy' : into < TRIP_UP + 0.7 ? 'embarrassed' : star.expression;
    return;
  }
  const t = Math.min(Math.max(0, into), walkTime);
  m.z = WALK_FROM + speed * t;
  m.speed = into < walkTime ? speed : 0;
  m.clip = into < walkTime ? null : star.pose;
  m.expression = into < walkTime ? 'neutral' : star.expression;
}

/** Sat down after the trip the Boss's short legs are under the floor: how far up they need him, metres. */
const SAT_UP = 0.17;
function satUp({ kind, index, into }: Moment): number {
  if (kind !== 'star' || MEET_STARS[index]?.trips !== true) return 0;
  return (
    SAT_UP *
    smooth(into, TRIP_AT + 0.3, TRIP_AT + 0.6) *
    (1 - smooth(into, TRIP_UP - 0.15, TRIP_UP))
  );
}

/** One raccoon, on only while he is the one on stage (or in the team shot). */
function Walker({
  id,
  lips,
}: {
  readonly id: CharacterId;
  readonly lips: ReturnType<typeof useFilmLips>;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: WALK_FROM, facing: 0, speed: 0, action: null });
  const group = useRef<Object3D>(null);
  const starIndex = MEET_STARS.findIndex((star) => star.id === id);
  const rosterIndex = (MEET_ROSTER as readonly string[]).indexOf(id);
  useFrame(() => {
    const s = local();
    const now = momentAt(s);
    const m = motion.current;
    let on = false;
    if (now.kind === 'star' && now.index === starIndex) {
      const star = MEET_STARS[starIndex];
      if (star !== undefined) walkOut(m, star, now.into);
      on = true;
    } else if (now.kind === 'roster' && now.index === rosterIndex) {
      m.x = 0;
      m.z = MARK_Z;
      m.facing = (rosterIndex % 2 === 0 ? 1 : -1) * 0.25;
      m.speed = 0;
      m.clip = rosterIndex % 2 === 0 ? 'hands-hips' : 'pose-arms-folded';
      m.expression = 'smug';
      on = true;
    } else if (now.kind === 'team' && starIndex >= 0) {
      m.x = TEAM_X[starIndex] ?? 0;
      m.z = MARK_Z;
      m.facing = 0;
      m.speed = 0;
      m.clip = starIndex === 2 ? 'pose-flex' : starIndex === 4 ? 'cheer' : 'pose-arms-folded';
      m.expression = 'happy';
      on = true;
    }
    m.talk = on ? talkAt(lips, id, filmSeconds()) : 0;
    if (group.current === null) return;
    group.current.visible = on;
    group.current.position.y = on ? satUp(now) : 0;
  });
  return (
    <group ref={group}>
      <CharacterRig characterId={id} motion={motion} />
    </group>
  );
}

/** The lens: walking backwards in front of him, low; then close on the line. */
function Lens(): null {
  useFrame(({ camera }) => {
    const s = local();
    const now = momentAt(s);
    let fov = 36;
    if (now.kind === 'star') {
      const star = MEET_STARS[now.index];
      const into = now.into;
      const tripper = star?.trips === true;
      const arrive = tripper ? TRIP_UP + 0.7 : STAR_ARRIVES;
      if (tripper && into >= TRIP_AT - 0.2 && into < arrive) {
        /* The trip, wide and still: let it play. */
        camera.position.set(1.32, 0.85, 1.35);
        camera.lookAt(0, 0.5, -0.65);
        fov = 44;
      } else if (into < arrive) {
        /* Backing away in front of him as he walks, the tunnel behind. */
        const z = Math.min(
          MARK_Z,
          WALK_FROM + ((MARK_Z - WALK_FROM) / STAR_ARRIVES) * Math.max(0, into),
        );
        camera.position.set(0.35, 0.75, z + 3.0);
        camera.lookAt(0.05, 0.85, z - 0.6);
        fov = 38;
      } else {
        /* Landed: a push from mid to close, his face on the right third. */
        const k = smooth(into, arrive, arrive + 1.4);
        const dist = MathUtils.lerp(3.1, 2.05, k);
        const height = MathUtils.lerp(1.0, 1.12, k);
        camera.position.set(-0.55 + 0.2 * k, height, MARK_Z + dist);
        camera.lookAt(-0.2 + 0.05 * k, MathUtils.lerp(0.8, 1.0, k), MARK_Z);
        fov = MathUtils.lerp(36, 30, k);
      }
    } else if (now.kind === 'roster') {
      const side = now.index % 2 === 0 ? 1 : -1;
      const drift = now.into * 0.08;
      camera.position.set(0.5 * side - drift * side, 1.0, MARK_Z + 2.4);
      camera.lookAt(0.1 * side, 0.85, MARK_Z);
      fov = 34;
    } else {
      /* The five together: a slow crane up and back. */
      const k = smooth(now.into, 0, 2.3);
      camera.position.set(0, MathUtils.lerp(0.7, 1.25, k), MARK_Z + MathUtils.lerp(3.6, 4.4, k));
      camera.lookAt(0, 0.62, MARK_Z - 0.2);
      fov = 40;
    }
    if (camera instanceof PerspectiveCamera && Math.abs(camera.fov - fov) > 1e-4) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  }, -1);
  return null;
}

/** The spot over the mark, aimed at it. */
function Spot(): React.JSX.Element {
  const light = useRef<SpotLight>(null);
  const target = useMemo(() => {
    const object = new Object3D();
    object.position.set(0, 0, MARK_Z);
    return object;
  }, []);
  useEffect(() => {
    if (light.current !== null) light.current.target = target;
  }, [target]);
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={light}
        position={[0.4, 5.6, MARK_Z + 1.8]}
        angle={0.42}
        penumbra={0.8}
        intensity={80}
        decay={1.6}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
    </>
  );
}

/** Seeded flash moments in the stands: a press photographer's pop now and then. */
const FLASHES: readonly { readonly t: number; readonly x: number; readonly y: number }[] =
  Array.from({ length: 40 }, (_, i) => ({
    t: 0.9 + i * 0.97 + ((i * 37) % 11) * 0.05,
    x: (((i * 53) % 17) - 8) * 1.1,
    y: 1.2 + ((i * 29) % 5) * 0.5,
  }));

function Flashes(): React.JSX.Element {
  const light = useRef<PointLight>(null);
  useFrame(() => {
    const s = local();
    const pop = FLASHES.find((f) => s >= f.t && s < f.t + 0.1);
    if (light.current === null) return;
    light.current.intensity = pop === undefined ? 0 : 9 * (1 - (s - pop.t) / 0.1);
    if (pop !== undefined) light.current.position.set(pop.x, pop.y, MARK_Z + 5);
  });
  return <pointLight ref={light} intensity={0} distance={14} color="#ffffff" />;
}

const CONCRETE = '#2a2d33';
const STRIP = new Color('#cfe4ff');

/** The tunnel: ribbed walls, a lit ceiling run, the mouth onto the pitch. */
function Stage(): React.JSX.Element {
  const ribs = useMemo(() => Array.from({ length: 9 }, (_, i) => TUNNEL_Z + 0.4 + i * 1.15), []);
  const floods = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => ({
        x: (i - 10.5) * 1.6,
        y: 6.5 + (i % 3) * 0.6,
      })),
    [],
  );
  return (
    <group>
      {/* The pitch-side floor: dark rubber with a sheen that catches the spot. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[40, 40]} />
        <meshStandardMaterial color="#15171b" roughness={0.28} metalness={0.3} />
      </mesh>
      {/* The tunnel's own floor, a runner of warm grey. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, (TUNNEL_Z - 1) / 2]} receiveShadow>
        <planeGeometry args={[2.6, -TUNNEL_Z + 1]} />
        <meshStandardMaterial color="#3a3a3c" roughness={0.6} />
      </mesh>
      {/* The mark: a gold ring and its glow. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, MARK_Z]}>
        <ringGeometry args={[0.62, 0.66, 72]} />
        <meshStandardMaterial color="#000000" emissive="#f5b427" emissiveIntensity={1.6} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[1.55 * side, 1.45, (TUNNEL_Z - 1) / 2]} receiveShadow>
          <boxGeometry args={[0.16, 2.9, -TUNNEL_Z + 1]} />
          <meshStandardMaterial color={CONCRETE} roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 2.95, (TUNNEL_Z - 1) / 2]}>
        <boxGeometry args={[3.26, 0.16, -TUNNEL_Z + 1]} />
        <meshStandardMaterial color={CONCRETE} roughness={0.9} />
      </mesh>
      {ribs.map((z) => (
        <group key={z} position={[0, 0, z]}>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[1.42 * side, 1.45, 0]}>
              <boxGeometry args={[0.12, 2.9, 0.14]} />
              <meshStandardMaterial color="#33363d" roughness={0.8} />
            </mesh>
          ))}
          <mesh position={[0, 2.82, 0]}>
            <boxGeometry args={[2.96, 0.12, 0.14]} />
            <meshStandardMaterial color="#33363d" roughness={0.8} />
          </mesh>
          <mesh position={[0, 2.84, 0.55]}>
            <boxGeometry args={[0.9, 0.03, 0.12]} />
            <meshStandardMaterial color="#000000" emissive={STRIP} emissiveIntensity={3.2} />
          </mesh>
          <pointLight position={[0, 2.5, 0.55]} intensity={1.5} distance={3.2} color="#d8e6ff" />
        </group>
      ))}
      {/* The mouth: the stand wall either side, a gold band over the opening. */}
      {[-1, 1].map((side) => (
        <mesh key={`face${String(side)}`} position={[5.1 * side, 2.6, -0.95]}>
          <boxGeometry args={[7, 5.2, 0.3]} />
          <meshStandardMaterial color="#111317" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 4.1, -0.95]}>
        <boxGeometry args={[3.2, 2.4, 0.3]} />
        <meshStandardMaterial color="#111317" roughness={0.85} />
      </mesh>
      <mesh position={[0, 3.02, -0.78]}>
        <boxGeometry args={[3.2, 0.08, 0.04]} />
        <meshStandardMaterial color="#000000" emissive="#f5b427" emissiveIntensity={2.2} />
      </mesh>
      {/* The glow at the far end they walk out of. */}
      <mesh position={[0, 1.5, TUNNEL_Z - 0.4]}>
        <planeGeometry args={[3.2, 3]} />
        <meshStandardMaterial color="#000000" emissive="#e8eefc" emissiveIntensity={2.4} />
      </mesh>
      <pointLight position={[0, 1.6, TUNNEL_Z + 0.4]} intensity={16} distance={9} color="#dfe8ff" />
      {/* The floodlight towers over the stands, far behind the lens. */}
      {floods.map((f) => (
        <mesh key={f.x} position={[f.x, f.y, 14]}>
          <circleGeometry args={[0.22, 16]} />
          <meshBasicMaterial color="#fff6e2" />
        </mesh>
      ))}
      {/* Rim lights from the stands behind the camera. */}
      <directionalLight position={[-4, 3, 6]} intensity={0.9} color="#9fb8ff" />
      <directionalLight position={[4, 2.5, 5]} intensity={0.8} color="#ffcf9e" />
      <directionalLight position={[0, 3, -6]} intensity={1.1} color="#b8cbff" />
      <ambientLight intensity={0.14} />
    </group>
  );
}

/** Ready once every rig is in: the render waits on it. */
function Ready({ onReady }: { readonly onReady: () => void }): null {
  useEffect(() => {
    onReady();
  }, [onReady]);
  return null;
}

export function LineupSet(): React.JSX.Element {
  const lips = useFilmLips();
  const ready = useRef(false);
  useEffect(() => waitFor(() => !ready.current), []);
  const everyone = useMemo<readonly CharacterId[]>(
    () => [...MEET_STARS.map((star) => star.id), ...MEET_ROSTER],
    [],
  );
  return (
    <div style={{ position: 'absolute', inset: 0, background: '#0b0c0f' }}>
      <Canvas
        shadows={{ enabled: true, type: PCFShadowMap }}
        dpr={typeof window === 'undefined' ? 1 : window.devicePixelRatio}
        gl={{
          antialias: true,
          preserveDrawingBuffer: true,
          toneMapping: AgXToneMapping,
          toneMappingExposure: 1.08,
        }}
        camera={{ fov: 36, near: 0.05, far: 80, position: [0, 1, 4] }}
      >
        <color attach="background" args={['#0b0c0f']} />
        <fog attach="fog" args={['#0b0c0f', 10, 26]} />
        <Lens />
        <Stage />
        <Spot />
        <Flashes />
        <ShownAtOnce value>
          <ModelBoundary name="line-up cast">
            <Suspense fallback={null}>
              {everyone.map((id) => (
                <Walker key={id} id={id} lips={lips} />
              ))}
              <Ready
                onReady={() => {
                  ready.current = true;
                }}
              />
            </Suspense>
          </ModelBoundary>
        </ShownAtOnce>
      </Canvas>
    </div>
  );
}
