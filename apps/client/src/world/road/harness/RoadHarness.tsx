/**
 * The road kit's harness at `/roads.html`: a developer page, never part of
 * the game build (`vite.config.ts` lists only the game's pages).
 *
 * Query parameters:
 * - `view`: `junction` (default), `crossing`, `residential`, `estate`;
 * - `hour`: 0 to 24, the sun and the lamps follow it;
 * - `wet=1`: a soaked street, as after heavy rain;
 * - `cam=top`: an overhead look at the layout instead of the street camera;
 * - `t=`: the signal clock's starting second, to shoot a chosen phase.
 *
 * It writes `window.__roadStats` (draw calls, triangles, textures, texture
 * memory) after a few frames, which the screenshot script records.
 */

import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import {
  ACESFilmicToneMapping,
  BackSide,
  Color,
  PCFShadowMap,
  ShaderMaterial,
  SphereGeometry,
  type DirectionalLight,
} from 'three';
import { STREETLIGHT } from '@roomate/content';
import { createGradientEnvironment } from '../../../scene/lighting/gradientEnvironment.ts';
import { fixtureParts, GateBarriers } from '../RoadFixtures.tsx';
import { RoadKit, useRoadLayout, useRoadLights, type RoadLight } from '../RoadKit.tsx';
import { signalPoles } from '../signalPoles.ts';
import { signalBodyParts, TrafficSignals } from '../TrafficSignals.tsx';
import { roadTextureBytes } from '../roadMaterials.ts';
import { roadLightsOf } from '../Streetlights.tsx';
import { streetPieces } from '../furnish.ts';
import { StreetFurniture } from '../StreetFurniture.tsx';
import { streetlightSpots } from '../streetlights.ts';
import { HarnessContext } from './HarnessContext.tsx';
import { harnessScene, type RoadView } from './scenes.ts';

interface Params {
  readonly view: RoadView;
  readonly hour: number;
  readonly wet: boolean;
  readonly top: boolean;
  /** `at=x,y,z&look=x,y,z`: put the camera anywhere, to inspect a detail. */
  readonly at: readonly [number, number, number] | null;
  /** `t=`: the signal clock's starting second, so a shot shows a chosen phase. */
  readonly t: number;
  readonly look: readonly [number, number, number] | null;
}

function triple(text: string | null): readonly [number, number, number] | null {
  if (text === null) return null;
  const [x, y, z] = text.split(',').map(Number);
  return x !== undefined && y !== undefined && z !== undefined && [x, y, z].every(Number.isFinite)
    ? [x, y, z]
    : null;
}

function readParams(): Params {
  const q = new URLSearchParams(window.location.search);
  const view = q.get('view');
  const hour = Number(q.get('hour') ?? '13');
  return {
    view: view === 'crossing' || view === 'residential' || view === 'estate' ? view : 'junction',
    hour: Number.isFinite(hour) ? ((hour % 24) + 24) % 24 : 13,
    wet: q.get('wet') === '1',
    top: q.get('cam') === 'top',
    at: triple(q.get('at')),
    look: triple(q.get('look')),
    t: Number(q.get('t') ?? '0') || 0,
  };
}

/** The sun's height in degrees and its bearing, from the hour. */
function sunAt(hour: number): { readonly elevation: number; readonly bearing: number } {
  const day = (hour - 6.2) / 13.3;
  const elevation = day > 0 && day < 1 ? Math.sin(day * Math.PI) * 52 : -20;
  return { elevation, bearing: Math.PI * (-0.2 + day * 0.7) };
}

interface Sky {
  readonly top: Color;
  readonly horizon: Color;
  readonly sun: Color;
  readonly sunIntensity: number;
  readonly hemi: number;
  readonly fog: number;
  readonly night: number;
}

function skyFor(hour: number, wet: boolean): Sky {
  const { elevation } = sunAt(hour);
  const day = Math.max(0, Math.min(1, (elevation + 4) / 18));
  const golden = Math.max(0, 1 - Math.abs(elevation - 6) / 10) * (elevation > -4 ? 1 : 0);
  const top = new Color('#1a2742').lerp(new Color('#7aa4d4'), day);
  const horizon = new Color('#1d2536')
    .lerp(new Color('#dfe7ee'), day)
    .lerp(new Color('#f0b07a'), golden * 0.55);
  const sun = new Color('#ffe7c4').lerp(new Color('#ff9d5c'), golden);
  if (wet) {
    const grey = new Color('#8c959e').multiplyScalar(0.25 + day * 0.75);
    top.lerp(grey, 0.75);
    horizon.lerp(grey.clone().multiplyScalar(1.1), 0.7);
  }
  return {
    top,
    horizon,
    sun,
    sunIntensity: (wet ? 0.35 : 3.1) * day,
    hemi: 0.6 + day * (wet ? 0.75 : 0.45),
    fog: wet ? 0.0085 : 0.0032,
    night: Math.max(0, Math.min(1, (STREETLIGHT.onBelowSunDeg + 2 - elevation) / 6)),
  };
}

const skyMaterial = (sky: Sky): ShaderMaterial =>
  new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    fog: false,
    uniforms: { top: { value: sky.top }, horizon: { value: sky.horizon } },
    vertexShader: `varying vec3 vDir; void main() { vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `uniform vec3 top; uniform vec3 horizon; varying vec3 vDir; void main() { float h = clamp(vDir.y, 0.0, 1.0); gl_FragColor = vec4(mix(horizon, top, pow(h, 0.55)), 1.0); }`,
  });

function Lighting({
  hour,
  wet,
  focus,
}: {
  readonly hour: number;
  readonly wet: boolean;
  readonly focus: readonly [number, number, number];
}): React.JSX.Element {
  const sky = useMemo(() => skyFor(hour, wet), [hour, wet]);
  const { gl, scene } = useThree();
  const { elevation, bearing } = sunAt(hour);
  const e = (Math.max(elevation, 8) * Math.PI) / 180;
  const sunDir: [number, number, number] = [
    Math.cos(bearing) * Math.cos(e),
    Math.sin(e),
    Math.sin(bearing) * Math.cos(e),
  ];
  useEffect(() => {
    const env = createGradientEnvironment(gl, {
      key: `road-${hour.toFixed(1)}-${wet ? 'w' : 'd'}`,
      width: 64,
      height: 32,
      top: `#${sky.top.getHexString()}`,
      horizon: `#${sky.horizon.getHexString()}`,
      bottom: wet ? '#2a2c2e' : '#4a4743',
    });
    scene.environment = env;
    scene.environmentIntensity = 0.35 + (1 - sky.night) * 0.65;
    scene.background = sky.horizon;
  }, [gl, scene, sky, hour, wet]);
  const sphere = useMemo(() => new SphereGeometry(900, 32, 16), []);
  const material = useMemo(() => skyMaterial(sky), [sky]);
  return (
    <>
      <fogExp2 attach="fog" args={[sky.horizon.getHex(), sky.fog]} />
      <mesh geometry={sphere} material={material} />
      <hemisphereLight
        args={[
          sky.top.clone().lerp(new Color('#6d80a8'), sky.night * 0.6),
          new Color('#3b3833'),
          sky.hemi,
        ]}
      />
      {sky.sunIntensity > 0.01 ? (
        <directionalLight
          position={[focus[0] + sunDir[0] * 120, sunDir[1] * 120, focus[2] + sunDir[2] * 120]}
          target-position={[focus[0], 0, focus[2]]}
          intensity={sky.sunIntensity}
          color={sky.sun}
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-bias={-0.0004}
          shadow-normalBias={0.03}
          ref={(light: DirectionalLight | null) => {
            if (!light) return;
            const cam = light.shadow.camera;
            cam.left = -55;
            cam.right = 55;
            cam.top = 55;
            cam.bottom = -55;
            cam.near = 1;
            cam.far = 320;
            cam.updateProjectionMatrix();
            light.target.updateMatrixWorld();
          }}
        />
      ) : (
        <directionalLight position={[60, 90, 30]} intensity={0.12} color="#8aa0c8" />
      )}
    </>
  );
}

function Stats(): null {
  const { gl } = useThree();
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current !== 20) return;
    const info = gl.info;
    (window as unknown as { __roadStats: unknown }).__roadStats = {
      calls: info.render.calls,
      triangles: info.render.triangles,
      geometries: info.memory.geometries,
      textures: info.memory.textures,
      roadTextureMB: Math.round((roadTextureBytes() / (1024 * 1024)) * 10) / 10,
    };
  });
  return null;
}

function Scene({ params }: { readonly params: Params }): React.JSX.Element {
  const scene = useMemo(() => harnessScene(params.view), [params.view]);
  const layout = useRoadLayout(scene.network);
  const sky = useMemo(() => skyFor(params.hour, params.wet), [params.hour, params.wet]);
  const spots = useMemo(() => streetlightSpots(layout), [layout]);
  const lamps = useMemo(() => roadLightsOf(spots), [spots]);
  const pieces = useMemo(() => streetPieces(layout), [layout]);
  const poles = useMemo(() => signalPoles(layout), [layout]);
  const bodies = useMemo(
    () => [...signalBodyParts(poles), ...fixtureParts(layout.fixtures)],
    [poles, layout],
  );
  const signalLights = useRef<readonly RoadLight[]>([]);
  const started = useRef(performance.now());
  const seconds = useMemo(
    () => () => params.t + (performance.now() - started.current) / 1000,
    [params.t],
  );
  useRoadLights(() => [
    ...lamps.map((l) => ({ ...l, intensity: l.intensity * sky.night })),
    ...signalLights.current,
  ]);
  const { camera } = useThree();
  useEffect(() => {
    const look = params.look ?? scene.camera.look;
    const [x, y, z] =
      params.at ?? (params.top ? [look[0] + 0.01, 90, look[2] + 30] : scene.camera.at);
    camera.position.set(x, y, z);
    camera.lookAt(look[0], params.top ? 0 : look[1], look[2]);
  }, [camera, scene, params.top, params.at, params.look]);
  return (
    <>
      <Lighting hour={params.hour} wet={params.wet} focus={scene.camera.look} />
      <RoadKit layout={layout} wetness={params.wet ? 1 : 0} />
      <StreetFurniture pieces={pieces} lamps={spots} on={sky.night} extra={bodies} />
      <TrafficSignals poles={poles} seconds={seconds} lightsOut={signalLights} />
      <GateBarriers gates={layout.gates} />
      <HarnessContext
        layout={layout}
        massing={scene.massing}
        lawns={scene.lawns}
        residential={params.view === 'residential' || params.view === 'estate'}
      />
      <Stats />
    </>
  );
}

export function RoadHarness(): React.JSX.Element {
  const params = useMemo(readParams, []);
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      camera={{ fov: 55, near: 0.1, far: 2000 }}
      gl={{ antialias: true, toneMapping: ACESFilmicToneMapping, toneMappingExposure: 1.0 }}
    >
      <Scene params={params} />
    </Canvas>
  );
}
