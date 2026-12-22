/**
 * The live world behind the front door (WELCOME-V2.md §2.2): the seafront at
 * golden hour from Lane 39 (sky, sea, the shore, the crossing and the tram,
 * the cast on the pavement) with the city standing on the headland across
 * the bay. The camera sways slowly. It renders behind every beat of the
 * front door and never reloads between them.
 *
 * Budget: pixel ratio capped at 1.5, one shadow-casting sun, the city is one
 * instanced mesh. It stops drawing while the tab is hidden.
 */

import { Component, Suspense, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Color, NeutralToneMapping, PCFShadowMap, PerspectiveCamera, Vector3 } from 'three';
import { LetGoOfCanvas } from '../perf/LetGoOfCanvas.tsx';
import { FRONT_DOOR, SEAFRONT_COLOURS as C, type CharacterId } from '@roomate/content';
import { useIsUpright } from '../ui/index.ts';
import { Skyline } from '../world/Skyline.tsx';
import { Cast } from './scene/Cast.tsx';
import { Railway } from './scene/Railway.tsx';
import { SHORE_Z, Shore } from './scene/Shore.tsx';
import { StandInSea, StandInSky, SUN_DIRECTION } from './scene/SkySea.tsx';

/** Where the camera stands and what it looks at: down the road to the sea. */
const EYE = new Vector3(1.4, 1.75, 14.5);
const AIM = new Vector3(0.9, 1.45, -10);

const FOV = 38;

/**
 * Held upright the window is a third as wide, and the shot above is a strip
 * of road with nobody on it. This one steps up on the pavement with the cast
 * and looks past them to the sun, with their feet clear of the keys along
 * the bottom.
 */
const UPRIGHT_EYE = new Vector3(5.2, 1.45, 14);
const UPRIGHT_AIM = new Vector3(4.4, 0.42, 0);
const UPRIGHT_FOV = 52;

/** The city across the bay: a small ring of towers on a headland. */
const CITY_AT: readonly [number, number, number] = [185, 0, -300];
/** Nearer the sun upright, so the city is in the shot. */
const CITY_AT_UPRIGHT: readonly [number, number, number] = [78, 0, -330];
const CITY_SCALE = 0.42;
const CITY_BOUNDS = { minX: -14, maxX: 14, minZ: -14, maxZ: 14 } as const;
const CITY_HAZE = new Color(C.seaHorizon);
/** Golden hour: a few panes already lit. */
const CITY_NIGHT = 0.25;

interface DriftProps {
  readonly eye: Vector3;
  readonly aim: Vector3;
  readonly fov: number;
}

function Drift({ eye, aim, fov }: DriftProps): null {
  const camera = useThree((s) => s.camera);
  /* Turning the phone changes the lens as well as the place it stands. */
  useEffect(() => {
    if (!(camera instanceof PerspectiveCamera)) return;
    camera.fov = fov;
    camera.updateProjectionMatrix();
  }, [camera, fov]);
  useFrame((state) => {
    const phase = (state.clock.elapsedTime / FRONT_DOOR.driftSeconds) * Math.PI * 2;
    camera.position.set(
      eye.x + Math.sin(phase) * FRONT_DOOR.driftMetres,
      eye.y + Math.sin(phase * 2) * 0.06,
      eye.z,
    );
    camera.lookAt(aim);
  });
  return null;
}

/** Out by the sea with no sky picture, the cast are lit from all round by this many rooms' worth. */
const OUT_HERE = 3;

function Light(): React.JSX.Element {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    scene.environmentIntensity = OUT_HERE;
  }, [scene]);
  const sun = useMemo(() => SUN_DIRECTION.clone().multiplyScalar(60), []);
  return (
    <>
      <hemisphereLight args={[C.skyLight, C.groundBounce, 0.95]} />
      {/* The low sun behind the cast, over the sea: the rim and the long shadows. */}
      <directionalLight
        position={[sun.x, Math.max(sun.y, 6), sun.z]}
        color={C.sunLight}
        intensity={2.4}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={10}
        shadow-camera-bottom={-6}
      />
      {/* The town behind the camera, high to one side, so faces read against the sun. */}
      <directionalLight position={[10, 9, 22]} color={C.townLight} intensity={2.3} />
    </>
  );
}

function City({ upright }: { readonly upright: boolean }): React.JSX.Element {
  const at = upright ? CITY_AT_UPRIGHT : CITY_AT;
  return (
    <group position={[at[0], at[1], at[2]]}>
      <mesh position={[0, -0.6, 0]} receiveShadow>
        <cylinderGeometry args={[118, 126, 1.4, 40]} />
        <meshStandardMaterial color={C.island} roughness={0.95} />
      </mesh>
      <group scale={CITY_SCALE}>
        <Skyline bounds={CITY_BOUNDS} haze={CITY_HAZE} night={CITY_NIGHT} />
      </group>
    </group>
  );
}

/** Draws only while the tab is shown (CLAUDE.md §3). */
function useShown(): boolean {
  const [shown, setShown] = useState(() => document.visibilityState !== 'hidden');
  useEffect(() => {
    const update = (): void => {
      setShown(document.visibilityState !== 'hidden');
    };
    document.addEventListener('visibilitychange', update);
    return () => {
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return shown;
}

/** True when the browser can give us WebGL 2 at all. */
function canDraw(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null;
  } catch {
    return false;
  }
}

interface GuardProps {
  readonly fallback: ReactNode;
  readonly children: ReactNode;
}

/** A scene that throws leaves the still and the menu standing (FLOW.md §2.8). */
class SceneGuard extends Component<GuardProps, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  override render(): ReactNode {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

export interface TitleSceneProps {
  readonly player: CharacterId;
  /** Shown instead of the scene when it cannot draw. */
  readonly fallback: ReactNode;
  /** Told once the first frame with the cast is on screen. */
  readonly onReady?: (() => void) | undefined;
  /**
   * Where the camera stands and looks, when a page frames the scene its
   * own way: the public landing turns toward the cast so they stand clear
   * of its headline (`site/landing/HeroScene.tsx`). The title's own framing
   * when left out.
   */
  readonly framing?: { readonly eye: Vector3; readonly aim: Vector3 } | undefined;
}

export function TitleScene({
  player,
  fallback,
  onReady,
  framing,
}: TitleSceneProps): React.JSX.Element {
  const upright = useIsUpright() && framing === undefined;
  const eye = framing?.eye ?? (upright ? UPRIGHT_EYE : EYE);
  const aim = framing?.aim ?? (upright ? UPRIGHT_AIM : AIM);
  const fov = upright ? UPRIGHT_FOV : FOV;
  const shown = useShown();
  const drawable = useMemo(canDraw, []);
  if (!drawable) return <>{fallback}</>;
  return (
    <SceneGuard fallback={fallback}>
      <Canvas
        resize={{ offsetSize: true }}
        frameloop={shown ? 'always' : 'never'}
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 1.5]}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: NeutralToneMapping,
        }}
        camera={{ fov, near: 0.1, far: 1900, position: [eye.x, eye.y, eye.z] }}
        onCreated={() => onReady?.()}
      >
        <LetGoOfCanvas />
        <Drift eye={eye} aim={aim} fov={fov} />
        <Light />
        <StandInSky />
        <StandInSea shoreZ={SHORE_Z} />
        <Shore />
        <Railway />
        <City upright={upright} />
        <Suspense fallback={null}>
          <Cast player={player} upright={upright} />
        </Suspense>
      </Canvas>
    </SceneGuard>
  );
}
