/**
 * The vehicle showroom: every designed car, by day, by night and in the
 * rain, from the angles the references are shot from (Lane 19's harness).
 *
 * `?model=` picks a design, `?view=` shows the outside, the driver's seat,
 * the whole lineup, the three levels of detail side by side or the makers'
 * marks; `?light=day|night|wet`, `?angle=`, `?detail=`, `?paint=` and
 * `?lamps=` set the rest. It writes what it drew (draw calls, triangles,
 * texture memory) to `window.__vehicleStats` for the shooting script.
 */

import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls } from '@react-three/drei';
import {
  type ComponentRef,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  Color,
  Fog,
  type Mesh,
  MeshStandardMaterial,
  type Object3D,
  PCFShadowMap,
  type PerspectiveCamera,
  type SpotLight,
  type Texture,
  Vector2,
  Vector3,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {
  designById,
  makerLook,
  VEHICLE_DESIGNS,
  VEHICLE_MAKERS,
  vehicleMakerById,
  type VehicleDesign,
} from '@roomate/content';
import { buildVehicle, type BuiltVehicle } from '../build.ts';
import { setVehicleLamps } from '../lights.ts';
import { IdentitySheet } from './IdentitySheet.tsx';
import { TrafficStreet } from './TrafficStreet.tsx';
import type { Detail } from '../materials.ts';
import { asphalt, facade } from './backdrop.ts';
import { type Angle, type Lamps, type Light, readQuery, type ShowroomQuery } from './query.ts';

interface Stats {
  model: string;
  detail: Detail;
  view: string;
  light: string;
  trianglesByDetail: Record<Detail, number>;
  meshesByDetail: Record<Detail, number>;
  drawCalls: number;
  frameTriangles: number;
  textures: number;
  textureMB: number;
  buildMs: Record<Detail, number>;
}

declare global {
  interface Window {
    __vehicleStats?: Stats;
  }
}

const SKY: Readonly<Record<Light, { background: string; fog: string; near: number; far: number }>> =
  {
    day: { background: '#c3ced6', fog: '#c3ced6', near: 30, far: 120 },
    night: { background: '#07090e', fog: '#0b0e16', near: 18, far: 85 },
    wet: { background: '#3d5a63', fog: '#3f5d66', near: 10, far: 70 },
  };

function lampState(lamps: Lamps, light: Light): Parameters<typeof setVehicleLamps>[1] {
  const night = light !== 'day';
  const base = {
    lights: night,
    brake: false,
    indicator: 'none' as const,
    blinkOn: true,
    reverse: false,
  };
  switch (lamps) {
    case 'off':
      return { ...base, lights: false };
    case 'on':
      return { ...base, lights: true };
    case 'brake':
      return { ...base, lights: true, brake: true };
    case 'left':
      return { ...base, indicator: 'left' };
    case 'right':
      return { ...base, indicator: 'right' };
    default:
      return { ...base, brake: light === 'wet' };
  }
}

function Car({
  design,
  detail,
  paint,
  lamps,
  light,
  position = [0, 0, 0],
  yaw = 0,
  onBuilt,
}: {
  design: VehicleDesign;
  detail: Detail;
  paint: number;
  lamps: Lamps;
  light: Light;
  position?: [number, number, number];
  yaw?: number;
  onBuilt?: (car: BuiltVehicle, ms: number) => void;
}): ReactElement {
  const maker = makerLook(design.maker);
  const choice = maker.paints[paint % maker.paints.length];
  const { car, ms } = useMemo(() => {
    const t0 = performance.now();
    const built = buildVehicle(
      design,
      choice === undefined ? { detail } : { detail, paint: choice },
    );
    return { car: built, ms: performance.now() - t0 };
  }, [design, detail, choice]);
  useEffect(() => {
    setVehicleLamps(car, lampState(lamps, light));
    onBuilt?.(car, ms);
  }, [car, lamps, light, ms, onBuilt]);
  useEffect(
    () => () => {
      car.group.traverse((o) => {
        if ('geometry' in o) (o as Mesh).geometry.dispose();
      });
    },
    [car],
  );
  const state = lampState(lamps, light);
  const head = car.anchors.lamps.filter((l) => l.kind === 'head');
  return (
    <group position={position} rotation={[0, yaw, 0]}>
      <primitive object={car.group} />
      {state.lights && head.map((l) => <HeadBeam key={l.side} at={l.at} />)}
    </group>
  );
}

/** A real beam from each head lamp, so the road in front of a lit car is lit. */
function HeadBeam({ at }: { at: readonly [number, number, number] }): ReactElement {
  const target = useMemo(() => {
    const o = new Vector3(at[0] * 1.4, 0, at[2] + 9);
    return o;
  }, [at]);
  const ref = useRef<SpotLight>(null);
  useLayoutEffect(() => {
    const light = ref.current;
    if (light === null) return;
    light.target.position.copy(target);
    light.target.updateMatrixWorld();
    light.parent?.add(light.target);
  }, [target]);
  return (
    <spotLight
      ref={ref}
      position={[at[0], at[1], at[2] + 0.05]}
      angle={0.5}
      penumbra={0.6}
      intensity={60}
      distance={22}
      decay={1.6}
      color="#eef2ff"
    />
  );
}

/** Where the camera stands for each angle, as offsets scaled to the car. */
function cameraFor(angle: Angle, length: number): { from: Vector3; to: Vector3; fov: number } {
  const k = length / 5;
  switch (angle) {
    case 'rear3q':
      return {
        from: new Vector3(-3.7 * k, 1.15, -4.6 * k),
        to: new Vector3(0, 0.62, -0.3),
        fov: 34,
      };
    case 'side':
      return { from: new Vector3(7.2 * k, 0.95, 0), to: new Vector3(0, 0.7, 0), fov: 34 };
    case 'front':
      return { from: new Vector3(0, 0.95, 7 * k), to: new Vector3(0, 0.65, 0), fov: 30 };
    case 'rear':
      return { from: new Vector3(0, 1.05, -7 * k), to: new Vector3(0, 0.7, 0), fov: 30 };
    case 'top':
      return { from: new Vector3(3.8 * k, 4.6, 4.2 * k), to: new Vector3(0, 0.6, 0), fov: 34 };
    case 'street':
      // Low and behind, the way the rainy-downtown reference is framed.
      return { from: new Vector3(-0.9, 1.25, -7.2 * k), to: new Vector3(0.2, 0.9, 4), fov: 42 };
    default:
      return { from: new Vector3(4 * k, 1.2, 4.4 * k), to: new Vector3(0, 0.62, 0.2), fov: 34 };
  }
}

function CameraRig({
  query,
  design,
}: {
  query: ShowroomQuery;
  design: VehicleDesign;
}): ReactElement {
  const { camera, size } = useThree();
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null);
  useLayoutEffect(() => {
    let from: Vector3;
    let to: Vector3;
    let fov: number;
    if (query.view === 'interior') {
      const built = buildVehicle(design, { detail: 'far' });
      const driver = built.anchors.seats.find((s) => s.role === 'driver');
      const hip = driver?.hip ?? [0.4, 0.6, 0];
      from = new Vector3(hip[0], hip[1] + 0.68, hip[2] - 0.08);
      to = new Vector3(hip[0] * 0.6, hip[1] + 0.45, hip[2] + 4);
      fov = 62;
    } else if (query.view === 'lineup') {
      const width = VEHICLE_DESIGNS.length * 2.7;
      from = new Vector3(width * 0.55 + 3, 2.2, 7.5);
      to = new Vector3(0, 0.6, 0);
      fov = 38;
    } else if (query.view === 'street') {
      // Low behind the traffic, as the rainy-downtown reference; `kerb` walks the parked row.
      if (query.angle === 'side') {
        from = new Vector3(3.4, 1.5, -1);
        to = new Vector3(5.7, 0.8, 30);
        fov = 30;
      } else {
        from = new Vector3(0.4, 1.5, -6);
        to = new Vector3(0, 1.1, 40);
        fov = 48;
      }
    } else if (query.view === 'identity') {
      from = new Vector3(0, 1.9, 12.5);
      to = new Vector3(0, 1.75, 0);
      fov = 40;
    } else if (query.view === 'lods') {
      from = new Vector3(4.5, 1.6, 8.4);
      to = new Vector3(0, 0.6, 0);
      fov = 40;
    } else {
      ({ from, to, fov } = cameraFor(query.angle, design.dims.lengthM));
    }
    // A short screen sees less of the car: open the lens a little.
    const aspect = size.width / Math.max(1, size.height);
    const persp = camera as PerspectiveCamera;
    persp.fov = aspect < 1.6 ? fov * 1.18 : fov;
    persp.position.copy(from);
    persp.near = 0.05;
    persp.far = 400;
    persp.lookAt(to);
    persp.updateProjectionMatrix();
    controls.current?.target.copy(to);
    controls.current?.update();
  }, [camera, design, query, size]);
  return <OrbitControls ref={controls} makeDefault enableDamping={false} />;
}

/** Bloom on lamps and lit windows after dark, with three's own passes. */
function Bloom({ on }: { on: boolean }): null {
  const { gl, scene, camera, size } = useThree();
  const composer = useMemo(() => {
    const c = new EffectComposer(gl);
    c.addPass(new RenderPass(scene, camera));
    c.addPass(new UnrealBloomPass(new Vector2(size.width, size.height), 0.55, 0.45, 0.82));
    c.addPass(new OutputPass());
    return c;
  }, [gl, scene, camera, size.width, size.height]);
  useEffect(() => {
    composer.setSize(size.width, size.height);
    composer.setPixelRatio(gl.getPixelRatio());
  }, [composer, gl, size]);
  useFrame(() => {
    if (on) composer.render();
    else gl.render(scene, camera);
  }, 1);
  return null;
}

function Stage({ light, road }: { light: Light; road: boolean }): ReactElement {
  const { scene } = useThree();
  const sky = SKY[light];
  useLayoutEffect(() => {
    scene.background = new Color(sky.background);
    scene.fog = new Fog(sky.fog, sky.near, sky.far);
  }, [scene, sky]);
  const ground = useMemo(() => {
    const t = asphalt();
    t.repeat.set(70, 70);
    return t;
  }, []);
  const lit = light !== 'day';
  const walls = useMemo(() => {
    const t = facade(lit);
    t.repeat.set(2, 3);
    return t;
  }, [lit]);
  const night = light !== 'day';
  return (
    <>
      <hemisphereLight
        args={[night ? '#2a3550' : '#d8e4ee', night ? '#0c0a08' : '#5a5046', night ? 0.25 : 0.9]}
      />
      {light === 'day' ? (
        <directionalLight
          position={[6, 9, 4]}
          intensity={2.6}
          color="#fff4e6"
          castShadow
          shadow-mapSize={[2048, 2048]}
          shadow-camera-left={-7}
          shadow-camera-right={7}
          shadow-camera-top={7}
          shadow-camera-bottom={-7}
          shadow-bias={-0.0004}
          shadow-normalBias={0.02}
        />
      ) : (
        <>
          <spotLight
            position={[4.5, 7, 2]}
            angle={0.7}
            penumbra={0.8}
            intensity={light === 'wet' ? 120 : 160}
            distance={30}
            decay={1.4}
            color="#ffd9a8"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <pointLight position={[-6, 4, -6]} intensity={40} distance={20} color="#6fc4ff" />
          <pointLight position={[-5, 3, 7]} intensity={30} distance={16} color="#ff4fb0" />
        </>
      )}
      <Environment resolution={256} frames={1}>
        {night ? (
          <>
            <Lightformer
              form="rect"
              intensity={0.6}
              color="#4a6a9a"
              position={[0, 8, 0]}
              rotation-x={Math.PI / 2}
              scale={[20, 20, 1]}
            />
            <Lightformer
              form="rect"
              intensity={3}
              color="#ffcf92"
              position={[6, 4, 2]}
              rotation-y={-Math.PI / 2}
              scale={[1, 6, 1]}
            />
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#ff4fb0"
              position={[-6, 2.5, 4]}
              rotation-y={Math.PI / 2}
              scale={[8, 0.4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={2.4}
              color="#5fd2ff"
              position={[-6, 3.5, -4]}
              rotation-y={Math.PI / 2}
              scale={[8, 0.4, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#ffffff"
              position={[0, 3, -8]}
              scale={[10, 0.3, 1]}
            />
          </>
        ) : (
          <>
            <Lightformer
              form="rect"
              intensity={1.6}
              color="#e8f0f8"
              position={[0, 9, 0]}
              rotation-x={Math.PI / 2}
              scale={[24, 24, 1]}
            />
            <Lightformer
              form="rect"
              intensity={3.2}
              color="#ffffff"
              position={[0, 3, 9]}
              scale={[14, 1.2, 1]}
            />
            <Lightformer
              form="rect"
              intensity={2.2}
              color="#ffffff"
              position={[9, 2.5, 0]}
              rotation-y={-Math.PI / 2}
              scale={[14, 0.8, 1]}
            />
            <Lightformer
              form="rect"
              intensity={1.4}
              color="#cfd8e0"
              position={[-9, 2, 0]}
              rotation-y={Math.PI / 2}
              scale={[14, 3, 1]}
            />
            <Lightformer
              form="rect"
              intensity={0.5}
              color="#8a8070"
              position={[0, -1, 0]}
              rotation-x={-Math.PI / 2}
              scale={[24, 24, 1]}
            />
          </>
        )}
      </Environment>
      {/* Under Lane 21's road the showroom floor drops out of the way. */}
      <mesh rotation-x={-Math.PI / 2} position-y={road ? -0.05 : 0} receiveShadow>
        <planeGeometry args={[160, 160]} />
        {light === 'day' ? (
          <meshStandardMaterial map={ground} color="#8d9094" roughness={0.92} />
        ) : (
          <MeshReflectorMaterial
            map={ground}
            color={light === 'wet' ? '#4b5357' : '#2a2c30'}
            blur={[360, 120]}
            resolution={512}
            mixBlur={1}
            mixStrength={light === 'wet' ? 3.2 : 1.6}
            mixContrast={1}
            depthScale={1}
            minDepthThreshold={0.4}
            maxDepthThreshold={1.3}
            roughness={light === 'wet' ? 0.35 : 0.7}
            metalness={0.4}
            mirror={light === 'wet' ? 0.85 : 0.5}
          />
        )}
      </mesh>
      {!road && <LaneMarks />}
      {!road && <Kerbs />}
      {[-1, 1].map((side) =>
        [-3, -2, -1, 0, 1, 2, 3].map((i) => {
          const h = 22 + ((i * 7 + side * 5 + 40) % 5) * 9;
          return (
            <mesh key={`${side}:${i}`} position={[side * 17, h / 2, i * 15]} castShadow={false}>
              <boxGeometry args={[12, h, 13]} />
              <meshStandardMaterial
                map={walls}
                emissiveMap={lit ? walls : null}
                emissive={lit ? '#ffffff' : '#000000'}
                emissiveIntensity={lit ? 0.9 : 0}
                color={lit ? '#9aa0aa' : '#c9cdd2'}
                roughness={0.35}
                metalness={0.3}
              />
            </mesh>
          );
        }),
      )}
    </>
  );
}

function LaneMarks(): ReactElement {
  const dashes = [];
  for (let z = -60; z <= 60; z += 6) dashes.push(z);
  return (
    <group>
      {dashes.map((z) => (
        <mesh key={z} rotation-x={-Math.PI / 2} position={[-2.2, 0.003, z]}>
          <planeGeometry args={[0.14, 3]} />
          <meshStandardMaterial color="#d9d9d2" roughness={0.6} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} rotation-x={-Math.PI / 2} position={[s * 6.2, 0.003, 0]}>
          <planeGeometry args={[0.12, 160]} />
          <meshStandardMaterial color="#d9d9d2" roughness={0.6} />
        </mesh>
      ))}
    </group>
  );
}

function Kerbs(): ReactElement {
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 7.0, 0.075, 0]} receiveShadow>
            <boxGeometry args={[0.3, 0.15, 160]} />
            <meshStandardMaterial color="#9a9a96" roughness={0.85} />
          </mesh>
          <mesh position={[s * 9.2, 0.07, 0]} receiveShadow>
            <boxGeometry args={[4.2, 0.14, 160]} />
            <meshStandardMaterial color="#77787a" roughness={0.9} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** Reads what was drawn after the scene settles and publishes it. */
function StatsProbe({
  base,
  onStats,
}: {
  base: Omit<Stats, 'drawCalls' | 'frameTriangles' | 'textures' | 'textureMB'>;
  onStats: (s: Stats) => void;
}): null {
  const { gl, scene } = useThree();
  const frames = useRef(0);
  useFrame(() => {
    frames.current += 1;
    if (frames.current !== 12) return;
    const seen = new Set<Texture>();
    scene.traverse((o: Object3D) => {
      const material = (o as Mesh).material;
      const list = Array.isArray(material) ? material : material === undefined ? [] : [material];
      for (const m of list) {
        if (!(m instanceof MeshStandardMaterial)) continue;
        for (const t of [m.map, m.alphaMap, m.emissiveMap, m.roughnessMap, m.normalMap]) {
          if (t !== null) seen.add(t);
        }
      }
    });
    let bytes = 0;
    for (const t of seen) {
      const image = t.image as { width?: number; height?: number } | undefined;
      bytes += (image?.width ?? 0) * (image?.height ?? 0) * 4 * 1.33;
    }
    const stats: Stats = {
      ...base,
      drawCalls: gl.info.render.calls,
      frameTriangles: gl.info.render.triangles,
      textures: gl.info.memory.textures,
      textureMB: Math.round((bytes / 1024 / 1024) * 100) / 100,
    };
    window.__vehicleStats = stats;
    onStats(stats);
  }, 2);
  return null;
}

function Marks(): ReactElement {
  return (
    <div
      style={{
        minHeight: '100%',
        background: '#111214',
        color: '#ecebe6',
        padding: '24px',
        fontFamily: 'system-ui, sans-serif',
        boxSizing: 'border-box',
        overflow: 'auto',
        height: '100%',
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
          gap: '16px',
        }}
      >
        {VEHICLE_MAKERS.map((maker) => (
          <div
            key={maker.id}
            style={{ background: '#1b1c1f', borderRadius: '12px', padding: '16px' }}
          >
            <svg viewBox="0 0 100 100" width="88" height="88" style={{ display: 'block' }}>
              {maker.badge.shapes.map((shape, i) => {
                const fill = maker.palette[shape.fill];
                switch (shape.shape) {
                  case 'circle':
                    return <circle key={i} cx={shape.cx} cy={shape.cy} r={shape.r} fill={fill} />;
                  case 'ring':
                    return (
                      <circle
                        key={i}
                        cx={shape.cx}
                        cy={shape.cy}
                        r={shape.r}
                        fill="none"
                        stroke={fill}
                        strokeWidth={shape.width}
                      />
                    );
                  case 'rect':
                    return (
                      <rect
                        key={i}
                        x={shape.x}
                        y={shape.y}
                        width={shape.w}
                        height={shape.h}
                        rx={shape.rx ?? 0}
                        fill={fill}
                        transform={`rotate(${shape.rotate ?? 0} ${shape.x + shape.w / 2} ${shape.y + shape.h / 2})`}
                      />
                    );
                  default:
                    return (
                      <polygon
                        key={i}
                        points={shape.points.map(([x, y]) => `${x},${y}`).join(' ')}
                        fill={fill}
                      />
                    );
                }
              })}
            </svg>
            <div style={{ fontSize: '20px', fontWeight: 700, marginTop: '10px' }}>{maker.name}</div>
            <div style={{ fontSize: '14px', opacity: 0.7 }}>
              {maker.tier} · {maker.segments.slice(0, 3).join(', ')}
            </div>
            <div style={{ fontSize: '14px', marginTop: '6px' }}>{maker.tagline}</div>
            <div style={{ display: 'flex', gap: '4px', marginTop: '10px' }}>
              {makerLook(maker.id).paints.map((p) => (
                <span
                  key={p.name}
                  title={p.name}
                  style={{
                    width: '18px',
                    height: '18px',
                    borderRadius: '50%',
                    background: p.hex,
                    border: '1px solid #444',
                  }}
                />
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function Showroom(): ReactElement {
  const query = useMemo(() => readQuery(window.location.search), []);
  const design = designById(query.model) ?? VEHICLE_DESIGNS[0];
  const [stats, setStats] = useState<Stats | null>(null);
  const counts = useMemo(() => {
    const tris = { near: 0, mid: 0, far: 0 } as Record<Detail, number>;
    const meshes = { near: 0, mid: 0, far: 0 } as Record<Detail, number>;
    const ms = { near: 0, mid: 0, far: 0 } as Record<Detail, number>;
    if (design === undefined) return { tris, meshes, ms };
    for (const detail of ['near', 'mid', 'far'] as const) {
      const t0 = performance.now();
      const car = buildVehicle(design, { detail });
      ms[detail] = Math.round(performance.now() - t0);
      tris[detail] = car.triangles;
      meshes[detail] = car.meshes;
    }
    return { tris, meshes, ms };
  }, [design]);
  if (query.view === 'marks') return <Marks />;
  if (design === undefined) return <div />;
  const makerName = vehicleMakerById(design.maker)?.name ?? design.maker;
  const cars: ReactElement[] = [];
  if (query.view === 'lineup') {
    VEHICLE_DESIGNS.forEach((d, i) => {
      const x = (i - (VEHICLE_DESIGNS.length - 1) / 2) * 2.7;
      cars.push(
        <Car
          key={d.id}
          design={d}
          detail="near"
          paint={query.paint}
          lamps={query.lamps}
          light={query.light}
          position={[x, 0, 0]}
          yaw={0.5}
        />,
      );
    });
  } else if (query.view === 'street') {
    const state = lampState(query.lamps, query.light);
    cars.push(
      <TrafficStreet
        key="street"
        lamps={{ lights: state.lights, brake: state.brake }}
        night={query.light !== 'day'}
        wet={query.light === 'wet'}
      />,
    );
  } else if (query.view === 'identity') {
    cars.push(<IdentitySheet key="identity" lamps={lampState(query.lamps, query.light)} />);
  } else if (query.view === 'lods') {
    (['near', 'mid', 'far'] as const).forEach((detail, i) => {
      cars.push(
        <Car
          key={detail}
          design={design}
          detail={detail}
          paint={query.paint}
          lamps={query.lamps}
          light={query.light}
          position={[(1 - i) * 2.7, 0, 0]}
          yaw={0.5}
        />,
      );
    });
  } else {
    cars.push(
      <Car
        key="car"
        design={design}
        detail={query.view === 'interior' ? 'near' : query.detail}
        paint={query.paint}
        lamps={query.lamps}
        light={query.light}
      />,
    );
  }
  return (
    <div style={{ position: 'fixed', inset: 0 }}>
      <Canvas
        shadows={{ type: PCFShadowMap }}
        dpr={[1, 2]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        camera={{ fov: 34, position: [4, 1.2, 4.4] }}
      >
        <Stage light={query.light} road={query.view === 'street'} />
        {cars}
        <CameraRig query={query} design={design} />
        <Bloom on={query.light !== 'day'} />
        <StatsProbe
          base={{
            model: design.id,
            detail: query.detail,
            view: query.view,
            light: query.light,
            trianglesByDetail: counts.tris,
            meshesByDetail: counts.meshes,
            buildMs: counts.ms,
          }}
          onStats={setStats}
        />
      </Canvas>
      <div
        data-testid="showroom-card"
        style={{
          position: 'absolute',
          left: 'max(12px, env(safe-area-inset-left))',
          top: '10px',
          padding: '8px 12px',
          borderRadius: '10px',
          background: 'rgba(12,13,15,0.72)',
          color: '#ecebe6',
          fontFamily: 'system-ui, sans-serif',
          fontSize: '14px',
          lineHeight: 1.35,
          pointerEvents: 'none',
        }}
      >
        <div style={{ fontWeight: 700 }}>
          {query.view === 'identity'
            ? 'Every maker, one kit'
            : query.view === 'street'
              ? 'Traffic, middle and far distance'
              : `${makerName} ${design.name}`}
        </div>
        <div style={{ opacity: 0.75 }}>
          {query.view === 'identity'
            ? 'Fronts above, rears below.'
            : query.view === 'street'
              ? 'A test street: parked rows in bays, one lane each way.'
              : design.blurb}
        </div>
        {stats !== null && (
          <div style={{ opacity: 0.6, fontSize: '14px' }}>
            {counts.tris.near.toLocaleString()} / {counts.tris.mid.toLocaleString()} /{' '}
            {counts.tris.far.toLocaleString()} tris · {stats.drawCalls} calls
          </div>
        )}
      </div>
    </div>
  );
}
