/**
 * The homes harness at `/homes.html`: a Leafy Modern lane in the game's own
 * light (sun and fitted shadows, the sky image, the post stack and tone),
 * seen at eye level, over the shoulder (the chase camera of
 * docs/design/VISUAL-REBOOT.md) and from a drone.
 * A developer tool, like `/architecture.html`: not a screen in the game.
 *
 * Query: `lane` (linden-rise, fern-close), `view` (street, chase, shoulder, home, block,
 * above, drone, lane-end, or any home's design id such as number-4), `hour` (0 to
 * 24), `tier` (low, mid, high), `life=off` for no people or cars, and
 * `sky=physical`, `still=1` (a frame every half second, for software shots), and
 * `at` / `look` (x along the lane, height, offset from its middle line).
 */

import { Suspense, useEffect, useMemo, useRef } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import {
  BackSide,
  BufferAttribute,
  Color,
  InstancedMesh,
  Mesh,
  PCFShadowMap,
  SphereGeometry,
} from 'three';
import {
  GRAPHICS_TIERS,
  LAMPS,
  FERN_CLOSE,
  LINDEN_RISE,
  getWeather,
  type GraphicsTier,
  type TierSettings,
} from '@roomate/content';
import { laneCentre, laneEdges, leafyLane } from '@roomate/world';
import { lampGlow } from '@roomate/sim';
import { PostStack } from '../../../render/PostStack.tsx';
import { RenderFoundation } from '../../../render/foundation/RenderFoundation.tsx';
import { useGradeLut, useLook } from '../../../render/foundation/hooks.ts';
import { usePhysicalSky } from '../../../render/foundation/usePhysicalSky.ts';
import { FarGround } from '../../../render/foundation/FarGround.tsx';
import { Measure, type RenderCost } from '../../preview/Measure.tsx';
import { LeafyLaneView } from '../LeafyLaneView.tsx';
import { skyAt } from '../../../scene/lighting/timeOfDay.ts';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';
import '../../preview/preview.css';

declare global {
  interface Window {
    /** What the lane costs, for the screenshot spec to read. */
    __homesCost?: RenderCost;
    /** Draws and triangles held by each part of the lane, in or out of view. */
    __homesParts?: () => Record<string, { draws: number; triangles: number }>;
  }
}

/** `lane=fern-close` for the roommates' close; Linden Rise otherwise. */
const LANE =
  new URLSearchParams(window.location.search).get('lane') === 'fern-close'
    ? FERN_CLOSE
    : LINDEN_RISE;

const c = (x: number): number => laneCentre(LANE, x);

type Point3 = readonly [number, number, number];
type Frame = { readonly at: Point3; readonly look: Point3; readonly fov: number };

/** Where each framing stands and looks, world metres. Eye height is a raccoon's on the pavement. */
const VIEWS = {
  /* Eye level on the south pavement, looking down the lane as it bends away: the duplex row's frame. */
  street: { at: [-62, 1.75, c(-62) + 6], look: [-30, 1.5, c(-30) - 1], fov: 55 },
  /* The chase camera (VISUAL-REBOOT 2.1): 2.2 m up and 4.5 m behind the raccoon on the pavement. */
  chase: { at: [-61, 2.2, c(-61) + 7.7], look: [-44, 1.4, c(-44) + 5.6], fov: 55 },
  /* Over the shoulder, turned to the north homes across the lane. */
  shoulder: { at: [-36, 1.9, c(-36) + 9.6], look: [-34, 2.6, c(-34) - 10], fov: 55 },
  /* A gabled cousin and its neighbours, from across the lane. */
  home: { at: [-30, 1.75, c(-30) + 6.5], look: [-38, 4, c(-38) - 14], fov: 55 },
  /* The Leafy block at the bend. */
  block: { at: [30, 1.75, c(30) + 7], look: [62, 9, c(62) - 16], fov: 55 },
  /* Drone: the founder looks at "the top areas". */
  above: { at: [-95, 42, c(-95) + 48], look: [-10, 0, c(-10)], fov: 45 },
  /* Drone, lower and closer, along the roofs. */
  drone: { at: [-70, 18, c(-70) + 22], look: [-20, 2, c(-20) - 6], fov: 50 },
  /* Down the lane from its far mouth, towards the sign and the bend. */
  'lane-end': { at: [96, 1.75, c(96) - 7.2], look: [50, 3, c(50) + 2], fov: 55 },
} as const satisfies Readonly<Record<string, Frame>>;
type ViewId = keyof typeof VIEWS;

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

/** `at=x,y,z` and `look=x,y,z` override a view, x along the lane and the rest from its middle line. */
function framing(base: Frame): Frame {
  const point = (name: string): Point3 | null => {
    const raw = query(name)?.split(',').map(Number);
    if (raw?.length !== 3 || raw.some((n) => !Number.isFinite(n))) return null;
    return [raw[0] ?? 0, raw[1] ?? 0, c(raw[0] ?? 0) + (raw[2] ?? 0)];
  };
  return { at: point('at') ?? base.at, look: point('look') ?? base.look, fov: base.fov };
}

/**
 * `view=<design id>` (number-4, glasshouse, number-14, leafy-gable...):
 * from the far pavement, a little along the lane, looking at that home.
 */
function homeFrame(id: string | null): Frame | null {
  if (id === null) return null;
  const home = leafyLane(LANE).homes.find((h) => h.placement.design.id === id);
  if (home === undefined) return null;
  const { x, z } = home.placement;
  const side = home.side;
  const across = laneEdges(LANE).verge + 0.9;
  const tall = home.placement.design.kind === 'block' || home.placement.design.kind === 'tower';
  return {
    at: [x + 9, 1.75, c(x + 9) - side * across],
    look: [x, tall ? 8 : 3.4, z + side * 9],
    fov: 55,
  };
}

/** The raccoon the chase camera rides, standing on the pavement ahead of the lens. */
function Player({ view }: { readonly view: 'chase' | 'shoulder' }): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const [x, , z] = view === 'chase' ? [-56.6, 0, c(-56.6) + 7.2] : [-35.6, 0, c(-35.6) + 7.2];
    const facing = view === 'chase' ? Math.PI / 2 - 0.12 : Math.PI;
    return { current: { x, z, facing, speed: 0, action: null } };
  }, [view]);
  return (
    <group position-y={LANE.section.pavementHeight}>
      <CharacterRig characterId="boss" motion={motion} player />
    </group>
  );
}

/**
 * What each part of the lane holds, whether or not it is in view: draws and
 * triangles by the named group it hangs under, counting every copy of an
 * instanced mesh. Read by `tools/world/measure-lane.ts` to say where a
 * budget goes.
 */
function Breakdown(): null {
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    window.__homesParts = () => {
      const lane = scene.getObjectByName('leafy-lane');
      const rows: Record<string, { draws: number; triangles: number }> = {};
      for (const part of lane?.children ?? []) {
        const row = { draws: 0, triangles: 0 };
        part.traverse((node) => {
          if (!(node instanceof Mesh)) return;
          const geometry = (node as Mesh).geometry;
          const count = geometry.index?.count ?? geometry.getAttribute('position').count;
          const copies = node instanceof InstancedMesh ? node.count : 1;
          row.draws += 1;
          row.triangles += (count / 3) * copies;
        });
        const name = part.name === '' ? part.type : part.name;
        const held = rows[name] ?? { draws: 0, triangles: 0 };
        rows[name] = {
          draws: held.draws + row.draws,
          triangles: held.triangles + Math.round(row.triangles),
        };
      }
      return rows;
    };
    return () => {
      delete window.__homesParts;
    };
  }, [scene]);
  return null;
}

/** Metres out to the sky dome: past everything on the lane, inside the camera's reach. */
const SKY_RADIUS = 900;

/**
 * The sky behind the lane: the game's own colours for the hour
 * (`scene/lighting/timeOfDay.ts`), deep overhead and pale at the horizon, on
 * a dome. It replaces the look's photographed panorama as the picture
 * behind the roofs, because that photograph has a real town in it and
 * nothing from a real place may be in a ROOMATE picture. The panorama still
 * lights the scene; it is only no longer seen.
 */
function GameSky({ hour }: { readonly hour: number }): React.JSX.Element {
  const dome = useMemo(() => {
    const sky = skyAt(hour, [0, 0]);
    const geometry = new SphereGeometry(SKY_RADIUS, 24, 12);
    const position = geometry.getAttribute('position');
    const colours = new Float32Array(position.count * 3);
    const colour = new Color();
    for (let i = 0; i < position.count; i += 1) {
      const up = position.getY(i) / SKY_RADIUS;
      if (up >= 0) colour.copy(sky.backdrop).lerp(sky.backdropHigh, Math.pow(up, 0.5));
      else colour.copy(sky.backdrop).lerp(sky.backdropLow, Math.min(1, -up * 3));
      colour.toArray(colours, i * 3);
    }
    geometry.setAttribute('color', new BufferAttribute(colours, 3));
    return geometry;
  }, [hour]);
  useEffect(() => () => dome.dispose(), [dome]);
  return (
    <mesh geometry={dome} renderOrder={-10}>
      <meshBasicMaterial
        vertexColors
        side={BackSide}
        fog={false}
        depthWrite={false}
        toneMapped={false}
      />
    </mesh>
  );
}

/**
 * The residential look: its HDRI lights the lane, the hour's sun casts the
 * shade, the grade colours it. Behind the lane by day is the day HDRI; after
 * dark, the night's own fog colour, so no lit plaza from the night image
 * hangs over the roofs. `sky=physical` draws the physical sky instead (it
 * needs a GPU's idle time to build; a software shot can leave it dark).
 */
function Look({
  settings,
  hour,
  focusRef,
  physical,
  night,
}: {
  readonly settings: TierSettings;
  readonly hour: number;
  readonly focusRef: { readonly current: readonly [number, number, number] };
  readonly physical: boolean;
  readonly night: number;
}): React.JSX.Element {
  const look = useLook('residential', hour);
  const lut = useGradeLut(look.grade);
  const sky = usePhysicalSky(hour, look.band, physical && settings.post);
  const dark = night > 0.5;
  return (
    <>
      <RenderFoundation
        district="residential"
        hour={hour}
        focusRef={focusRef}
        parts={{ backdrop: false }}
      />
      {sky === undefined && dark ? <color attach="background" args={[look.fog]} /> : null}
      {sky === undefined && !dark ? <GameSky hour={hour} /> : null}
      {sky === undefined ? null : <FarGround level={-0.05} />}
      {settings.post ? <PostStack settings={settings} lut={lut} sky={sky} /> : null}
    </>
  );
}

/** `still=1`: a frame every half second, so a software renderer has idle time to build the sky. */
function Slow(): null {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const timer = window.setInterval(() => invalidate(), 500);
    return () => window.clearInterval(timer);
  }, [invalidate]);
  return null;
}

export function HomesPreview(): React.JSX.Element {
  const asked = query('view');
  const view: ViewId = asked !== null && asked in VIEWS ? (asked as ViewId) : 'street';
  /* A home's own view keeps the street's shadow box and no player. */
  const hourAsked = Number(query('hour') ?? '11');
  const hour = Number.isFinite(hourAsked) ? hourAsked : 11;
  const tierAsked = query('tier');
  const tier: GraphicsTier = tierAsked === 'low' || tierAsked === 'mid' ? tierAsked : 'high';
  const settings =
    query('post') === 'off' ? { ...GRAPHICS_TIERS[tier], post: false } : GRAPHICS_TIERS[tier];
  const life = query('life') !== 'off';
  const still = query('still') === '1';
  const night = lampGlow(hour, getWeather('bright'), LAMPS.onHour, LAMPS.offHour);
  const frame = framing(homeFrame(asked) ?? VIEWS[view]);

  /* The fitted shadow box sits between the eye and what it looks at, as it rides the player in game. */
  const focus = useMemo(
    () => ({
      x: frame.at[0] + (frame.look[0] - frame.at[0]) * 0.45,
      z: frame.at[2] + (frame.look[2] - frame.at[2]) * 0.45,
    }),
    [frame],
  );
  const focusRef = useRef<readonly [number, number, number]>([focus.x, 0, focus.z]);

  return (
    <div className="preview">
      <Canvas
        shadows={{ enabled: settings.shadows, type: PCFShadowMap }}
        dpr={[1, 2]}
        frameloop={still ? 'demand' : 'always'}
        gl={{ antialias: !settings.post }}
        camera={{
          fov: frame.fov,
          near: 0.3,
          far: 1200,
          position: [frame.at[0], frame.at[1], frame.at[2]],
        }}
        onCreated={({ camera }) => camera.lookAt(frame.look[0], frame.look[1], frame.look[2])}
      >
        <Look
          settings={settings}
          hour={hour}
          focusRef={focusRef}
          physical={query('sky') === 'physical'}
          night={night}
        />
        <Suspense fallback={null}>
          <LeafyLaneView def={LANE} night={night} hour={hour} focus={focus} life={life} />
        </Suspense>
        {view === 'chase' || view === 'shoulder' ? <Player view={view} /> : null}
        {still ? <Slow /> : null}
        <Measure onSample={(cost) => (window.__homesCost = cost)} />
        <Breakdown />
      </Canvas>
    </div>
  );
}
