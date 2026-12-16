/**
 * One of the city's hero hubs on screen (`HUBS` in content): its hall and
 * roof, its glass front lit in the hub's own colour at night, the lit name
 * on a band over the canopy, the line of light along the canopy's edge and
 * the pools it throws on the walk, the kerb's job signs, the taxis, buses
 * and coaches at the kerb, and raccoon travellers with their bags.
 *
 * The airport's materials are shared; the glass, the canopy's light and the
 * cladding's tint are the hub's own, so each front glows its own colour.
 */

import { useEffect, useMemo } from 'react';
import {
  CanvasTexture,
  Color,
  DoubleSide,
  MeshStandardMaterial,
  SRGBColorSpace,
  type BufferGeometry,
  type Material,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  hubLaneZ,
  type HubDef,
  type HubVehicle,
  type StanderDef,
  type VehicleKindId,
} from '@roomate/content';
import { structureMaterials } from '../airport/buildings/structureMaterials.ts';
import type { StructureSlot } from '../airport/buildings/structure.ts';
import { paintClockFace } from '../airport/brand/airportSigns.ts';
import { Posted } from '../people/PlacePeople.tsx';
import { VehicleFleetMesh, useFleetHandle } from '../vehicle/VehicleFleet.tsx';
import type { DrawnVehicle } from '../vehicle/drawn.ts';
import { archEnd, buildHub } from './hubGeometry.ts';
import { paintHubJob, paintHubName } from './hubSigns.ts';

const LETTER_PX = 64;

const KIND: Readonly<Record<HubVehicle['kind'], VehicleKindId>> = {
  taxi: 'flagcar',
  bus: 'city-bus',
  coach: 'coach',
  car: 'sedan',
};

/** The bag sizes, metres: width, height, depth. */
const BAG: Readonly<
  Record<
    NonNullable<HubDef['travellers'][number]['bag']>['kind'],
    readonly [number, number, number]
  >
> = {
  check: [0.46, 0.68, 0.28],
  cabin: [0.36, 0.52, 0.22],
  duffel: [0.56, 0.28, 0.3],
  backpack: [0.3, 0.42, 0.18],
};

function useCanvasTexture(
  width: number,
  height: number,
  paint: (canvas: HTMLCanvasElement) => void,
): CanvasTexture {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(2, Math.round(width));
    canvas.height = Math.max(2, Math.round(height));
    paint(canvas);
    const made = new CanvasTexture(canvas);
    made.colorSpace = SRGBColorSpace;
    made.anisotropy = 8;
    return made;
  }, [width, height, paint]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

/** The hub's own materials over the shared ones: its glass, its light, its cladding. */
function useHubMaterials(hub: HubDef, night: boolean): ReadonlyMap<StructureSlot, Material> {
  const own = useMemo(() => {
    const shared = structureMaterials();
    const glass = new MeshStandardMaterial({
      color: '#86aabb',
      metalness: 0.45,
      roughness: 0.08,
      transparent: true,
      opacity: 0.82,
      side: DoubleSide,
    });
    const lit = new MeshStandardMaterial({
      color: hub.colours.line,
      emissive: hub.colours.line,
      emissiveIntensity: 1.6,
      toneMapped: false,
    });
    const base = shared.get('cladding');
    const cladding =
      base instanceof MeshStandardMaterial ? base.clone() : new MeshStandardMaterial();
    cladding.color = new Color(hub.colours.cladding).multiplyScalar(1.6);
    cladding.side = DoubleSide;
    const white = new MeshStandardMaterial({ color: '#eceeee', roughness: 0.45, side: DoubleSide });
    const map = new Map(shared);
    map.set('glass', glass);
    map.set('lit', lit);
    map.set('cladding', cladding);
    map.set('white', white);
    return { map, glass, lit, cladding, white };
  }, [hub]);
  useEffect(() => {
    own.glass.emissive.set(night ? hub.colours.glass : '#0b1418');
    own.glass.emissiveIntensity = night ? 0.9 : 1;
  }, [own, night, hub]);
  useEffect(
    () => () => {
      own.glass.dispose();
      own.lit.dispose();
      own.cladding.dispose();
      own.white.dispose();
    },
    [own],
  );
  return own.map;
}

function HubBuilding({
  hub,
  night,
}: {
  readonly hub: HubDef;
  readonly night: boolean;
}): React.JSX.Element {
  const parts = useMemo(() => buildHub(hub).build(), [hub]);
  const materials = useHubMaterials(hub, night);
  useEffect(
    () => () => {
      for (const g of parts.values()) g.dispose();
    },
    [parts],
  );
  const glass = materials.get('glass');
  const lunette = useMemo<BufferGeometry | null>(
    () =>
      hub.roof === 'arch'
        ? archEnd(
            -hub.hall.length / 2,
            hub.hall.length / 2,
            0.1,
            hub.hall.height,
            hub.hall.length * 0.32,
          )
        : null,
    [hub],
  );
  useEffect(() => () => lunette?.dispose(), [lunette]);
  return (
    <group name={`hub-${hub.id}`}>
      {[...parts].map(([slot, geometry]) => {
        const material = materials.get(slot);
        return material === undefined ? null : (
          <mesh
            key={slot}
            geometry={geometry}
            material={material}
            castShadow={slot !== 'glass' && slot !== 'lit'}
            receiveShadow
          />
        );
      })}
      {/* The glass front, floor to the roof's line. */}
      {glass === undefined ? null : (
        <mesh position={[0, hub.hall.height / 2, 0]} material={glass}>
          <planeGeometry args={[hub.hall.length, hub.hall.height]} />
        </mesh>
      )}
      {lunette === null || glass === undefined ? null : (
        <mesh geometry={lunette} material={glass} />
      )}
      {hub.id === 'harbourlight' ? (
        <mesh
          position={[0, -0.5, -hub.hall.depth - 14 - 300]}
          rotation-x={-Math.PI / 2}
          receiveShadow
        >
          <planeGeometry args={[1400, 600]} />
          <meshStandardMaterial color="#2e6f7e" metalness={0.35} roughness={0.12} />
        </mesh>
      ) : null}
    </group>
  );
}

/** The lit name on a charcoal band standing on the canopy, facing the road. */
function NameBand({
  hub,
  night,
}: {
  readonly hub: HubDef;
  readonly night: boolean;
}): React.JSX.Element {
  const width = Math.min(hub.hall.length * 0.62, 34);
  const height = width / 12;
  const paint = useMemo(
    () => (canvas: HTMLCanvasElement) => paintHubName(canvas, hub, night),
    [hub, night],
  );
  const texture = useCanvasTexture(width * LETTER_PX, height * LETTER_PX, paint);
  const y = hub.canopy.height + 0.2;
  const z = hub.canopy.depth - 0.6;
  const legs = 0.5;
  return (
    <group position={[0, y, z]} name={`hub-${hub.id}-name`}>
      <mesh position={[0, legs + height / 2, 0]} castShadow>
        <boxGeometry args={[width + 1.2, height + 0.6, 0.35]} />
        <meshStandardMaterial color="#202327" metalness={0.5} roughness={0.45} />
      </mesh>
      <mesh position={[0, legs + height / 2, 0.19]}>
        <planeGeometry args={[width, height]} />
        <meshBasicMaterial
          map={texture}
          transparent
          alphaTest={0.08}
          toneMapped={false}
          color={night ? '#ffffff' : '#e9e6de'}
        />
      </mesh>
      <mesh position={[0, legs + 0.06, 0.19]}>
        <boxGeometry args={[width + 1.2, 0.06, 0.02]} />
        <meshBasicMaterial color={night ? hub.colours.line : '#c9c3b6'} toneMapped={false} />
      </mesh>
      {[-0.42, 0, 0.42].map((k) => (
        <mesh key={k} position={[k * width, legs / 2, 0]}>
          <boxGeometry args={[0.3, legs, 0.3]} />
          <meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} />
        </mesh>
      ))}
    </group>
  );
}

/** The canopy's edge: a line of the hub's light, and soft pools on the walk at night. */
function CanopyLight({
  hub,
  night,
}: {
  readonly hub: HubDef;
  readonly night: boolean;
}): React.JSX.Element {
  const pool = useCanvasTexture(128, 128, paintPool);
  const length = hub.hall.length * 0.9;
  const spots = useMemo(() => {
    const out: number[] = [];
    for (let x = -length / 2 + 3; x <= length / 2 - 3; x += 6) out.push(x);
    return out;
  }, [length]);
  return (
    <group name={`hub-${hub.id}-canopy-light`}>
      <mesh position={[0, hub.canopy.height - 0.24, hub.canopy.depth - 0.05]}>
        <boxGeometry args={[length, 0.08, 0.1]} />
        <meshBasicMaterial color={night ? hub.colours.line : '#d9d6cf'} toneMapped={false} />
      </mesh>
      {night
        ? spots.map((x) => (
            <mesh key={x} position={[x, 0.2, hub.canopy.depth * 0.55]} rotation-x={-Math.PI / 2}>
              <planeGeometry args={[4.2, 4.2]} />
              <meshBasicMaterial
                map={pool}
                color={hub.colours.line}
                transparent
                opacity={0.42}
                depthWrite={false}
                toneMapped={false}
              />
            </mesh>
          ))
        : null}
      {night ? (
        <pointLight
          position={[0, hub.canopy.height - 0.6, hub.canopy.depth * 0.5]}
          color={hub.colours.line}
          intensity={60}
          distance={hub.hall.length * 0.7}
          decay={1.4}
        />
      ) : null}
    </group>
  );
}

function paintPool(canvas: HTMLCanvasElement): void {
  const g = canvas.getContext('2d');
  if (g === null) return;
  const glow = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  glow.addColorStop(0, 'rgba(255,255,255,1)');
  glow.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  glow.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = glow;
  g.fillRect(0, 0, 128, 128);
}

/** Two totems on the kerb with the hub's job on both faces. */
function JobSigns({ hub }: { readonly hub: HubDef }): React.JSX.Element {
  const paint = useMemo(() => (canvas: HTMLCanvasElement) => paintHubJob(canvas, hub), [hub]);
  const texture = useCanvasTexture(512, 96, paint);
  const xs = [-hub.hall.length * 0.3, hub.hall.length * 0.3];
  return (
    <group name={`hub-${hub.id}-job`}>
      {xs.map((x) => (
        <group key={x} position={[x, 0.18, hub.kerbZ - 0.9]}>
          <mesh position={[0, 1.3, 0]} castShadow>
            <boxGeometry args={[0.12, 2.6, 0.12]} />
            <meshStandardMaterial color="#2a2d31" metalness={0.5} roughness={0.45} />
          </mesh>
          {[0, Math.PI].map((turn) => (
            <mesh key={turn} position={[0, 2.35, 0]} rotation-y={turn}>
              <planeGeometry args={[2.4, 0.45]} />
              <meshBasicMaterial map={texture} toneMapped={false} side={DoubleSide} />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

/** Central's clock in the arch's lunette, its hands at the hour. */
function ArchClock({
  hub,
  minute,
}: {
  readonly hub: HubDef;
  readonly minute: number;
}): React.JSX.Element | null {
  const paint = useMemo(
    () => (canvas: HTMLCanvasElement) => paintClockFace(canvas, minute, '#f4efe4', '#1d1f22'),
    [minute],
  );
  const texture = useCanvasTexture(256, 256, paint);
  if (hub.roof !== 'arch') return null;
  const y = hub.hall.height + hub.hall.length * 0.32 * 0.55;
  return (
    <group position={[0, y, 0.5]} name="hub-central-clock">
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[3.1, 3.1, 0.3, 48]} />
        <meshStandardMaterial color="#e6e1d6" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0, 0.17]}>
        <circleGeometry args={[2.8, 48]} />
        <meshBasicMaterial map={texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

function HubVehicles({
  hub,
  night,
}: {
  readonly hub: HubDef;
  readonly night: boolean;
}): React.JSX.Element {
  const handle = useFleetHandle();
  const kinds = useMemo(() => [...new Set(hub.vehicles.map((v) => KIND[v.kind]))], [hub]);
  useEffect(() => {
    const parked: DrawnVehicle[] = hub.vehicles.map((v) => ({
      x: v.x,
      z: hubLaneZ(hub, v.lane),
      facing: -Math.PI / 2,
      kindId: KIND[v.kind],
      colour: v.colour,
      ...(night ? { lamps: { head: 1, tail: 1, indicator: 'none' as const, reverse: false } } : {}),
    }));
    let frame = 0;
    /* Kinds are built one a frame: keep writing until every one is drawn. */
    const write = (): void => {
      handle.current?.write(parked, 0, parked.length);
      frame += 1;
      if (frame < 90) id = requestAnimationFrame(write);
    };
    let id = requestAnimationFrame(write);
    return () => cancelAnimationFrame(id);
  }, [handle, hub, night]);
  return (
    <VehicleFleetMesh
      capacity={Math.max(1, hub.vehicles.length)}
      handle={handle}
      prepare={kinds}
      sky={night ? 'night' : 'day'}
    />
  );
}

/** The travellers on the walk, each with their bag at their side. */
function HubTravellers({ hub }: { readonly hub: HubDef }): React.JSX.Element {
  const defs = useMemo<StanderDef[]>(
    () =>
      hub.travellers.map((t, i) => ({
        id: `${hub.id}-${String(i)}`,
        model: t.model,
        x: t.x,
        z: t.z,
        facing: t.facing,
        busy: t.busy,
      })),
    [hub],
  );
  const bag = useMemo(() => new RoundedBoxGeometry(1, 1, 1, 2, 0.08), []);
  useEffect(() => () => bag.dispose(), [bag]);
  return (
    <group position-y={0.18} name={`hub-${hub.id}-travellers`}>
      {defs.map((def) => (
        <Posted key={def.id} def={def} />
      ))}
      {hub.travellers.map((t, i) => {
        if (t.bag === undefined) return null;
        const [w, h, d] = BAG[t.bag.kind];
        const yaw = (t.facing * Math.PI) / 180;
        /* At the traveller's right hand: half a metre to their side. */
        const x = t.x + Math.cos(yaw) * -0.5;
        const z = t.z + Math.sin(yaw) * 0.5;
        return (
          <mesh
            key={i}
            geometry={bag}
            position={[x, h / 2 + 0.04, z]}
            rotation-y={yaw}
            scale={[w, h, d]}
            castShadow
          >
            <meshStandardMaterial color={t.bag.colour} roughness={0.5} metalness={0.1} />
          </mesh>
        );
      })}
    </group>
  );
}

export function HubScene({
  hub,
  night,
  minute,
}: {
  readonly hub: HubDef;
  readonly night: boolean;
  readonly minute: number;
}): React.JSX.Element {
  return (
    <group name={`hub-scene-${hub.id}`}>
      <HubBuilding hub={hub} night={night} />
      <NameBand hub={hub} night={night} />
      <CanopyLight hub={hub} night={night} />
      <JobSigns hub={hub} />
      <ArchClock hub={hub} minute={minute} />
      <HubVehicles hub={hub} night={night} />
      <HubTravellers hub={hub} />
    </group>
  );
}
