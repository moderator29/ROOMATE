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
import { NeutralToneMapping, PCFShadowMap } from 'three';
import {
  CAMERA,
  DEFAULT_HOUR,
  FLAT_3B,
  LIGHTING,
  type CameraZoom,
  type ObjectDef,
  type RoomId,
} from '@roomate/content';
import { Apartment } from './Apartment.tsx';
import { CameraRig } from './CameraRig.tsx';
import { cameraOffset } from './cameraFraming.ts';
import { isInterior } from './cameraLadder.ts';
import { useCameraLevel } from './cameraView.ts';
import { Cutaway } from './lighting/Cutaway.tsx';
import { SunRig } from './lighting/SunRig.tsx';
import { SceneLife } from './lighting/SceneLife.tsx';

interface HouseSceneProps {
  /** The point the camera follows; the player's raccoon once there is one. */
  readonly focus?: readonly [number, number, number];
  /** A moving focus, read each frame: the player's raccoon. Wins over `focus`. */
  readonly focusRef?: { readonly current: readonly [number, number, number] };
  readonly distance?: number;
  /** Close for playing, wide for reading the whole flat. Eases between them. */
  readonly zoom?: CameraZoom;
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
/**
 * Dev only: `?focus=3,5.7` puts the camera's aim anywhere in the flat, for
 * shooting what happens when furniture stands in front of it.
 */
function devPoint(): readonly [number, number, number] | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('focus');
  const parts = raw?.split(',').map(Number) ?? [];
  const [x, z] = parts;
  if (parts.length !== 2 || x === undefined || z === undefined) return null;
  return Number.isFinite(x) && Number.isFinite(z) ? [x, 0, z] : null;
}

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
  zoom,
  children,
  plan = false,
  focusRef,
  hours,
  rooms,
}: HouseSceneProps): React.JSX.Element {
  const hour = hours ?? devNumber('hours') ?? DEFAULT_HOUR;
  const aim = devPoint() ?? focus;
  // A caller's zoom wins; `?zoom=` is the dev override behind it.
  const activeZoom = zoom ?? devZoom() ?? 'close';
  const range = distance ?? devNumber('distance') ?? undefined;
  // Which stop the camera has climbed to. It changes a handful of times in a
  // session, so a render on each is nothing.
  const interior = isInterior(useCameraLevel());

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
      gl={{
        antialias: true,
        powerPreference: 'high-performance',
        /*
         * R3F defaults to ACES, which is a film curve: it desaturates the
         * greens and pulls the midtones down, and the flat came out muddy
         * under it. Reference 04 is flat, clean, saturated colour, which is
         * what the Khronos neutral curve preserves while still rolling off a
         * highlight instead of clipping it. The exposure lift is small and
         * deliberate: the references are a bright room.
         */
        toneMapping: NeutralToneMapping,
        toneMappingExposure: LIGHTING.exposure,
      }}
      camera={{
        fov: CAMERA.fov,
        near: 0.1,
        far: 100,
        position: [aim[0] + start.x, aim[1] + start.y, aim[2] + start.z],
      }}
    >
      <SunRig hours={hour} centre={centre} />
      <CameraRig target={aim} targetRef={focusRef} distance={range} zoom={activeZoom} plan={plan} />
      {/*
        Nothing tall is allowed to stand between the camera and the player —
        while the camera is still looking into the flat. From the building
        stop up it is looking at a world rather than into a room, and a tube
        of dissolved geometry punched through the middle of it would read as
        damage, so the cutaway eases shut on the way up.
      */}
      <Cutaway focus={aim} focusRef={focusRef} enabled={!plan && interior} />
      <Suspense fallback={null}>
        <Apartment apartment={FLAT_3B} rooms={rooms} />
        <SceneLife steamAt={steamAt} motesAt={motesAt} />
        {children}
      </Suspense>
    </Canvas>
  );
}
