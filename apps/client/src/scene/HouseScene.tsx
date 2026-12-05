/**
 * The flat as the player sees it: the whole cutaway box, the light rig, the
 * camera and the small motions that keep it alive.
 *
 * The founder's in-game board shows every room at once — kitchen, living,
 * dining, bathroom, bedrooms, laundry nook and balcony — so that is what is
 * built by default. Pass `rooms` to draw a subset.
 */

import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { PCFShadowMap } from 'three';
import {
  CAMERA,
  CAMERA_ZOOM,
  DEFAULT_HOUR,
  FLAT_3B,
  type CameraZoom,
  type ObjectDef,
  type RoomId,
} from '@roomate/content';
import { Apartment } from './Apartment.tsx';
import { CameraRig, cameraOffset } from './CameraRig.tsx';
import { Cutaway } from './lighting/Cutaway.tsx';
import { SunRig } from './lighting/SunRig.tsx';
import { SceneLife } from './lighting/SceneLife.tsx';

interface HouseSceneProps {
  /** The point the camera follows; the player's raccoon once there is one. */
  readonly focus?: readonly [number, number, number];
  /** A moving focus, read each frame: the player's raccoon. Wins over `focus`. */
  readonly focusRef?: { readonly current: readonly [number, number, number] };
  readonly distance?: number;
  readonly children?: React.ReactNode;
  /** Dev only: look straight down, to check the plan against the data. */
  readonly plan?: boolean;
  /**
   * The hour of the day, 0 to 24, which tints the light and moves the sun.
   * Agent A3's clock owns the number; this is the seam it drives.
   */
  readonly hours?: number | undefined;
  /** Which rooms to build. Left out, the whole flat is drawn. */
  readonly rooms?: readonly RoomId[];
}

/**
 * Dev only: `?hours=20&distance=26` lights and frames the flat for a
 * screenshot run without a build flag. A production build ignores both and
 * the values passed in win.
 */
function devNumber(name: string): number | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get(name);
  if (raw === null) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

/**
 * Dev only: `?zoom=wide` holds the camera at the dollhouse end of the zoom,
 * so both framings can be shot without the rig's toggle. The real toggle and
 * its easing live in the camera rig; this only reads the same tuning.
 */
function devZoom(): CameraZoom | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('zoom');
  return raw === 'wide' || raw === 'close' ? raw : null;
}

/**
 * Where the camera looks before a raccoon exists to follow: the middle of the
 * living room, as reference 04 frames it.
 */
const DEFAULT_FOCUS: readonly [number, number, number] = [5.2, 0, 2.5];

/** The top of a mug, where the steam leaves it. */
const topOf = (object: ObjectDef): readonly [number, number, number] => [
  object.x,
  (object.elevation ?? 0) + object.height,
  object.z,
];

export function HouseScene({
  focus = DEFAULT_FOCUS,
  distance,
  children,
  plan = false,
  focusRef,
  hours,
  rooms,
}: HouseSceneProps): React.JSX.Element {
  const hour = hours ?? devNumber('hours') ?? DEFAULT_HOUR;
  const zoom = devZoom();
  const range =
    distance ?? devNumber('distance') ?? (zoom ? CAMERA_ZOOM[zoom].distanceMid : undefined);

  // The rig settles the real distance once it knows the viewport; this is
  // only where the camera starts, so the first frame is not from the origin.
  const start = cameraOffset(range ?? CAMERA.distanceNear, CAMERA.pitchLandscape);

  const { centre, steamAt, motesAt } = useMemo(() => {
    const shown = rooms ? FLAT_3B.rooms.filter((r) => rooms.includes(r.id)) : FLAT_3B.rooms;
    const mid: readonly [number, number] = [
      (Math.min(...shown.map((r) => r.x[0])) + Math.max(...shown.map((r) => r.x[1]))) / 2,
      (Math.min(...shown.map((r) => r.z[0])) + Math.max(...shown.map((r) => r.z[1]))) / 2,
    ];
    const ids = new Set(shown.map((r) => r.id));
    const mug = FLAT_3B.objects.find((o) => o.kind === 'mug' && ids.has(o.room));
    const window = FLAT_3B.objects.find((o) => o.kind === 'window' && ids.has(o.room));
    return {
      centre: mid,
      steamAt: mug ? topOf(mug) : undefined,
      // Dust hangs in the light in front of the window, not inside the glass.
      motesAt: window
        ? ([window.x, (window.elevation ?? 0) - 0.2, window.z + 0.9] as const)
        : undefined,
    };
  }, [rooms]);

  return (
    <Canvas
      // three 0.187 dropped the soft variant R3F still asks for by default.
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      gl={{ antialias: true, powerPreference: 'high-performance' }}
      camera={{
        fov: CAMERA.fov,
        near: 0.1,
        far: 100,
        position: [focus[0] + start.x, focus[1] + start.y, focus[2] + start.z],
      }}
    >
      <SunRig hours={hour} centre={centre} />
      <CameraRig target={focus} targetRef={focusRef} distance={range} plan={plan} />
      {/* Nothing tall is allowed to stand between the camera and the player. */}
      <Cutaway focus={focus} focusRef={focusRef} enabled={!plan} />
      <Suspense fallback={null}>
        <Apartment apartment={FLAT_3B} rooms={rooms} />
        <SceneLife steamAt={steamAt} motesAt={motesAt} />
        {children}
      </Suspense>
    </Canvas>
  );
}
