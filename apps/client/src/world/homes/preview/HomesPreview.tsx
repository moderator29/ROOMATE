/**
 * The homes harness at `/homes.html`: a Leafy Modern lane in the game's own
 * light (sun and fitted shadows, the sky image, the post stack and tone),
 * seen at eye level, over the shoulder (the chase camera of
 * docs/design/VISUAL-REBOOT.md) and from a drone.
 * A developer tool, like `/architecture.html`: not a screen in the game.
 *
 * Query: `view` (street, chase, shoulder, home, block, above, drone, lane-end), `hour` (0 to
 * 24), `tier` (low, mid, high), `life=off` for no people or cars, and
 * `at` / `look` (x along the lane, height, offset from its middle line).
 */

import { Suspense, useMemo, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import { AgXToneMapping, PCFShadowMap } from 'three';
import {
  CITY_LIGHT,
  GRAPHICS_TIERS,
  LAMPS,
  LINDEN_RISE,
  getWeather,
  type GraphicsTier,
} from '@roomate/content';
import { laneCentre } from '@roomate/world';
import { lampGlow } from '@roomate/sim';
import { OutdoorLight } from '../../OutdoorLight.tsx';
import { SkyLight } from '../../../render/SkyLight.tsx';
import { PostStack } from '../../../render/PostStack.tsx';
import { Measure, type RenderCost } from '../../preview/Measure.tsx';
import { LeafyLaneView } from '../LeafyLaneView.tsx';
import { LeafySky } from '../LeafySky.tsx';
import { CharacterRig, type MotionRef } from '../../../scene/CharacterRig.tsx';
import '../../preview/preview.css';

declare global {
  interface Window {
    /** What the lane costs, for the screenshot spec to read. */
    __homesCost?: RenderCost;
  }
}

const c = (x: number): number => laneCentre(LINDEN_RISE, x);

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

/** The raccoon the chase camera rides, standing on the pavement ahead of the lens. */
function Player({ view }: { readonly view: 'chase' | 'shoulder' }): React.JSX.Element {
  const motion = useMemo<MotionRef>(() => {
    const [x, , z] = view === 'chase' ? [-56.6, 0, c(-56.6) + 7.2] : [-35.6, 0, c(-35.6) + 7.2];
    const facing = view === 'chase' ? Math.PI / 2 - 0.12 : Math.PI;
    return { current: { x, z, facing, speed: 0, action: null } };
  }, [view]);
  return (
    <group position-y={LINDEN_RISE.section.pavementHeight}>
      <CharacterRig characterId="boss" motion={motion} player />
    </group>
  );
}

export function HomesPreview(): React.JSX.Element {
  const asked = query('view');
  const view: ViewId = asked !== null && asked in VIEWS ? (asked as ViewId) : 'street';
  const hourAsked = Number(query('hour') ?? '11');
  const hour = Number.isFinite(hourAsked) ? hourAsked : 11;
  const tierAsked = query('tier');
  const tier: GraphicsTier = tierAsked === 'low' || tierAsked === 'mid' ? tierAsked : 'high';
  const settings =
    query('post') === 'off' ? { ...GRAPHICS_TIERS[tier], post: false } : GRAPHICS_TIERS[tier];
  const life = query('life') !== 'off';
  const night = lampGlow(hour, getWeather('bright'), LAMPS.onHour, LAMPS.offHour);
  const frame = framing(VIEWS[view]);

  /* The fitted shadow box sits between the eye and what it looks at, as it rides the player in game. */
  const focus = useMemo(
    () => ({
      x: frame.at[0] + (frame.look[0] - frame.at[0]) * 0.45,
      z: frame.at[2] + (frame.look[2] - frame.at[2]) * 0.45,
    }),
    [frame],
  );
  const viewerRef = useRef(focus);
  const city = useMemo(() => ({ settings, viewerRef }), [settings]);

  return (
    <div className="preview">
      <Canvas
        shadows={{ enabled: settings.shadows, type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{
          antialias: !settings.post,
          toneMapping: AgXToneMapping,
          toneMappingExposure: CITY_LIGHT.exposure,
        }}
        camera={{
          fov: frame.fov,
          near: 0.3,
          far: 1200,
          position: [frame.at[0], frame.at[1], frame.at[2]],
        }}
        onCreated={({ camera }) => camera.lookAt(frame.look[0], frame.look[1], frame.look[2])}
      >
        <OutdoorLight hours={hour} weather="bright" city={city} night={night} />
        <SkyLight night={night} />
        <LeafySky hour={hour} night={night} />
        <Suspense fallback={null}>
          <LeafyLaneView def={LINDEN_RISE} night={night} hour={hour} focus={focus} life={life} />
        </Suspense>
        {settings.post ? <PostStack settings={settings} /> : null}
        {view === 'chase' || view === 'shoulder' ? <Player view={view} /> : null}
        <Measure onSample={(cost) => (window.__homesCost = cost)} />
      </Canvas>
    </div>
  );
}
