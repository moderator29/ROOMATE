/**
 * The architecture harness: the building kit, on one street, by day and night.
 *
 * A developer tool and not a screen in the game. It puts every kit design on
 * a street the way a district would (duplexes facing each other, the block,
 * the tower and the car park further along, the skyline band behind) so the
 * kit can be looked at and its cost measured before Lane 2 places it.
 *
 * Query: `view` (street, duplex, block, tower, carpark, skyline, aerial,
 * estate, estate-aerial, boss, bungalow, apartments, penthouse, airport,
 * control-tower, nightlife, and the close crops duplex-close, boss-close,
 * tower-close, nightlife-close),
 * `hour` (0 to 24), `tier` (near, mid, far: every building at one tier),
 * `panel=off` for clean shots.
 */

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import { NeutralToneMapping, PCFShadowMap, type DirectionalLight } from 'three';
import {
  AIRPORT_TERMINAL,
  APARTMENT_TOWER,
  CONTROL_TOWER,
  BLOCK_SIX,
  BOSS_DUPLEX,
  BUNGALOW_COURT,
  BUNGALOW_PAVILION,
  BUNGALOW_SLAB,
  CAR_PARK,
  DUPLEX_CORNER,
  DUPLEX_SPLIT,
  DUPLEX_STACK,
  ESTATE_GATEHOUSE,
  LAMPS,
  LIGHTING,
  NIGHT_GLASS,
  NIGHT_PALE,
  NIGHT_STONE,
  SKYLINE_BAND,
  TERN_HOUSE,
  TOWER_GLASS,
  VILLA_BRONZE,
  VILLA_GLASS,
  VILLA_TIMBER,
  getWeather,
  type KitTier,
} from '@roomate/content';
import { assembleBuilding, skylineStandIns, type BuildingPlacement } from '@roomate/world';
import { lampGlow } from '@roomate/sim';
import { BuildingSet } from '../kit/BuildingSet.tsx';
import { BuildingSounds } from '../kit/BuildingSounds.tsx';
import { LiftShafts } from '../kit/LiftShafts.tsx';
import { outdoorSky } from '../../OutdoorLight.tsx';
import { Measure, type RenderCost } from '../../preview/Measure.tsx';
import { SkyDome, skyColours } from './SkyDome.tsx';
import { StreetGround, STREET } from './StreetGround.tsx';
import '../../preview/preview.css';
import { WorldLens } from '../../../film4/WorldLens.tsx';

declare global {
  interface Window {
    /** What the scene costs, for the screenshot spec to read. */
    __architectureCost?: RenderCost & { readonly tiers: Readonly<Record<KitTier, number>> | null };
  }
}

const NORTH = 0;
const SOUTH = STREET.width;

/** The showcase street. North side faces +z, south side faces -z. */
const PLACEMENTS: readonly BuildingPlacement[] = [
  { id: 'n1', design: DUPLEX_STACK, x: -52.5, z: NORTH, facing: 0 },
  { id: 'n2', design: DUPLEX_SPLIT, x: -37.5, z: NORTH, facing: 0 },
  { id: 'n3', design: DUPLEX_CORNER, x: -22.5, z: NORTH, facing: 0 },
  { id: 'n4', design: BLOCK_SIX, x: 0, z: NORTH, facing: 0 },
  { id: 'n5', design: TOWER_GLASS, x: 38, z: NORTH, facing: 0 },
  { id: 'n6', design: CAR_PARK, x: 82, z: NORTH, facing: 0 },
  { id: 's1', design: DUPLEX_CORNER, x: -52.5, z: SOUTH, facing: 2 },
  { id: 's2', design: DUPLEX_STACK, x: -37.5, z: SOUTH, facing: 2 },
  { id: 's3', design: DUPLEX_SPLIT, x: -22.5, z: SOUTH, facing: 2 },
  { id: 's4', design: DUPLEX_STACK, x: -7.5, z: SOUTH, facing: 2 },
  { id: 's5', design: DUPLEX_CORNER, x: 7.5, z: SOUTH, facing: 2 },
  { id: 's6', design: DUPLEX_SPLIT, x: 22.5, z: SOUTH, facing: 2 },
  { id: 's7', design: BOSS_DUPLEX, x: 45, z: SOUTH, facing: 2 },
  /* The apartment tower and its penthouse, then the bungalow neighbourhood. */
  { id: 's8', design: APARTMENT_TOWER, x: 86, z: SOUTH, facing: 2 },
  { id: 'b1', design: BUNGALOW_SLAB, x: 112, z: NORTH, facing: 0 },
  { id: 'b2', design: BUNGALOW_PAVILION, x: 132, z: NORTH, facing: 0 },
  { id: 'b3', design: BUNGALOW_COURT, x: 152, z: NORTH, facing: 0 },
  { id: 'b4', design: BUNGALOW_COURT, x: 122, z: SOUTH, facing: 2 },
  { id: 'b5', design: BUNGALOW_SLAB, x: 142, z: SOUTH, facing: 2 },
  { id: 'b6', design: BUNGALOW_PAVILION, x: 162, z: SOUTH, facing: 2 },
  /* The airport at the far end: terminal, control tower, two car parks. */
  { id: 'a1', design: AIRPORT_TERMINAL, x: 222, z: NORTH, facing: 0 },
  { id: 'a2', design: CONTROL_TOWER, x: 280, z: NORTH, facing: 0 },
  { id: 'a3', design: CAR_PARK, x: 200, z: SOUTH, facing: 2 },
  { id: 'a4', design: CAR_PARK, x: 244, z: SOUTH, facing: 2 },
  /* The nightlife strip, both sides of the street past the airport. */
  { id: 'l1', design: NIGHT_STONE, x: 316, z: NORTH, facing: 0 },
  { id: 'l2', design: NIGHT_GLASS, x: 340, z: NORTH, facing: 0 },
  { id: 'l3', design: NIGHT_PALE, x: 364, z: NORTH, facing: 0 },
  { id: 'l4', design: NIGHT_GLASS, x: 316, z: SOUTH, facing: 2 },
  { id: 'l5', design: NIGHT_PALE, x: 340, z: SOUTH, facing: 2 },
  { id: 'l6', design: NIGHT_STONE, x: 364, z: SOUTH, facing: 2 },
  /* Tern House on its own, between the airport car parks and the strip. */
  { id: 't1', design: TERN_HOUSE, x: 288, z: SOUTH, facing: 2 },
  /* The gated estate, west of the duplexes, with its gatehouse closing the street. */
  { id: 'e1', design: VILLA_TIMBER, x: -79, z: NORTH, facing: 0 },
  { id: 'e2', design: VILLA_GLASS, x: -97, z: NORTH, facing: 0 },
  { id: 'e3', design: VILLA_BRONZE, x: -115, z: NORTH, facing: 0 },
  { id: 'e4', design: VILLA_GLASS, x: -79, z: SOUTH, facing: 2 },
  { id: 'e5', design: VILLA_BRONZE, x: -97, z: SOUTH, facing: 2 },
  { id: 'e6', design: VILLA_TIMBER, x: -115, z: SOUTH, facing: 2 },
  { id: 'e7', design: ESTATE_GATEHOUSE, x: -126, z: STREET.width / 2, facing: 1 },
];

/** Every lift shaft on the street, for the cars: records are the same at every tier. */
const ASSEMBLED = PLACEMENTS.map((placement) => assembleBuilding(placement, 'far'));
const SHAFTS = ASSEMBLED.flatMap((building) => building.lifts);
const INCLINES = ASSEMBLED.flatMap((building) => building.inclines);
const LOBBIES = ASSEMBLED.flatMap((building) => building.lobbies);

/** Where each framing stands and what it looks at, world metres. */
const VIEWS = {
  street: { at: [-4, 3.2, 9.5], look: [-40, 4.2, -2] },
  duplex: { at: [-41, 2.6, 12.5], look: [-52, 3.6, -5] },
  block: { at: [17, 4, 12.5], look: [0, 9, -8] },
  tower: { at: [16, 3, 13], look: [38, 40, -20] },
  carpark: { at: [62, 18, 22], look: [84, 4, -18] },
  skyline: { at: [-20, 70, 140], look: [20, 40, -400] },
  aerial: { at: [-95, 62, 75], look: [10, 0, -15] },
  bungalow: { at: [104, 3.2, 10.5], look: [134, 2.6, -6] },
  apartments: { at: [64, 2.2, 1.5], look: [86, 34, 30] },
  penthouse: { at: [58, 92, -12], look: [86, 80, 38] },
  airport: { at: [176, 7, 9], look: [222, 9, -50] },
  'control-tower': { at: [238, 9, 11], look: [280, 30, -14] },
  nightlife: { at: [298, 3.2, 7], look: [345, 9, 2] },
  /* Close crops: eye height, a few metres off a facade, where toy blocks show. */
  'duplex-close': { at: [-33, 1.7, 3.5], look: [-39, 3.4, -7] },
  'boss-close': { at: [41, 1.7, 11], look: [46, 3.6, 24] },
  'tower-close': { at: [31, 1.7, 3], look: [38, 7, -9] },
  'nightlife-close': { at: [323, 1.7, 3.5], look: [315, 4.2, -6] },
  /* Tern House: the tower, then its lobby through the glass, then a lift landing. */
  'tern-house': { at: [270, 2.4, 6], look: [288, 26, 40] },
  'tern-lobby': { at: [292, 1.7, 22.5], look: [289, 1.9, 36] },
  'tower-lobby': { at: [40, 1.7, -4], look: [38, 2, -22] },
  boss: { at: [36, 5.2, 0.6], look: [46, 3, 27] },
  estate: { at: [-66, 4.5, 11.5], look: [-100, 5, -6] },
  'estate-aerial': { at: [-58, 48, 52], look: [-100, 0, -8] },
} as const;
type ViewId = keyof typeof VIEWS;

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function isView(value: string | null): value is ViewId {
  return value !== null && value in VIEWS;
}

function isTier(value: string | null): value is KitTier {
  return value === 'near' || value === 'mid' || value === 'far';
}

/** Keeps the LOD viewer on the camera, so orbiting streams like walking. */
function FollowCamera({ viewerRef }: { viewerRef: { current: { x: number; z: number } } }): null {
  useFrame(({ camera }) => {
    viewerRef.current.x = camera.position.x;
    viewerRef.current.z = camera.position.z;
  });
  return null;
}

/**
 * The sun, with a shadow frustum on what the view is looking at.
 *
 * The hour gives its colour and strength; its bearing is set per framing,
 * over the viewer's left shoulder and forty degrees up, so the shadows fall
 * across the facades being judged (under a cantilever, off a coping) rather
 * than behind them where nobody can see them.
 */
function Sun({
  at,
  look,
  hour,
}: {
  at: readonly [number, number, number];
  look: readonly [number, number, number];
  hour: number;
}): React.JSX.Element {
  const sky = useMemo(() => outdoorSky(hour, 'bright'), [hour]);
  const light = useRef<DirectionalLight>(null);
  const scene = useThree((state) => state.scene);
  useEffect(() => {
    const sun = light.current;
    if (sun === null) return undefined;
    sun.target.position.set(look[0], 0, look[2]);
    scene.add(sun.target);
    return () => void scene.remove(sun.target);
  }, [look, scene]);
  const fx = look[0] - at[0];
  const fz = look[2] - at[2];
  const length = Math.hypot(fx, fz) || 1;
  /* Back towards the viewer, turned fifty-five degrees to their left. */
  const turn = (55 * Math.PI) / 180;
  const bx = -fx / length;
  const bz = -fz / length;
  const dx = bx * Math.cos(turn) - bz * Math.sin(turn);
  const dz = bx * Math.sin(turn) + bz * Math.cos(turn);
  const up = Math.tan((40 * Math.PI) / 180);
  const reach = 160;
  /*
   * The shadow box hugs what the framing looks at: a close crop gets a few
   * centimetres a texel, so a grazing wall shows no acne stripes.
   */
  const half = Math.min(90, Math.max(28, Math.hypot(fx, fz, look[1] - at[1]) * 1.3));
  const dark = Math.max(0, Math.min(1, 1 - sky.sunIntensity / 1.1));
  const skyLow = skyColours(sky.behind, dark, hour).horizon;
  return (
    <>
      <color attach="background" args={[skyLow]} />
      <SkyDome horizon={sky.behind} dark={dark} hour={hour} />
      {/* Harder than the district's light: the kit is judged on its reveals and shadows. */}
      <hemisphereLight args={[sky.sky, sky.ground, sky.hemisphere * 0.6]} />
      <ambientLight intensity={sky.fill * 0.45} color={sky.sky} />
      <directionalLight
        ref={light}
        position={[look[0] + dx * reach, up * reach, look[2] + dz * reach]}
        intensity={sky.sunIntensity * 1.5}
        color={sky.sun}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0002}
        shadow-normalBias={0.05}
        shadow-camera-left={-half}
        shadow-camera-right={half}
        shadow-camera-top={half}
        shadow-camera-bottom={-half}
        shadow-camera-near={1}
        shadow-camera-far={420}
      />
      <fog attach="fog" args={[skyLow.getHex(), 140, 2600]} />
    </>
  );
}

export function ArchitecturePreview(): React.JSX.Element {
  const asked = query('view');
  const view: ViewId = isView(asked) ? asked : 'street';
  const hourAsked = Number(query('hour') ?? '11');
  const hour = Number.isFinite(hourAsked) ? hourAsked : 11;
  const tierAsked = query('tier');
  const tier = isTier(tierAsked) ? tierAsked : undefined;
  const showPanel = query('panel') !== 'off';
  const night = lampGlow(hour, getWeather('bright'), LAMPS.onHour, LAMPS.offHour);

  const frame = VIEWS[view];
  const viewerRef = useRef({ x: frame.at[0], z: frame.at[2] });
  const skyline = useMemo(
    () =>
      skylineStandIns({
        x: 20,
        z: 0,
        inner: SKYLINE_BAND.inner,
        outer: SKYLINE_BAND.outer,
        count: SKYLINE_BAND.count,
        seed: 'architecture-harness',
      }),
    [],
  );

  const [cost, setCost] = useState<RenderCost | null>(null);
  const [tiers, setTiers] = useState<Readonly<Record<KitTier, number>> | null>(null);
  const onPlan = useCallback((plan: Readonly<Record<KitTier, number>>) => setTiers(plan), []);
  useEffect(() => {
    if (cost !== null) window.__architectureCost = { ...cost, tiers };
  }, [cost, tiers]);

  return (
    <div className="preview">
      <Canvas
        dpr={[1, 2]}
        shadows={{ type: PCFShadowMap }}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{
          fov: 50,
          near: 0.3,
          far: 5000,
          position: [frame.at[0], frame.at[1], frame.at[2]],
        }}
      >
        <Sun at={frame.at} look={frame.look} hour={hour} />
        <StreetGround night={night} />
        <BuildingSet
          placements={PLACEMENTS}
          viewerRef={viewerRef}
          backdrop={skyline}
          night={night}
          hour={hour}
          onPlan={onPlan}
          {...(tier === undefined ? {} : { tier })}
        />
        <LiftShafts shafts={SHAFTS} viewerRef={viewerRef} />
        <BuildingSounds inclines={INCLINES} lobbies={LOBBIES} viewerRef={viewerRef} />
        <FollowCamera viewerRef={viewerRef} />
        <OrbitControls target={[frame.look[0], frame.look[1], frame.look[2]]} makeDefault />
        <Measure onSample={setCost} />
        <WorldLens />
      </Canvas>
      {showPanel && cost !== null ? (
        <aside className="preview__panel">
          <h1 className="preview__title">Building kit</h1>
          <dl className="preview__stats">
            <div>
              <dt>Draw calls</dt>
              <dd>{cost.calls}</dd>
            </div>
            <div>
              <dt>Triangles</dt>
              <dd>{cost.triangles.toLocaleString('en')}</dd>
            </div>
            <div>
              <dt>Geometries</dt>
              <dd>{cost.geometries}</dd>
            </div>
            <div>
              <dt>Textures</dt>
              <dd>{cost.textures}</dd>
            </div>
            {tiers !== null ? (
              <div>
                <dt>Near / mid / far</dt>
                <dd>
                  {tiers.near} / {tiers.mid} / {tiers.far}
                </dd>
              </div>
            ) : null}
          </dl>
        </aside>
      ) : null}
    </div>
  );
}
