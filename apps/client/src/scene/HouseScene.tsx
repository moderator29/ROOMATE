/**
 * An interior as the player sees it: the whole cutaway box, the light rig,
 * the camera and the small motions that keep it alive.
 *
 * It used to be the flat and only the flat — `FLAT_3B` was read straight out
 * of `packages/content` inside this file, which is why the front door opened
 * onto nothing. It now draws whatever interior it is handed, keyed by place
 * id, so the third-floor landing, the ground floor and the top floor are the
 * same renderer with different data. The flat is the default, so a caller
 * that says nothing gets exactly what it got before.
 *
 * The founder's in-game board shows every room of the flat at once — kitchen,
 * living, dining, bathroom, bedrooms, laundry nook and balcony — so that is
 * what is built by default. Pass `rooms` to draw a subset.
 */

import { Suspense, useMemo, useRef } from 'react';
import { MakeWay } from './MakeWay.tsx';
import { ModelBoundary } from './ModelBoundary.tsx';
import { Canvas, useFrame } from '@react-three/fiber';
import { LetGoOfCanvas } from '../perf/LetGoOfCanvas.tsx';
import { AgXToneMapping, PCFShadowMap, Vector3 } from 'three';
import {
  CAMERA,
  DEFAULT_HOUR,
  FLAT_3B,
  LIGHTING,
  SURROUND,
  homeLightAt,
  interiorSetting,
  drawsItsOwnWalls,
  isHomeInterior,
  type CameraZoom,
  type HomeLightLook,
  type InteriorDef,
  type InteriorObjectDef,
  type InteriorSetting,
} from '@roomate/content';
import { AIM_HEIGHT, Apartment } from './Apartment.tsx';
import { InteriorRender } from './InteriorRender.tsx';
import { useGameStore } from '../game/store.ts';
import { LitHome } from './home/LitHome.tsx';
import { lightStep } from './home/lightStep.ts';
import { unfading } from './camera/unfading.ts';
import { CameraRig } from './CameraRig.tsx';
import { cameraOffset } from './cameraFraming.ts';
import { lightHour } from '../world/winter/light.ts';
import { LIVELY_ROOMS, RoomLife } from '../world/rooms/livelyRooms.ts';
import { isInterior } from './cameraLadder.ts';
import { useCameraLevel } from './cameraView.ts';
import { Cutaway } from './lighting/Cutaway.tsx';
import { SunRig } from './lighting/SunRig.tsx';
import { SceneLife } from './lighting/SceneLife.tsx';
import { HomeLights } from './lighting/HomeLights.tsx';
import { Landings, Surround, planBounds } from './Surround.tsx';
import { PropEnvironment } from './props/PropEnvironment.tsx';
import { WinterView } from './outside/WinterView.tsx';
import { WindowRain } from './WindowRain.tsx';
import '../render/goodPixels.ts';
import { useGraphicsTier } from '../render/graphicsTier.ts';
import { WorldLens } from '../film4/WorldLens.tsx';

interface HouseSceneProps {
  /** The point the camera follows; the player's raccoon once there is one. */
  readonly focus?: readonly [number, number, number] | undefined;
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
  /** Which rooms to build. Left out, the whole interior is drawn. */
  readonly rooms?: readonly string[];
  /** The things the player bought and put down, as flat objects. */
  readonly extras?: readonly InteriorObjectDef[];
  /**
   * The interior to draw. Left out, the flat. This is the one change that
   * turns the scene from "the flat" into "wherever the player is": the
   * caller holds the place, looks its interior up, and hands it over.
   */
  readonly interior?: InteriorDef;
  /**
   * The life-sim home camera, driven by a child (a style frame, a cutscene):
   * no player camera rig and no cutaway tube; the walls the camera looks
   * over are cut down whichever way it orbits.
   */
  readonly director?: boolean;
  /**
   * Light the home with real lamps, a key through the windows and the fridge
   * bulb (`HomeLightLook`), in place of the painted pools: for staged scenes.
   */
  readonly homeLight?: HomeLightLook | undefined;
  /**
   * What is outside the windows: the street as built, or the city under
   * snow. `own` is a place that draws its whole world itself as children
   * (the Deep End: its walls, its light, its dark), so the scene adds no
   * sun, street, painted light or apartment shell, only the camera.
   */
  readonly outside?: 'street' | 'winter' | 'own';
  /**
   * Dev stills only: look out on another view, or from another storey,
   * than the interior's own setting (`?view=villas&storey=12`).
   */
  readonly outsideSetting?: Partial<Pick<InteriorSetting, 'view' | 'storey'>> | undefined;
  /** True for a home, his own or a friend's: its light goes by the game's clock. */
  readonly byClock?: boolean;
}

/** Where the camera stands, read every frame by the life-sim cutaway. */
const LOOKING = new Vector3();

function CameraEye({
  eye,
  aim,
}: {
  readonly eye: { current: readonly [number, number, number] };
  readonly aim: { current: readonly [number, number] };
}): null {
  useFrame(({ camera }) => {
    eye.current = [camera.position.x, camera.position.y, camera.position.z];
    // Where the view's centre passes a raccoon's head height: what the shot
    // is of. The floor hit ran on past the far wall on a low push-in, and the
    // wall behind the actors was cut away with the ones in front of them.
    camera.getWorldDirection(LOOKING);
    const reach = LOOKING.y < -1e-3 ? (AIM_HEIGHT - camera.position.y) / LOOKING.y : 0;
    aim.current = [camera.position.x + LOOKING.x * reach, camera.position.z + LOOKING.z * reach];
  });
  return null;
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

/**
 * Dev only: `?void` paints whatever nothing is drawn over in magenta and
 * takes the sky away, so `tests/e2e/no-void.spec.ts` can count the pixels
 * where a room would be floating in nothing.
 */
function devVoidProbe(): boolean {
  if (!import.meta.env.DEV || typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).has('void');
}

function devZoom(): CameraZoom | null {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const raw = new URLSearchParams(window.location.search).get('zoom');
  return raw === 'wide' || raw === 'close' ? raw : null;
}

/**
 * Where the camera looks before a raccoon exists to follow: the middle of the
 * flat's living room, as reference 04 frames it. Another interior falls back
 * to the middle of its own plan.
 */
const DEFAULT_FOCUS: readonly [number, number, number] = [5.2, 0, 2.5];

/** The top of a mug, where the steam leaves it. */
const topOf = (object: InteriorObjectDef): readonly [number, number, number] => [
  object.x,
  (object.elevation ?? 0) + object.height,
  object.z,
];

export function HouseScene({
  focus,
  distance,
  zoom,
  children,
  plan = false,
  focusRef,
  hours,
  rooms,
  extras,
  interior = FLAT_3B,
  director = false,
  homeLight,
  outside = 'street',
  outsideSetting,
  byClock = false,
}: HouseSceneProps): React.JSX.Element {
  const eye = useRef<readonly [number, number, number]>([0, 0, 0]);
  const lookAt = useRef<readonly [number, number]>([0, 0]);
  /* At home the light goes by the game's own clock, in steps too small to see. */
  const told = useGameStore((s) => (byClock ? lightStep(s.clock.minuteOfDay / 60) : null));
  const hour = hours ?? devNumber('hours') ?? told ?? DEFAULT_HOUR;
  const fallback =
    interior.id === FLAT_3B.id
      ? DEFAULT_FOCUS
      : ([interior.width / 2, 0, interior.depth / 2] as const);
  const aim = devPoint() ?? focus ?? fallback;
  // The kit's cutaway opens the room the focus is in; a still view (the
  // room preview, a screenshot) has a fixed aim rather than a player.
  const stillFocus = useMemo(() => ({ current: aim }), [aim]);
  // A caller's zoom wins; `?zoom=` is the dev override behind it.
  const activeZoom = zoom ?? devZoom() ?? 'close';
  const range = distance ?? devNumber('distance') ?? undefined;
  // Which stop the camera has climbed to. It changes a handful of times in a
  // session, so a render on each is nothing.
  const lookingIn = isInterior(useCameraLevel());

  // The rig settles the real distance once it knows the viewport; this is
  // only where the camera starts, so the first frame is not from the origin.
  const start = cameraOffset(range ?? CAMERA.distanceLandscape, CAMERA.pitchLandscape);

  const { centre, steamAt, motesAt } = useMemo(() => {
    const shown = rooms ? interior.rooms.filter((r) => rooms.includes(r.id)) : interior.rooms;
    const mid: readonly [number, number] = [
      (Math.min(...shown.map((r) => r.x[0])) + Math.max(...shown.map((r) => r.x[1]))) / 2,
      (Math.min(...shown.map((r) => r.z[0])) + Math.max(...shown.map((r) => r.z[1]))) / 2,
    ];
    const ids = new Set(shown.map((r) => r.id));
    const mug = interior.objects.find((o) => o.kind === 'mug' && ids.has(o.room));
    const window = interior.objects.find(
      (o) => (o.kind === 'window' || o.kind === 'glazing') && ids.has(o.room),
    );
    return {
      centre: mid,
      steamAt: mug ? topOf(mug) : undefined,
      // Dust hangs in the light in front of the window, not inside the glass.
      motesAt: window
        ? ([window.x, (window.elevation ?? 0) - 0.2, window.z + 0.9] as const)
        : undefined,
    };
  }, [interior, rooms]);

  const { settings } = useGraphicsTier();
  /* A home on the home kit brings its own key and lamps: the clock keeps only a share of its fill. */
  const lit =
    interior.shell ?? (interior.light === undefined ? undefined : { light: interior.light });
  /* The sky over a lit home is the street's own: night comes early in winter, inside and out. */
  const skyHour = interior.light === undefined ? hour : lightHour(hour);
  const ownLight =
    lit === undefined ? {} : { fillScale: homeLightAt(lit, lightHour(hour)).fill, sunScale: 0 };

  const solids = useMemo(() => unfading(interior.objects), [interior]);
  /* The plan starts at nought in every interior. */
  const floor = useMemo(() => ({ width: interior.width, depth: interior.depth }), [interior]);

  /* Held across renders: the water on the glass and the fall outside are built from these. */
  const glass = useMemo(
    () => ({
      bounds: planBounds(interior),
      windows: interior.objects.filter((o) => o.kind === 'glazing' || o.kind === 'window'),
    }),
    [interior],
  );

  return (
    <Canvas
      /* Its own box, not its box on the glass: a page comes in a hair small, and a
         canvas measured then kept a dark strip down its side for the whole visit. */
      resize={{ offsetSize: true }}
      // three 0.187 dropped the soft variant R3F still asks for by default.
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      gl={{
        /* The post stack smooths its own buffer; a second set of samples here is only cost. */
        antialias: !settings.post,
        powerPreference: 'high-performance',
        /*
         * The curve the post stack uses, for the tier that has no stack: with
         * any other here, the room turned yellow the moment a slow phone
         * stepped down. Where the stack runs it does this itself.
         */
        toneMapping: AgXToneMapping,
        toneMappingExposure: LIGHTING.exposure,
      }}
      camera={{
        fov: CAMERA.fov,
        near: 0.1,
        far: 100,
        position: [aim[0] + start.x, aim[1] + start.y, aim[2] + start.z],
      }}
    >
      {/* Every interior stands in its building, on its street, with the city
          round it (`Surround`), so above the wall tops is the sky over the
          Row and the haze hides where the ground ends. The founder, 14
          December: a room alone in grey is "another planet". */}
      {outside === 'own' ? null : (
        <SunRig
          hours={skyHour}
          centre={centre}
          haze={SURROUND.haze}
          voidProbe={devVoidProbe()}
          {...(homeLight === undefined
            ? ownLight
            : { fillScale: homeLight.fillScale, sunScale: homeLight.sunScale })}
        />
      )}
      {homeLight === undefined ? null : (
        <HomeLights look={homeLight} objects={interior.objects} centre={centre} />
      )}
      {homeLight !== undefined ||
      interior.light === undefined ||
      interior.shell !== undefined ? null : (
        <LitHome
          home={interior}
          light={interior.light}
          focusRef={focusRef ?? stillFocus}
          hour={lightHour(hour)}
        />
      )}
      {director ? <CameraEye eye={eye} aim={lookAt} /> : null}
      {director ? null : (
        <CameraRig
          target={aim}
          targetRef={focusRef}
          distance={range}
          zoom={activeZoom}
          plan={plan}
          {...(devNumber('pitch') === null ? {} : { pitch: devNumber('pitch') ?? 0 })}
          indoors
          openAir={interiorSetting(interior.id).openAir === true}
          home={isHomeInterior(interior.id)}
          ceilingY={interior.shell?.ceiling}
          rooms={interior.rooms}
          floor={floor}
          solids={solids}
          hall={drawsItsOwnWalls(interior.id)}
        />
      )}
      {/*
        Nothing tall is allowed to stand between the camera and the player —
        while the camera is still looking into the flat. From the building
        stop up it is looking at a world rather than into a room, and a tube
        of dissolved geometry punched through the middle of it would read as
        damage, so the cutaway eases shut on the way up.
      */}
      <Cutaway focus={aim} focusRef={focusRef} enabled={!plan && lookingIn && !director} />
      {outside === 'own' ? null : (
        <ModelBoundary name="interior light" fade={false}>
          <InteriorRender hour={skyHour} focus={aim} />
        </ModelBoundary>
      )}
      <PropEnvironment />
      <ModelBoundary name="flat" fade={false}>
        {outside === 'own' ? null : outside === 'winter' ? (
          <>
            <WinterView
              bounds={planBounds(interior)}
              windows={interior.objects.filter((o) => o.kind === 'glazing' || o.kind === 'window')}
              cityWindows={homeLight?.cityWindows ?? 1}
            />
            <Landings interior={interior} />
          </>
        ) : (
          <Surround interior={interior} hour={lightHour(hour)} override={outsideSetting} />
        )}
        {outside === 'own' ? null : (
          <Apartment
            apartment={interior}
            hour={hour}
            rooms={rooms}
            extras={extras}
            focusRef={focusRef ?? stillFocus}
            cutFrom={director ? eye : undefined}
            cutAim={director ? lookAt : undefined}
          />
        )}
        {outside === 'own' ? null : (
          <SceneLife {...(interior.shell === undefined ? { steamAt, motesAt } : {})} />
        )}
        {outside === 'own' ? null : <WindowRain bounds={glass.bounds} windows={glass.windows} />}
        <MakeWay interior={interior} />
        {LIVELY_ROOMS.has(interior.id) && outside !== 'own' ? (
          /* Who works and shops in it, and the boards over them. */
          <Suspense fallback={null}>
            <RoomLife interior={interior} />
          </Suspense>
        ) : null}
        {children}
        <WorldLens />
      </ModelBoundary>
      <LetGoOfCanvas />
    </Canvas>
  );
}
