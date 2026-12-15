/**
 * The planting harness at `/landscape.html`: the five showcase homes'
 * surroundings, each planted entirely through `showcasePlanting`, seen from
 * low third-person cameras. A developer tool like `world.html`, not a screen
 * in the game: it is where the library is shot beside the references, by
 * day and by night, in each climate band.
 *
 * `?scene=kit|larkhill|compound|high-rise|penthouse` (kit: Lane 10's real buildings),
 * `?band=temperate|warm-coast|snowy-north`, `?hour=13`,
 * `?weather=bright|overcast|rain`, `?cam=` one of the scene's cameras.
 */

import { useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { LIGHTING, type ClimateBand, type WeatherId } from '@roomate/content';
import { OutdoorLight, outdoorSky } from '../../OutdoorLight.tsx';
import { Lawns } from '../Lawns.tsx';
import { Planting } from '../Planting.tsx';
import { registerPerf } from './perf.ts';
import { KitBuildings } from './KitBuildings.tsx';
import { SCENES, type Mass, type SceneId } from './scenes.ts';
import '../../preview/preview.css';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

function Block({
  mass,
  night,
}: {
  readonly mass: Mass;
  readonly night: boolean;
}): React.JSX.Element {
  const b = mass.bounds;
  const lit = mass.glass === true && night;
  return (
    <mesh position={[(b.minX + b.maxX) / 2, (mass.y0 + mass.y1) / 2, (b.minZ + b.maxZ) / 2]}>
      <boxGeometry args={[b.maxX - b.minX, mass.y1 - mass.y0, b.maxZ - b.minZ]} />
      <meshLambertMaterial
        color={lit ? '#f1c27a' : mass.colour}
        emissive={lit ? '#8a5a22' : '#000000'}
        {...(mass.opacity === undefined ? {} : { transparent: true, opacity: mass.opacity })}
      />
    </mesh>
  );
}

function PerfProbe(): null {
  const gl = useThree((state) => state.gl);
  registerPerf(gl);
  return null;
}

export function LandscapePreview(): React.JSX.Element {
  const bandAsked = query('band');
  const band: ClimateBand =
    bandAsked === 'warm-coast' || bandAsked === 'snowy-north' ? bandAsked : 'temperate';
  const hour = Number(query('hour') ?? '13');
  const weatherAsked = query('weather');
  const weather: WeatherId =
    weatherAsked === 'overcast' || weatherAsked === 'rain' ? weatherAsked : 'bright';
  const sceneAsked = query('scene');
  const sceneId: SceneId =
    sceneAsked !== null && sceneAsked in SCENES ? (sceneAsked as SceneId) : 'larkhill';
  const scene = useMemo(() => SCENES[sceneId](band), [sceneId, band]);
  const cameras = Object.values(scene.cameras);
  const cam = scene.cameras[query('cam') ?? ''] ??
    cameras[0] ?? { position: [0, 3, -10], aim: [0, 1, 0] };
  const night = hour >= 19 || hour < 6;
  const backdrop = useMemo(() => outdoorSky(hour, weather), [hour, weather]);

  return (
    <div className="preview" data-testid="landscape-preview" data-plants={scene.plants.length}>
      <Canvas
        dpr={[1, 2]}
        gl={{
          antialias: true,
          toneMapping: NeutralToneMapping,
          toneMappingExposure: LIGHTING.exposure,
        }}
        camera={{
          fov: 50,
          near: 0.2,
          far: 900,
          position: [cam.position[0], cam.position[1], cam.position[2]],
        }}
        onCreated={({ camera }) => camera.lookAt(cam.aim[0], cam.aim[1], cam.aim[2])}
      >
        <PerfProbe />
        <OutdoorLight hours={hour} weather={weather} />
        {/* On the scene itself: `OutdoorLight` attaches its own background
            and fog to its group, where three does not read them. */}
        <color attach="background" args={[backdrop.behind]} />
        <fog
          attach="fog"
          args={[backdrop.behind.getHex(), backdrop.fogNear * 1.6, backdrop.fogFar * 1.6]}
        />
        {/* Land past the site, so every view ends in ground, never void. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
          <planeGeometry args={[1200, 1200]} />
          <meshLambertMaterial color="#6f8a55" />
        </mesh>
        {scene.kit === undefined ? null : (
          <KitBuildings buildings={scene.kit} night={night ? 1 : 0} />
        )}
        {scene.masses.map((mass, i) => (
          <Block key={i} mass={mass} night={night} />
        ))}
        {scene.water.map((water, i) => (
          <mesh
            key={`w${i}`}
            position={[
              (water.bounds.minX + water.bounds.maxX) / 2,
              water.y,
              (water.bounds.minZ + water.bounds.maxZ) / 2,
            ]}
          >
            <boxGeometry
              args={[
                water.bounds.maxX - water.bounds.minX,
                0.04,
                water.bounds.maxZ - water.bounds.minZ,
              ]}
            />
            <meshLambertMaterial color="#3f9fb4" emissive={night ? '#0d3a48' : '#000000'} />
          </mesh>
        ))}
        {scene.lamps.map((lamp) => (
          <group key={`${lamp.x}:${lamp.z}`} position={[lamp.x, 0, lamp.z]}>
            <mesh position={[0, 2.6, 0]}>
              <cylinderGeometry args={[0.06, 0.08, 5.2, 8]} />
              <meshLambertMaterial color="#2e3134" />
            </mesh>
            <mesh position={[0, 5.15, 0]}>
              <boxGeometry args={[0.5, 0.12, 0.22]} />
              <meshLambertMaterial color="#2e3134" emissive={night ? '#ffd28a' : '#000000'} />
            </mesh>
            {night ? (
              <pointLight
                position={[0, 4.9, 0]}
                color="#ffd59a"
                intensity={30}
                distance={18}
                decay={1.6}
              />
            ) : null}
          </group>
        ))}
        <Lawns lawns={scene.lawns} />
        <Planting plants={scene.plants} weather={weather} />
      </Canvas>
    </div>
  );
}
