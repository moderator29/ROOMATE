/**
 * The line-up: a dark stage at the mouth of a lit tunnel, and the raccoons
 * walking out of it one at a time, like a team before a televised match.
 *
 * Each star walks out of the glow, stops on his mark under the spot, poses,
 * says his line to the lens, and his card comes up in the lower third. The
 * roster follows in quick cuts. A broadcast bug sits in the corner.
 *
 * Everything is a function of the reel's own clock, stepped by the capture.
 */

import { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { AgXToneMapping, Color, Object3D, PCFShadowMap, type SpotLight } from 'three';
import {
  getCharacter,
  lineupSeconds,
  type CharacterId,
  type LineupDef,
  type LineupEntry,
} from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { ownClock } from './filmClock.ts';
import styles from './lineup.module.css';

/** Where a raccoon stands to be introduced, and where the tunnel starts. */
const MARK_Z = 0.4;
const TUNNEL_Z = -9;
/** Where he comes into the light, inside the tunnel. */
const WALK_FROM = -3.4;
const WALK_SPEED = 1.4;

type Clock = ReturnType<typeof ownClock>;

/** Who is on, and how far into his turn, at a moment of the reel. */
export interface LineupMoment {
  readonly id: CharacterId;
  readonly star: LineupEntry | null;
  /** Seconds into this one's turn. */
  readonly into: number;
  readonly length: number;
}

export function lineupAt(lineup: LineupDef, time: number): LineupMoment | null {
  const starsEnd = lineup.stars.length * lineup.perStar;
  if (time < starsEnd) {
    const index = Math.floor(time / lineup.perStar);
    const star = lineup.stars[index];
    if (star === undefined) return null;
    return { id: star.id, star, into: time - index * lineup.perStar, length: lineup.perStar };
  }
  const index = Math.floor((time - starsEnd) / lineup.perRoster);
  const id = lineup.roster[Math.min(index, lineup.roster.length - 1)];
  if (id === undefined) return null;
  return {
    id,
    star: null,
    into: time - starsEnd - Math.min(index, lineup.roster.length - 1) * lineup.perRoster,
    length: lineup.perRoster,
  };
}

function smooth(k: number): number {
  const c = Math.min(1, Math.max(0, k));
  return c * c * (3 - 2 * c);
}

/** One raccoon's walk out and pose, driven from the reel clock. */
function Walker({
  id,
  lineup,
  clock,
}: {
  readonly id: CharacterId;
  readonly lineup: LineupDef;
  readonly clock: Clock;
}): React.JSX.Element {
  const motion = useRef<Motion>({ x: 0, z: WALK_FROM, facing: 0, speed: 0, action: null });
  const group = useRef<Object3D>(null);
  useFrame(() => {
    const now = lineupAt(lineup, clock.time);
    const on = now !== null && now.id === id;
    if (group.current !== null) group.current.visible = on;
    if (!on) return;
    const m = motion.current;
    if (now.star === null) {
      m.x = 0;
      m.z = MARK_Z;
      m.speed = 0;
      m.facing = 0;
      m.clip = 'hands-hips';
      m.expression = 'smug';
      return;
    }
    const walk = lineup.arrives;
    const k = Math.min(1, now.into / walk);
    m.x = 0;
    m.z = WALK_FROM + (MARK_Z - WALK_FROM) * (1 - Math.pow(1 - k, 1.4));
    m.facing = 0;
    m.speed = k < 1 ? WALK_SPEED : 0;
    m.clip = k < 1 ? null : now.star.pose;
    m.clipFallback = now.star.fallback ?? null;
    m.expression = k < 1 ? 'neutral' : now.star.expression;
  });
  return (
    <group ref={group}>
      <CharacterRig characterId={id} motion={motion} />
    </group>
  );
}

/** The camera: low and wide down the tunnel, pushing in as he lands, close on the line. */
function Lens({ lineup, clock }: { readonly lineup: LineupDef; readonly clock: Clock }): null {
  useFrame(({ camera }, delta) => {
    clock.advance(delta);
    const now = lineupAt(lineup, clock.time);
    if (now === null) return;
    if (now.star === null) {
      /* The roster: a fixed portrait, a little different each cut. */
      const side = lineup.roster.indexOf(now.id) % 2 === 0 ? 1 : -1;
      camera.position.set(0.55 * side, 1.0, MARK_Z + 2.1);
      camera.lookAt(0, 0.78, MARK_Z);
      return;
    }
    const k = smooth((now.into - lineup.arrives + 0.6) / 1.6);
    const drift = now.into * 0.04;
    camera.position.set(0.25 - drift * 0.5, 1.05 - 0.15 * k, MARK_Z + 4.2 - 2.3 * k);
    camera.lookAt(0, 0.95 - 0.18 * k, MARK_Z - 3 * (1 - k));
  });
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
        position={[0.6, 5.2, MARK_Z + 1.6]}
        angle={0.36}
        penumbra={0.75}
        intensity={70}
        decay={1.6}
        color="#fff1dc"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
    </>
  );
}

const WALL = '#1d2026';
const STRIP = new Color('#cfe4ff');

/** The tunnel and the stage it opens onto. */
function Stage(): React.JSX.Element {
  const strips = useMemo(() => Array.from({ length: 7 }, (_, i) => TUNNEL_Z + 0.6 + i * 1.2), []);
  return (
    <group>
      {/* The stage floor: dark, polished, catching the spot. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[30, 30]} />
        <meshStandardMaterial color="#17191d" roughness={0.32} metalness={0.25} />
      </mesh>
      {/* A painted ring round the mark. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, MARK_Z]}>
        <ringGeometry args={[0.72, 0.76, 64]} />
        <meshStandardMaterial color="#d9d4c7" roughness={0.6} />
      </mesh>
      {/* The tunnel: walls, ceiling and the lit strips that lead the eye out. */}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[1.7 * side, 1.5, (TUNNEL_Z - 1.2) / 2]} receiveShadow>
          <boxGeometry args={[0.2, 3, -TUNNEL_Z + 1.2]} />
          <meshStandardMaterial color={WALL} roughness={0.7} />
        </mesh>
      ))}
      <mesh position={[0, 3.05, (TUNNEL_Z - 1.2) / 2]}>
        <boxGeometry args={[3.6, 0.2, -TUNNEL_Z + 1.2]} />
        <meshStandardMaterial color={WALL} roughness={0.8} />
      </mesh>
      {/* The tunnel mouth's frame, the stage wall either side of it. */}
      {[-1, 1].map((side) => (
        <mesh key={`face${String(side)}`} position={[5.2 * side, 2.5, -1.25]}>
          <boxGeometry args={[7, 5, 0.3]} />
          <meshStandardMaterial color="#121418" roughness={0.85} />
        </mesh>
      ))}
      <mesh position={[0, 4.0, -1.25]}>
        <boxGeometry args={[3.6, 2, 0.3]} />
        <meshStandardMaterial color="#121418" roughness={0.85} />
      </mesh>
      {strips.map((z) =>
        [-1, 1].map((side) => (
          <mesh key={`${String(z)}${String(side)}`} position={[1.58 * side, 2.2, z]}>
            <boxGeometry args={[0.04, 0.05, 0.8]} />
            <meshStandardMaterial color="#000000" emissive={STRIP} emissiveIntensity={3} />
          </mesh>
        )),
      )}
      {/* The glow at the far end they walk out of. */}
      <mesh position={[0, 1.5, TUNNEL_Z - 1.1]}>
        <planeGeometry args={[3.4, 3]} />
        <meshStandardMaterial color="#000000" emissive="#e8eefc" emissiveIntensity={2.6} />
      </mesh>
      <pointLight position={[0, 1.6, TUNNEL_Z - 0.4]} intensity={18} distance={9} color="#dfe8ff" />
      {strips.map((z) => (
        <pointLight
          key={`l${String(z)}`}
          position={[0, 2.4, z]}
          intensity={1.6}
          distance={3.4}
          color="#cfe0ff"
        />
      ))}
      {/* Rim lights from the stadium behind the camera. */}
      <directionalLight position={[-4, 3, -3]} intensity={1.4} color="#9fb8ff" />
      <directionalLight position={[4, 2.5, -2]} intensity={1.1} color="#ffcf9e" />
      <ambientLight intensity={0.16} />
    </group>
  );
}

/** The lower third and the corner bug, over the picture. */
function Graphics({
  lineup,
  clock,
}: {
  readonly lineup: LineupDef;
  readonly clock: Clock;
}): React.JSX.Element {
  const [now, setNow] = useState<LineupMoment | null>(null);
  const third = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let frame = 0;
    const loop = (): void => {
      const moment = lineupAt(lineup, clock.time);
      setNow((previous) =>
        previous?.id === moment?.id && previous?.star === moment?.star ? previous : moment,
      );
      if (moment !== null && third.current !== null) {
        const start = moment.star === null ? 0.05 : lineup.arrives + 0.2;
        const k = smooth((moment.into - start) / 0.45);
        const out = smooth((moment.length - moment.into) / 0.35);
        const shown = Math.min(k, out);
        third.current.style.opacity = String(shown);
        third.current.style.transform = `translateX(${String((1 - shown) * -28)}px)`;
        if (said.current !== null) {
          said.current.style.opacity = String(smooth((moment.into - lineup.arrives - 0.7) / 0.4));
        }
      }
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(frame);
    };
  }, [lineup, clock]);
  const character = now === null ? undefined : getCharacter(now.id);
  return (
    <div className={styles.graphics}>
      <div className={styles.bug}>
        <span className={styles.live}>
          <span className={styles.dot} />
          LIVE
        </span>
        <span className={styles.bugText}>{lineup.bug}</span>
      </div>
      {character === undefined ? null : (
        <div ref={third} className={now?.star === null ? styles.thirdSmall : styles.third}>
          <span className={styles.number}>
            {String(lineup.stars.findIndex((s) => s.id === now?.id) + 1 || '')}
          </span>
          <div className={styles.who}>
            <p className={styles.name}>{character.name}</p>
            <p className={styles.tagline}>{character.tagline}</p>
            {now?.star === null || now === null ? null : (
              <p ref={said} className={styles.said}>
                “{now.star.line}”
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function LineupReel({ lineup }: { readonly lineup: LineupDef }): React.JSX.Element {
  const clock = useMemo(() => ownClock(), []);
  useEffect(() => {
    window.__styleFrame = clock;
    return () => {
      delete window.__styleFrame;
    };
  }, [clock]);
  const everyone = useMemo(
    () => [...lineup.stars.map((star) => star.id), ...lineup.roster],
    [lineup],
  );
  return (
    <div className={styles.screen} data-testid="film-lineup" data-seconds={lineupSeconds(lineup)}>
      <Canvas
        shadows={{ enabled: true, type: PCFShadowMap }}
        dpr={1}
        gl={{ antialias: true, toneMapping: AgXToneMapping, toneMappingExposure: 1.05 }}
        camera={{ fov: 38, near: 0.1, far: 60, position: [0, 1.1, 4.6] }}
      >
        <color attach="background" args={['#0b0c0f']} />
        <fog attach="fog" args={['#0b0c0f', 9, 22]} />
        <Lens lineup={lineup} clock={clock} />
        <Stage />
        <Spot />
        <Suspense fallback={null}>
          {everyone.map((id) => (
            <Walker key={id} id={id} lineup={lineup} clock={clock} />
          ))}
          <Ready clock={clock} />
        </Suspense>
      </Canvas>
      <Graphics lineup={lineup} clock={clock} />
    </div>
  );
}

/** Mounted once every rig in the Suspense boundary has its model. */
function Ready({ clock }: { readonly clock: Clock }): null {
  useEffect(() => {
    clock.ready = true;
  }, [clock]);
  return null;
}
