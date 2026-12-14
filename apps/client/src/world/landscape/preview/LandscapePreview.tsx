/**
 * The planting harness at `/landscape.html`: a residential street in the
 * image-2 style, planted entirely through the placement API, seen from a
 * low third-person camera. A developer tool like `world.html`, not a screen
 * in the game: it is where the library is shot beside the references, by
 * day and by night, in each climate band.
 *
 * `?band=temperate|warm-coast|snowy-north`, `?hour=13`, `?weather=bright|overcast|rain`,
 * `?cam=street|garden|pool|high`.
 */

import { useMemo } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { NeutralToneMapping } from 'three';
import { LIGHTING, type ClimateBand, type WeatherId } from '@roomate/content';
import type { Bounds } from '@roomate/world';
import { OutdoorLight, outdoorSky } from '../../OutdoorLight.tsx';
import { Lawns } from '../Lawns.tsx';
import { Planting } from '../Planting.tsx';
import { residentialStreet, type StreetHouse } from './residentialStreet.ts';
import { registerPerf } from './perf.ts';
import '../../preview/preview.css';

function query(name: string): string | null {
  return new URLSearchParams(window.location.search).get(name);
}

const CAMERAS = {
  street: { position: [-86, 4.4, -1.2], aim: [-44, 1.6, 6.5] },
  garden: { position: [-66, 1.9, 5.2], aim: [-52, 2.4, 14] },
  pool: { position: [-64, 4.8, 9.5], aim: [-53, 1.4, 19] },
  high: { position: [-95, 26, -26], aim: [-30, 0, 10] },
} as const;

type Box = Bounds & { readonly y0: number; readonly y1: number };

function Slab({
  box,
  colour,
  emissive,
}: {
  readonly box: Box;
  readonly colour: string;
  readonly emissive?: string;
}): React.JSX.Element {
  return (
    <mesh position={[(box.minX + box.maxX) / 2, (box.y0 + box.y1) / 2, (box.minZ + box.maxZ) / 2]}>
      <boxGeometry args={[box.maxX - box.minX, box.y1 - box.y0, box.maxZ - box.minZ]} />
      <meshLambertMaterial color={colour} {...(emissive === undefined ? {} : { emissive })} />
    </mesh>
  );
}

const lift = (b: Bounds, y0: number, y1: number): Box => ({ ...b, y0, y1 });

/**
 * Stand-in massing in the image-2 language: a charcoal stone ground storey,
 * a cream upper storey cantilevered towards the street, black-framed glass,
 * a thin dark parapet, a garage with a terrace and a glass rail over it.
 */
function House({
  house,
  night,
}: {
  readonly house: StreetHouse;
  readonly night: boolean;
}): React.JSX.Element {
  const f = house.footprint;
  const side = house.north ? 1 : -1;
  const front = house.north ? f.minZ : f.maxZ;
  const storey = 3.1;
  const top = storey * house.storeys;
  const glass = night ? '#f1c27a' : '#2b3136';
  const glow = night ? '#8a5a22' : '#000000';
  const upper: Bounds = {
    minX: f.minX + 1.2,
    maxX: house.terrace.minX,
    minZ: house.north ? f.minZ - 1 : f.minZ + 1,
    maxZ: house.north ? f.maxZ - 1 : f.maxZ + 1,
  };
  const out = (z: number): number => front - side * z;
  const pane = (x0: number, x1: number, y0: number, y1: number, z: number): Box => ({
    minX: x0,
    maxX: x1,
    minZ: Math.min(out(z), out(z + 0.06)),
    maxZ: Math.max(out(z), out(z + 0.06)),
    y0,
    y1,
  });
  const upperFront = house.north ? upper.minZ : upper.maxZ;
  return (
    <group>
      <Slab box={lift({ ...f, maxX: house.terrace.minX }, 0, storey)} colour="#4a4b4d" />
      <Slab box={lift(house.terrace, 0, storey)} colour="#55575a" />
      <Slab box={lift(upper, storey, top)} colour="#ddd3c0" />
      <Slab
        box={lift(
          {
            ...upper,
            minX: upper.minX - 0.1,
            maxX: upper.maxX + 0.1,
            minZ: upper.minZ - 0.1,
            maxZ: upper.maxZ + 0.1,
          },
          top,
          top + 0.22,
        )}
        colour="#2a2b2d"
      />
      {/* Garage door and front door. */}
      <Slab
        box={pane(house.terrace.minX + 0.5, house.terrace.maxX - 0.5, 0, 2.4, 0.03)}
        colour="#2f3134"
      />
      <Slab box={pane(house.door.x - 0.55, house.door.x + 0.55, 0, 2.3, 0.03)} colour="#1f2022" />
      {/* Ground floor glazing beside the door. */}
      <Slab
        box={pane(f.minX + 0.9, house.door.x - 1.2, 0.5, 2.6, 0.03)}
        colour={glass}
        emissive={glow}
      />
      {/* The upper storey's big corner window. */}
      <Slab
        box={{
          minX: upper.minX + 1,
          maxX: upper.minX + 4.6,
          minZ: Math.min(upperFront - side * 0.04, upperFront - side * 0.1),
          maxZ: Math.max(upperFront - side * 0.04, upperFront - side * 0.1),
          y0: storey + 0.6,
          y1: top - 0.5,
        }}
        colour={glass}
        emissive={glow}
      />
      <Slab
        box={{
          minX: upper.maxX - 4,
          maxX: upper.maxX - 1,
          minZ: Math.min(upperFront - side * 0.04, upperFront - side * 0.1),
          maxZ: Math.max(upperFront - side * 0.04, upperFront - side * 0.1),
          y0: storey + 0.9,
          y1: storey + 2.5,
        }}
        colour={glass}
        emissive={glow}
      />
      {/* Terrace rail: glass on a dark edge. */}
      <mesh position={[(house.terrace.minX + house.terrace.maxX) / 2, storey + 0.55, out(0.05)]}>
        <boxGeometry args={[house.terrace.maxX - house.terrace.minX, 1.1, 0.04]} />
        <meshLambertMaterial color="#a9c3c8" transparent opacity={0.35} />
      </mesh>
      <Slab
        box={pane(house.terrace.minX, house.terrace.maxX, storey - 0.05, storey + 0.12, 0)}
        colour="#2a2b2d"
      />
    </group>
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
  const camAsked = query('cam');
  const cam =
    CAMERAS[
      camAsked === 'garden' || camAsked === 'pool' || camAsked === 'high' ? camAsked : 'street'
    ];
  const street = useMemo(() => residentialStreet(band), [band]);
  const night = hour >= 19 || hour < 6;
  const backdrop = useMemo(() => outdoorSky(hour, weather), [hour, weather]);
  const lamps = useMemo(() => {
    const out: { x: number; z: number }[] = [];
    for (let x = -84; x <= 84; x += 26) {
      out.push({ x, z: 4.4 }, { x: x + 13, z: -4.4 });
    }
    return out;
  }, []);

  return (
    <div className="preview" data-testid="landscape-preview" data-plants={street.plants.length}>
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
          far: 700,
          position: [cam.position[0], cam.position[1], cam.position[2]],
        }}
        onCreated={({ camera }) => camera.lookAt(cam.aim[0], cam.aim[1], cam.aim[2])}
      >
        <PerfProbe />
        <OutdoorLight hours={hour} weather={weather} />
        {/* On the scene itself: `OutdoorLight` attaches its own background
            and fog to its group, where three does not read them. */}
        <color attach="background" args={[backdrop.behind]} />
        <fog attach="fog" args={[backdrop.behind.getHex(), backdrop.fogNear, backdrop.fogFar]} />
        {/* Land past the street, so the view ends in ground, never void. */}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]}>
          <planeGeometry args={[900, 900]} />
          <meshLambertMaterial color="#6f8a55" />
        </mesh>
        <Slab box={lift(street.road, -0.02, 0)} colour="#55585a" />
        {street.kerbs.map((kerb, i) => (
          <Slab key={`k${i}`} box={lift(kerb, -0.02, 0.13)} colour="#b9b8b2" />
        ))}
        {street.pavements.map((pavement, i) => (
          <Slab key={`p${i}`} box={lift(pavement, -0.02, 0.1)} colour="#a9a8a2" />
        ))}
        {street.houses.map((house) => (
          <group key={house.id}>
            <Slab box={lift(house.drive, 0, 0.11)} colour="#c4c1b8" />
            <Slab
              box={lift(
                {
                  minX: house.door.x - 0.7,
                  maxX: house.door.x + 0.7,
                  minZ: Math.min(house.door.z, house.north ? 7.3 : -7.3),
                  maxZ: Math.max(house.door.z, house.north ? 7.3 : -7.3),
                },
                0,
                0.08,
              )}
              colour="#bdb9ae"
            />
            <House house={house} night={night} />
          </group>
        ))}
        {/* The pool: coping and water. */}
        <Slab
          box={lift(
            {
              minX: street.pool.minX - 0.4,
              maxX: street.pool.maxX + 0.4,
              minZ: street.pool.minZ - 0.4,
              maxZ: street.pool.maxZ + 0.4,
            },
            0,
            0.06,
          )}
          colour="#d9d4c6"
        />
        <Slab
          box={lift(street.pool, 0, 0.08)}
          colour="#3f9fb4"
          {...(night ? { emissive: '#0d3a48' } : {})}
        />
        {lamps.map((lamp) => (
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
        <Lawns lawns={street.lawns} />
        <Planting plants={street.plants} weather={weather} />
      </Canvas>
    </div>
  );
}
