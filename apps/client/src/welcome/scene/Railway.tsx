/**
 * The line along the seafront: masts and wires, the level crossing with its
 * crossbucks, two flashing lamps and striped barrier arms, and a two-car
 * tram of our own design (teal below, cream above) that passes every loop.
 *
 * Everything moving reads `timeline.ts` from the scene clock, so the arms
 * are always down while the tram is on the deck. The stand-in for Lane 37's
 * station and crossing until they land.
 */

import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import {
  AdditiveBlending,
  CanvasTexture,
  Matrix4,
  MeshStandardMaterial,
  SRGBColorSpace,
  type Group,
  type InstancedMesh,
  type Sprite,
} from 'three';
import { FRONT_DOOR, SEAFRONT_COLOURS as C } from '@roomate/content';
import { playCentred } from '../../audio/engine/engine.ts';
import { crossingAt, tramAt } from './timeline.ts';
import { hazardTexture, tramFaceTexture, tramSideTexture } from './textures.ts';

const MAST_STEP = 16;
const WIRE_Y = 5.25;

function glowTexture(): CanvasTexture {
  const element = document.createElement('canvas');
  element.width = 64;
  element.height = 64;
  const paint = element.getContext('2d');
  if (paint !== null) {
    const g = paint.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    paint.fillStyle = g;
    paint.fillRect(0, 0, 64, 64);
  }
  const texture = new CanvasTexture(element);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

/** Masts on the sea side of the track, their arms, and the two wires. */
function Catenary(): React.JSX.Element {
  const masts = useRef<InstancedMesh>(null);
  const arms = useRef<InstancedMesh>(null);
  const xs = useMemo(() => Array.from({ length: 15 }, (_, i) => -112 + i * MAST_STEP + 4), []);
  useLayoutEffect(() => {
    const m = new Matrix4();
    xs.forEach((x, i) => {
      m.makeTranslation(x, 3.1, -2.1);
      masts.current?.setMatrixAt(i, m);
      m.makeTranslation(x, 5.9, -1.05);
      arms.current?.setMatrixAt(i, m);
    });
    if (masts.current) masts.current.instanceMatrix.needsUpdate = true;
    if (arms.current) arms.current.instanceMatrix.needsUpdate = true;
  }, [xs]);
  return (
    <group>
      <instancedMesh ref={masts} args={[undefined, undefined, xs.length]} castShadow>
        <cylinderGeometry args={[0.11, 0.14, 6.2, 8]} />
        <meshStandardMaterial color={C.mast} metalness={0.5} roughness={0.5} />
      </instancedMesh>
      <instancedMesh ref={arms} args={[undefined, undefined, xs.length]}>
        <boxGeometry args={[0.08, 0.08, 2.2]} />
        <meshStandardMaterial color={C.mast} metalness={0.5} roughness={0.5} />
      </instancedMesh>
      {(
        [
          [WIRE_Y, 0],
          [6.0, -0.1],
        ] as const
      ).map(([y, z]) => (
        <mesh key={y} position={[0, y, z]}>
          <boxGeometry args={[240, 0.018, 0.018]} />
          <meshBasicMaterial color={C.wire} />
        </mesh>
      ))}
      {/* The two spans across the road, as the reference frame has them. */}
      {(
        [
          [5.6, 8],
          [6.3, 9.5],
        ] as const
      ).map(([y, z]) => (
        <mesh key={z} position={[0, y, -z]} rotation-z={0.012}>
          <boxGeometry args={[240, 0.016, 0.016]} />
          <meshBasicMaterial color={C.wire} />
        </mesh>
      ))}
    </group>
  );
}

interface SignalProps {
  readonly x: number;
  readonly z: number;
  /** Which way the arm reaches when it is down: +1 is towards +x. */
  readonly reach: 1 | -1;
  readonly hazard: CanvasTexture;
  readonly glow: CanvasTexture;
  readonly setLamps: (lamps: readonly [MeshStandardMaterial, MeshStandardMaterial]) => void;
  readonly setGlows: (glows: readonly [Sprite | null, Sprite | null]) => void;
  readonly setArm: (arm: Group | null) => void;
}

function lampMaterial(): MeshStandardMaterial {
  return new MeshStandardMaterial({
    color: C.lampOff,
    emissive: C.lampRed,
    emissiveIntensity: 0,
    roughness: 0.3,
  });
}

/** One side of the crossing: post, crossbuck, two lamps, the barrier. */
function Signal({
  x,
  z,
  reach,
  hazard,
  glow,
  setLamps,
  setGlows,
  setArm,
}: SignalProps): React.JSX.Element {
  const lamps = useMemo(() => [lampMaterial(), lampMaterial()] as const, []);
  const glowA = useRef<Sprite>(null);
  const glowB = useRef<Sprite>(null);
  useLayoutEffect(() => {
    setLamps(lamps);
    setGlows([glowA.current, glowB.current]);
  }, [lamps, setLamps, setGlows]);
  const face = reach === 1 ? 0 : Math.PI;

  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 1.9, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.1, 3.8, 10]} />
        <meshStandardMaterial map={hazard} roughness={0.6} />
      </mesh>
      {/* The crossbuck: two striped blades. */}
      {[Math.PI / 4, -Math.PI / 4].map((angle) => (
        <mesh key={angle} position={[0, 3.5, 0.08]} rotation-z={angle} castShadow>
          <boxGeometry args={[1.25, 0.2, 0.04]} />
          <meshStandardMaterial map={hazard} roughness={0.55} />
        </mesh>
      ))}
      {/* The lamp board, two lamps under hoods, facing the road. */}
      <group position={[0, 2.55, 0.12]}>
        <mesh>
          <boxGeometry args={[0.95, 0.42, 0.06]} />
          <meshStandardMaterial color={C.hazardBlack} roughness={0.6} />
        </mesh>
        {(
          [
            [-0.26, lamps[0]],
            [0.26, lamps[1]],
          ] as const
        ).map(([lx, lamp], i) => (
          <group key={lx} position={[lx, 0, 0.05]}>
            <mesh rotation-x={Math.PI / 2} material={lamp}>
              <cylinderGeometry args={[0.13, 0.13, 0.05, 20]} />
            </mesh>
            <mesh position={[0, 0.1, 0.07]} rotation-x={Math.PI / 2}>
              <cylinderGeometry args={[0.16, 0.16, 0.16, 16, 1, true, -Math.PI / 2, Math.PI]} />
              <meshStandardMaterial color={C.hazardBlack} side={2} roughness={0.6} />
            </mesh>
            <sprite ref={i === 0 ? glowA : glowB} position={[0, 0, 0.1]} scale={[1.1, 1.1, 1]}>
              <spriteMaterial
                map={glow}
                color={C.lampRed}
                blending={AdditiveBlending}
                transparent
                opacity={0}
                depthWrite={false}
              />
            </sprite>
          </group>
        ))}
      </group>
      {/* The barrier: a striped box, and the arm on its pivot. */}
      <group position={[reach * 0.45, 0, 0]}>
        <mesh position={[0, 0.5, 0]} castShadow>
          <boxGeometry args={[0.42, 1.0, 0.42]} />
          <meshStandardMaterial map={hazard} roughness={0.6} />
        </mesh>
        <group ref={setArm} position={[0, 0.95, 0.24]} rotation-y={face}>
          <mesh position={[1.75, 0, 0]} castShadow>
            <boxGeometry args={[3.5, 0.09, 0.06]} />
            <meshStandardMaterial map={hazard} roughness={0.55} />
          </mesh>
        </group>
      </group>
    </group>
  );
}

/** One tram car, 13.5 m: painted sides, the face at each end, a round roof. */
function Car({
  sides,
  face,
  pantograph,
}: {
  readonly sides: MeshStandardMaterial;
  readonly face: MeshStandardMaterial;
  readonly pantograph: boolean;
}): React.JSX.Element {
  const roof = useMemo(
    () => new MeshStandardMaterial({ color: C.tramRoof, roughness: 0.45, metalness: 0.15 }),
    [],
  );
  const under = useMemo(
    () => new MeshStandardMaterial({ color: C.hazardBlack, roughness: 0.9 }),
    [],
  );
  return (
    <group>
      <mesh position={[0, 1.95, 0]} material={[face, face, roof, under, sides, sides]} castShadow>
        <boxGeometry args={[13.5, 2.8, 2.5]} />
      </mesh>
      <mesh position={[0, 3.35, 0]} rotation-z={Math.PI / 2} scale={[0.28, 1, 1]} material={roof}>
        <cylinderGeometry args={[1.25, 1.25, 13.3, 20, 1, false, 0, Math.PI]} />
      </mesh>
      {[-4.6, 4.6].map((x) => (
        <mesh key={x} position={[x, 0.42, 0]} material={under} castShadow>
          <boxGeometry args={[2.6, 0.5, 2.1]} />
        </mesh>
      ))}
      {[-6.76, 6.76].map((x) =>
        [-0.75, 0.75].map((z) => (
          <mesh key={`${String(x)}${String(z)}`} position={[x, 1.0, z]} rotation-z={Math.PI / 2}>
            <cylinderGeometry args={[0.12, 0.12, 0.04, 16]} />
            <meshStandardMaterial color={C.tramLamp} emissive={C.tramLamp} emissiveIntensity={2} />
          </mesh>
        )),
      )}
      {pantograph ? (
        <group position={[2.5, 3.65, 0]}>
          <mesh rotation-z={0.7} position={[-0.45, 0.45, 0]}>
            <boxGeometry args={[1.3, 0.05, 0.05]} />
            <meshStandardMaterial color={C.wire} />
          </mesh>
          <mesh rotation-z={-0.7} position={[0.45, 0.45, 0]}>
            <boxGeometry args={[1.3, 0.05, 0.05]} />
            <meshStandardMaterial color={C.wire} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <boxGeometry args={[0.12, 0.05, 1.6]} />
            <meshStandardMaterial color={C.wire} />
          </mesh>
        </group>
      ) : null}
    </group>
  );
}

function Tram(): React.JSX.Element {
  const group = useRef<Group>(null);
  const sides = useMemo(
    () =>
      new MeshStandardMaterial({
        map: tramSideTexture(),
        roughness: 0.38,
        metalness: 0.05,
        emissive: C.tramInterior,
        emissiveIntensity: 0.06,
      }),
    [],
  );
  const face = useMemo(
    () => new MeshStandardMaterial({ map: tramFaceTexture(), roughness: 0.35 }),
    [],
  );
  const lastLoop = useRef(-1);
  useFrame((state) => {
    const g = group.current;
    if (!g) return;
    const seconds = state.clock.elapsedTime;
    const tram = tramAt(seconds);
    g.visible = tram.running;
    g.position.x = tram.nose - (tram.heading * FRONT_DOOR.tramLengthMetres) / 2;
    /* The tram is heard once a loop, as it reaches the crossing. A world
       sound, not a control sound; silent until the first tap starts audio. */
    const loop = Math.floor(seconds / FRONT_DOOR.tramLoopSeconds);
    if (loop !== lastLoop.current && Math.abs(tram.nose) < 30) {
      lastLoop.current = loop;
      playCentred('tramPass', 0, 0.8);
    }
  });
  return (
    <group ref={group} position={[0, 0.2, 0]}>
      <group position={[-6.85, 0, 0]}>
        <Car sides={sides} face={face} pantograph />
      </group>
      <group position={[6.85, 0, 0]}>
        <Car sides={sides} face={face} pantograph={false} />
      </group>
    </group>
  );
}

const ARM_UP = Math.PI / 2 - 0.06;

export function Railway(): React.JSX.Element {
  const hazard = useMemo(() => hazardTexture(), []);
  const glow = useMemo(() => glowTexture(), []);
  const lamps = useRef<MeshStandardMaterial[]>([]);
  const glows = useRef<(Sprite | null)[]>([]);
  const arms = useRef<(Group | null)[]>([]);

  const handlers = useMemo(
    () =>
      [0, 1].map((side) => ({
        setLamps: (pair: readonly [MeshStandardMaterial, MeshStandardMaterial]) => {
          lamps.current[side * 2] = pair[0];
          lamps.current[side * 2 + 1] = pair[1];
        },
        setGlows: (pair: readonly [Sprite | null, Sprite | null]) => {
          glows.current[side * 2] = pair[0];
          glows.current[side * 2 + 1] = pair[1];
        },
        setArm: (arm: Group | null) => {
          arms.current[side] = arm;
        },
      })),
    [],
  );

  useFrame((state) => {
    const crossing = crossingAt(state.clock.elapsedTime);
    lamps.current.forEach((lamp, index) => {
      const lit = crossing.lamp === index % 2;
      lamp.emissiveIntensity = lit ? 4 : 0;
      const sprite = glows.current[index];
      if (sprite) {
        sprite.material.opacity = lit ? 0.9 : 0;
      }
    });
    arms.current.forEach((arm) => {
      if (!arm) return;
      arm.rotation.z = ARM_UP * (1 - crossing.barrier);
    });
  });

  const near = handlers[0];
  const far = handlers[1];
  return (
    <group>
      <Catenary />
      {near && far ? (
        <>
          <Signal x={-4.35} z={2.1} reach={1} hazard={hazard} glow={glow} {...near} />
          <Signal x={4.35} z={-2.1} reach={-1} hazard={hazard} glow={glow} {...far} />
        </>
      ) : null}
      <Tram />
    </group>
  );
}
