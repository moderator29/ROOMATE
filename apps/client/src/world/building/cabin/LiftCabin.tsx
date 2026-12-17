/**
 * Inside Number 14's lift, and the landing outside its doors.
 *
 * A finished car, at the founder's bar: a mirror across the back wall,
 * a steel handrail on three sides, oak panels in steel frames, a stone
 * floor with a steel sill, a soft ceiling light behind a diffuser, and the
 * button panel on the side wall at a raccoon's reach. Every moving or lit
 * part reads the car's machine (`cabinCar.ts`): the doors slide as far as
 * the machine opens them, a button glows while its call stands, and the
 * indicators over the door and on the panel count the floors as they pass.
 *
 * The landing is dressed for the floor the car stands at: the ground-floor
 * lobby on terrazzo, or the third-floor landing on carpet, each with its
 * floor painted big on the wall. Origin: the middle of the door sill, floor
 * level; the car is behind it (negative z), the landing in front.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { MeshReflectorMaterial } from '@react-three/drei';
import { DoubleSide, Path, Shape, type Group, type Mesh, type MeshStandardMaterial } from 'three';
import { LIFT } from '@roomate/content';
import { playSound } from '../../../audio/bus.ts';
import { buttonLit, cabinDirection, cabinDisplay, stepCabin, type CabinCar } from './cabinCar.ts';
import {
  carpet,
  drawDigits,
  engraved,
  landingSign,
  liveFace,
  oakPanel,
  stoneFloor,
  terrazzo,
} from './cabinLook.ts';

const W = LIFT.carWidth;
const D = LIFT.carDepth;
const H = LIFT.carHeight;
const DOOR_W = LIFT.doorWidth;
const DOOR_H = LIFT.doorHeight;
/** Raccoon reach: the panel's buttons sit lower than a person's lift would put them. */
const PANEL_Y = 0.98;
const PANEL_Z = -0.36;
const BUTTON_STEP = 0.075;
/** Where the panel is, in the car's frame, for a raccoon to reach for. */
export const CABIN_PANEL = { x: W / 2 - 0.02, y: PANEL_Y, z: PANEL_Z } as const;

const STEEL = { color: '#d0d3d7', metalness: 0.65, roughness: 0.3 } as const;
const DARK_STEEL = { color: '#6d7176', metalness: 0.8, roughness: 0.4 } as const;
const GLOW = '#ffb547';

function Steel({
  size,
  at,
  dark = false,
}: {
  readonly size: readonly [number, number, number];
  readonly at: readonly [number, number, number];
  readonly dark?: boolean;
}): React.JSX.Element {
  return (
    <mesh position={[...at]}>
      <boxGeometry args={[...size]} />
      <meshStandardMaterial {...(dark ? DARK_STEEL : STEEL)} />
    </mesh>
  );
}

/** True once the display face is loaded, so painted words are in the game's own type. */
function useFonts(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    document.fonts.load('700 100px "Baloo 2"').then(
      () => {
        if (live) setReady(true);
      },
      () => {
        if (live) setReady(true);
      },
    );
    return () => {
      live = false;
    };
  }, []);
  return ready;
}

/** A handrail along one wall, on two standoffs. */
function Rail({
  from,
  to,
}: {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
}): React.JSX.Element {
  const [x0, z0] = from;
  const [x1, z1] = to;
  const length = Math.hypot(x1 - x0, z1 - z0);
  const yaw = Math.atan2(x1 - x0, z1 - z0);
  const y = 0.82;
  return (
    <group position={[(x0 + x1) / 2, y, (z0 + z1) / 2]} rotation-y={yaw}>
      <mesh rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.019, 0.019, length, 16]} />
        <meshStandardMaterial color="#e2e4e6" metalness={0.95} roughness={0.18} />
      </mesh>
      {[-0.42, 0.42].map((k) => (
        <mesh key={k} position={[0, 0, k * length]} rotation-z={Math.PI / 2}>
          <cylinderGeometry args={[0.011, 0.011, 0.11, 10]} />
          <meshStandardMaterial color="#c9ccd0" metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
    </group>
  );
}

/** One oak panel in a steel frame, on a wall facing `normal`. */
function Panel({
  at,
  size,
  yaw,
  oak,
}: {
  readonly at: readonly [number, number, number];
  readonly size: readonly [number, number];
  readonly yaw: number;
  readonly oak: ReturnType<typeof oakPanel>;
}): React.JSX.Element {
  return (
    <group position={[...at]} rotation-y={yaw}>
      <mesh>
        <planeGeometry args={[...size]} />
        <meshStandardMaterial map={oak} roughness={0.55} metalness={0} />
      </mesh>
      <Steel size={[size[0] + 0.03, 0.025, 0.012]} at={[0, size[1] / 2, 0.004]} />
      <Steel size={[size[0] + 0.03, 0.025, 0.012]} at={[0, -size[1] / 2, 0.004]} />
    </group>
  );
}

/** A floor button: a steel ring round a face that glows gold while its call stands. */
function FloorButton({
  car,
  stop,
  plate,
  at,
}: {
  readonly car: CabinCar;
  readonly stop: number;
  readonly plate: string;
  readonly at: readonly [number, number, number];
}): React.JSX.Element {
  const face = useRef<MeshStandardMaterial>(null);
  const ring = useRef<MeshStandardMaterial>(null);
  const fonts = useFonts();
  const label = useMemo(() => engraved(plate), [plate, fonts]);
  const lit = useRef(0);
  useFrame((_, delta) => {
    const want = buttonLit(car, stop) ? 1 : 0;
    lit.current += (want - lit.current) * Math.min(1, delta * 14);
    if (face.current !== null) face.current.emissiveIntensity = 0.05 + lit.current * 2.4;
    if (ring.current !== null) ring.current.emissiveIntensity = lit.current * 1.6;
  });
  return (
    <group position={[...at]}>
      <mesh rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.024, 0.024, 0.012, 24]} />
        <meshStandardMaterial
          ref={ring}
          color="#d7d9dc"
          emissive={GLOW}
          metalness={0.9}
          roughness={0.25}
        />
      </mesh>
      <mesh position-x={-0.007} rotation-z={Math.PI / 2}>
        <cylinderGeometry args={[0.017, 0.017, 0.006, 24]} />
        <meshStandardMaterial ref={face} color="#f2efe8" emissive={GLOW} roughness={0.4} />
      </mesh>
      <mesh position={[-0.0005, 0, 0.05]} rotation-y={-Math.PI / 2}>
        <planeGeometry args={[0.034, 0.034]} />
        <meshStandardMaterial map={label} metalness={0.6} roughness={0.35} />
      </mesh>
    </group>
  );
}

/** A lit indicator face, redrawn only when the floor or the arrow changes. */
function Indicator({
  car,
  at,
  yaw,
  size,
}: {
  readonly car: CabinCar;
  readonly at: readonly [number, number, number];
  readonly yaw: number;
  readonly size: readonly [number, number];
}): React.JSX.Element {
  const face = useMemo(() => liveFace(256, 128), []);
  const fonts = useFonts();
  const shown = useRef('');
  useFrame(() => {
    const plate = cabinDisplay(car);
    const direction = cabinDirection(car);
    const key = `${plate}:${String(direction)}:${String(fonts)}`;
    if (key === shown.current) return;
    shown.current = key;
    drawDigits(face.canvas, plate, direction);
    face.texture.needsUpdate = true;
  });
  return (
    <group position={[...at]} rotation-y={yaw}>
      <Steel size={[size[0] + 0.04, size[1] + 0.04, 0.02]} at={[0, 0, -0.011]} dark />
      <mesh>
        <planeGeometry args={[...size]} />
        <meshBasicMaterial map={face.texture} toneMapped={false} />
      </mesh>
    </group>
  );
}

/** The two leaves of a door pair, open as far as the machine says. */
function Doors({ car, z }: { readonly car: CabinCar; readonly z: number }): React.JSX.Element {
  const left = useRef<Mesh>(null);
  const right = useRef<Mesh>(null);
  const leaf = DOOR_W / 2;
  useFrame(() => {
    const open = car.state.openness;
    /* Ease the leaves the way a real operator does: soft at both ends. */
    const k = open * open * (3 - 2 * open);
    if (left.current !== null) left.current.position.x = -leaf / 2 - k * leaf * 0.98;
    if (right.current !== null) right.current.position.x = leaf / 2 + k * leaf * 0.98;
  });
  return (
    <group position={[0, DOOR_H / 2, z]}>
      {[left, right].map((ref, i) => (
        <mesh key={i} ref={ref} position-x={(i === 0 ? -1 : 1) * (leaf / 2)}>
          <boxGeometry args={[leaf, DOOR_H, 0.03]} />
          <meshStandardMaterial color="#d3d6da" metalness={0.6} roughness={0.28} />
        </mesh>
      ))}
    </group>
  );
}

/** The car's box: floor, walls, mirror, rails, ceiling light and the panel. */
function Car({ car }: { readonly car: CabinCar }): React.JSX.Element {
  const floor = useMemo(() => stoneFloor(), []);
  const oak = useMemo(() => oakPanel(), []);
  const plates = car.lift.stops;
  const side = (W - DOOR_W) / 2;
  return (
    <group>
      {/* Floor and sill. */}
      <mesh position={[0, -0.02, -D / 2]} receiveShadow>
        <boxGeometry args={[W, 0.04, D]} />
        <meshStandardMaterial map={floor} roughness={0.62} />
      </mesh>
      <Steel size={[DOOR_W + 0.1, 0.012, 0.09]} at={[0, 0.002, 0.0]} />
      {/* Back wall: oak below, the mirror above the rail. */}
      <mesh position={[0, H / 2, -D]}>
        <planeGeometry args={[W, H]} />
        <meshStandardMaterial color="#8c8f93" metalness={0.7} roughness={0.42} />
      </mesh>
      <Panel at={[0, 0.42, -D + 0.006]} size={[W - 0.12, 0.72]} yaw={0} oak={oak} />
      <mesh position={[0, 1.52, -D + 0.012]}>
        <planeGeometry args={[W - 0.2, 1.08]} />
        <MeshReflectorMaterial
          resolution={1024}
          mirror={1}
          mixStrength={0.92}
          blur={[0, 0]}
          mixBlur={0}
          color="#b9c0c6"
          metalness={0.2}
          roughness={0.05}
        />
      </mesh>
      <Steel size={[W - 0.16, 0.03, 0.02]} at={[0, 2.07, -D + 0.015]} />
      <Steel size={[W - 0.16, 0.03, 0.02]} at={[0, 0.97, -D + 0.015]} />
      {/* Side walls: oak panels framed in steel. */}
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[(s * W) / 2, H / 2, -(D + 0.07) / 2]} rotation-y={-s * (Math.PI / 2)}>
            <planeGeometry args={[D - 0.07, H]} />
            <meshStandardMaterial
              color="#8c8f93"
              metalness={0.7}
              roughness={0.42}
              side={DoubleSide}
            />
          </mesh>
          <Panel
            at={[(s * W) / 2 - s * 0.006, 0.42, -D / 2 - 0.12]}
            size={[D - 0.46, 0.72]}
            yaw={-s * (Math.PI / 2)}
            oak={oak}
          />
          <Panel
            at={[(s * W) / 2 - s * 0.006, 1.5, -D / 2 - 0.12]}
            size={[D - 0.46, 1.1]}
            yaw={-s * (Math.PI / 2)}
            oak={oak}
          />
          <Rail from={[(s * W) / 2 - s * 0.06, -0.2]} to={[(s * W) / 2 - s * 0.06, -D + 0.08]} />
        </group>
      ))}
      <Rail from={[-W / 2 + 0.08, -D + 0.06]} to={[W / 2 - 0.08, -D + 0.06]} />
      {/* Front wall inside, round the door. */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (DOOR_W / 2 + side / 2), H / 2, -0.06]} rotation-y={Math.PI}>
          <planeGeometry args={[side, H]} />
          <meshStandardMaterial
            color="#9ea2a6"
            metalness={0.8}
            roughness={0.35}
            side={DoubleSide}
          />
        </mesh>
      ))}
      <mesh position={[0, (H + DOOR_H) / 2, -0.06]} rotation-y={Math.PI}>
        <planeGeometry args={[DOOR_W, H - DOOR_H]} />
        <meshStandardMaterial color="#9ea2a6" metalness={0.8} roughness={0.35} side={DoubleSide} />
      </mesh>
      {/* Ceiling, with the diffuser and its light. */}
      <mesh position={[0, H, -D / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[W, D]} />
        <meshStandardMaterial color="#dcdad4" roughness={0.8} side={DoubleSide} />
      </mesh>
      <mesh position={[0, H - 0.012, -D / 2]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[W - 0.36, D - 0.4]} />
        <meshStandardMaterial
          color="#fff6e6"
          emissive="#fff0d8"
          emissiveIntensity={1.6}
          side={DoubleSide}
        />
      </mesh>
      <Steel size={[W - 0.3, 0.02, 0.025]} at={[0, H - 0.02, -0.18]} />
      <Steel size={[W - 0.3, 0.02, 0.025]} at={[0, H - 0.02, -D + 0.18]} />
      <pointLight
        position={[0, H - 0.25, -D / 2]}
        color="#ffe9cf"
        intensity={3.2}
        distance={4.2}
        decay={2}
      />
      {/* The panel, on the right-hand wall by the door, at a raccoon's reach. */}
      <group position={[W / 2 - 0.004, 0, PANEL_Z]}>
        <Steel size={[0.012, 0.64, 0.17]} at={[-0.002, PANEL_Y + 0.08, 0]} />
        <Indicator
          car={car}
          at={[-0.012, PANEL_Y + 0.33, 0]}
          yaw={-Math.PI / 2}
          size={[0.12, 0.06]}
        />
        {plates.map((stop, i) => (
          <FloorButton
            key={stop.plate}
            car={car}
            stop={i}
            plate={stop.plate}
            at={[-0.012, PANEL_Y - 0.12 + i * BUTTON_STEP, -0.03]}
          />
        ))}
      </group>
      <Doors car={car} z={-0.035} />
    </group>
  );
}

/** The landing wall: one sheet, the door cut out of it, so no seam shows. */
const landingWall = ((): Shape => {
  const w = 3.5;
  const shape = new Shape();
  shape.moveTo(-w, 0);
  shape.lineTo(w, 0);
  shape.lineTo(w, 3);
  shape.lineTo(-w, 3);
  shape.closePath();
  const hole = new Path();
  hole.moveTo(-DOOR_W / 2, 0.001);
  hole.lineTo(-DOOR_W / 2, DOOR_H);
  hole.lineTo(DOOR_W / 2, DOOR_H);
  hole.lineTo(DOOR_W / 2, 0.001);
  hole.closePath();
  shape.holes.push(hole);
  return shape;
})();

/**
 * The landing the doors will open onto: where the car stands, or once it
 * is on its way, the floor it was sent to. The landing is the camera's
 * floor, so a car that leaves one floor arrives at the next one's landing.
 */
function landingShown(car: CabinCar): number {
  const s = car.state;
  if (s.v === 0 && s.target === null) return s.stop;
  return s.target ?? s.carCalls[0] ?? s.stop;
}

/** The landing round the doors, dressed for the floor the car stands at. */
/** What the landing's wall says, ground floor and upper floors: Number 14's unless a film says. */
export interface LandingSigns {
  readonly ground: string;
  readonly upper: string;
}

const NUMBER_14_SIGNS: LandingSigns = { ground: 'Number 14', upper: 'Flats 3A to 3D' };

function Landing({
  car,
  signs,
}: {
  readonly car: CabinCar;
  readonly signs: LandingSigns;
}): React.JSX.Element {
  const fonts = useFonts();
  const [stop, setStop] = useState(car.state.stop);
  useFrame(() => {
    const next = landingShown(car);
    if (next !== stop) setStop(next);
  });
  const ground = stop === 0;
  const floorMap = useMemo(() => (ground ? terrazzo() : carpet()), [ground]);
  const plate = car.lift.stops[stop]?.plate ?? '';
  const sign = useMemo(
    () => landingSign(plate, ground ? signs.ground : signs.upper),
    [plate, ground, fonts, signs],
  );
  const wall = ground ? '#e6dccb' : '#d7cdbd';
  const WALL_W = 7;
  return (
    <group>
      <mesh position={[0, 0, 2.5]} rotation-x={-Math.PI / 2} receiveShadow>
        <planeGeometry args={[WALL_W, 5]} />
        <meshStandardMaterial map={floorMap} roughness={ground ? 0.35 : 0.95} />
      </mesh>
      <mesh position={[0, 0, 0.02]}>
        <shapeGeometry args={[landingWall]} />
        <meshStandardMaterial color={wall} roughness={0.9} />
      </mesh>
      {/* The steel portal round the landing doors, and its skirting. */}
      <Steel size={[0.07, DOOR_H + 0.07, 0.05]} at={[-DOOR_W / 2 - 0.035, DOOR_H / 2, 0.04]} />
      <Steel size={[0.07, DOOR_H + 0.07, 0.05]} at={[DOOR_W / 2 + 0.035, DOOR_H / 2, 0.04]} />
      <Steel size={[DOOR_W + 0.14, 0.07, 0.05]} at={[0, DOOR_H + 0.035, 0.04]} />
      <mesh position={[0, 0.06, 0.03]}>
        <boxGeometry args={[WALL_W, 0.12, 0.02]} />
        <meshStandardMaterial color="#5b4a3c" roughness={0.6} />
      </mesh>
      <Indicator car={car} at={[0, DOOR_H + 0.25, 0.05]} yaw={0} size={[0.26, 0.13]} />
      {/* The call button by the door. */}
      <Steel size={[0.1, 0.2, 0.02]} at={[DOOR_W / 2 + 0.3, 1.0, 0.035]} />
      <mesh position={[DOOR_W / 2 + 0.3, 1.0, 0.05]} rotation-x={Math.PI / 2}>
        <cylinderGeometry args={[0.022, 0.022, 0.01, 20]} />
        <meshStandardMaterial color="#f2efe8" emissive={GLOW} emissiveIntensity={0.6} />
      </mesh>
      {/* The floor, painted big. */}
      <mesh position={[-DOOR_W / 2 - 0.95, 1.45, 0.035]}>
        <planeGeometry args={[1.1, 1.1]} />
        <meshStandardMaterial
          map={sign}
          transparent
          alphaTest={0.02}
          depthWrite={false}
          polygonOffset
          polygonOffsetFactor={-2}
          roughness={0.85}
        />
      </mesh>
      {/* The rest of the landing, which the car's mirror shows. */}
      <mesh position={[0, 1.5, 5]} rotation-y={Math.PI}>
        <planeGeometry args={[WALL_W, 3]} />
        <meshStandardMaterial color={wall} roughness={0.9} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[(s * WALL_W) / 2, 1.5, 2.5]} rotation-y={-s * (Math.PI / 2)}>
          <planeGeometry args={[5, 3]} />
          <meshStandardMaterial color={wall} roughness={0.9} />
        </mesh>
      ))}
      {ground ? (
        <group position={[1.2, 0, 4.85]}>
          {/* The flats' letterboxes: one steel bank, a slot in each door. */}
          {[0, 1, 2].map((row) =>
            [0, 1, 2, 3].map((col) => (
              <group
                key={`${String(row)}:${String(col)}`}
                position={[col * 0.36 - 0.54, 1.0 + row * 0.26, 0]}
              >
                <Steel size={[0.34, 0.24, 0.2]} at={[0, 0, 0]} />
                <Steel size={[0.2, 0.022, 0.012]} at={[0, 0.05, -0.1]} dark />
              </group>
            )),
          )}
        </group>
      ) : (
        <group position={[1.1, 0, 4.9]}>
          <mesh position={[0, 1.05, 0]}>
            <boxGeometry args={[1.0, 2.1, 0.08]} />
            <meshStandardMaterial color="#3f5a4f" roughness={0.6} />
          </mesh>
          <Steel size={[0.06, 0.06, 0.06]} at={[0.38, 1.0, -0.07]} />
        </group>
      )}
      {/* Ceiling and its two lights. */}
      <mesh position={[0, 3, 2.5]} rotation-x={Math.PI / 2}>
        <planeGeometry args={[WALL_W, 5]} />
        <meshStandardMaterial color="#efe9de" roughness={0.9} side={DoubleSide} />
      </mesh>
      <pointLight position={[0, 2.7, 1.6]} color="#ffe2bd" intensity={6} distance={9} decay={2} />
      <mesh position={[0, 2.985, 1.6]} rotation-x={Math.PI / 2}>
        <circleGeometry args={[0.22, 32]} />
        <meshStandardMaterial
          color="#fff5e2"
          emissive="#ffeccc"
          emissiveIntensity={2}
          side={DoubleSide}
        />
      </mesh>
      {/* Behind the wall's face, the way landing doors slide into it. */}
      <Doors car={car} z={0.0} />
    </group>
  );
}

/**
 * The car and its landing. Steps the machine every frame and plays its
 * sounds: the doors, the ding as it comes level, the hum while it moves.
 */
export function LiftCabin({
  car,
  driven = false,
  signs = NUMBER_14_SIGNS,
}: {
  readonly car: CabinCar;
  /** A film steps the car on its own clock, and mixes the sound itself: the cabin only draws. */
  readonly driven?: boolean;
  readonly signs?: LandingSigns;
}): React.JSX.Element {
  const root = useRef<Group>(null);
  const humming = useRef(false);
  useFrame((_, delta) => {
    if (driven) return;
    for (const event of stepCabin(car, Math.min(delta, 0.1))) {
      if (event.kind === 'chime') playSound('liftDing', { gain: 0.6 });
      if (event.kind === 'doors-open') playSound('liftDoorOpen');
      if (event.kind === 'doors-shut') playSound('liftDoorClose');
    }
    const moving = car.state.v !== 0;
    if (moving && !humming.current) playSound('liftRide', { gain: 0.5 });
    humming.current = moving;
  });
  useEffect(() => {
    root.current?.updateMatrixWorld();
  }, []);
  return (
    <group ref={root}>
      <Car car={car} />
      <Landing car={car} signs={signs} />
    </group>
  );
}
