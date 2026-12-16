/**
 * The hero car studio at `/car.html`: the pick-up on a street, for looking
 * at the car properly and for the films' test shots. A developer tool.
 *
 *   /car.html?lens=quarter&t=0            the car, doors shut, three-quarter
 *   /car.html?lens=doors&t=3              doors open, crew climbing in
 *   /car.html?lens=dash&t=9               the dash lens on the driver
 *   /car.html?lens=passenger&play=1       the ride from the passenger's eyes
 *   &livery=private                       the private car instead of the taxi
 *   &hour=19                              dusk, lamps lit
 *
 * Lenses: the car's own (`HERO_CAR.lenses`: dash, passenger, rear, follow,
 * side) and the studio's fixed ones (quarter, rear-quarter, doors, cabin).
 */

import { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AgXToneMapping,
  Color,
  type Group,
  type Material,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
} from 'three';
import {
  CITY_LIGHT,
  HERO_CAR,
  HERO_LIVERIES,
  type CarLensId,
  type CharacterId,
  type HeroLivery,
} from '@roomate/content';
import { CharacterRig, type Motion } from '../../../../scene/CharacterRig.tsx';
import { RenderFoundation } from '../../../../render/foundation/RenderFoundation.tsx';
import { roadMaterials } from '../../../road/roadMaterials.ts';
import { CarLens } from '../CarLens.tsx';
import { HeroCar } from '../HeroCar.tsx';
import { PARKED, type HeroCarRig, type HeroCarState } from '../heroCar.ts';
import { FULL_CAR, rideAt, type Passenger } from '../ride.ts';

const params = new URLSearchParams(window.location.search);

const CAR_LENSES = Object.keys(HERO_CAR.lenses) as CarLensId[];
const FIXED = {
  quarter: { at: [4.6, 1.75, 5.4], look: [0, 0.85, 0.2], fov: 34 },
  'rear-quarter': { at: [-4.2, 1.9, -5.6], look: [0, 0.8, -0.3], fov: 34 },
  doors: { at: [4.9, 1.6, -0.9], look: [0.4, 0.95, -0.45], fov: 40 },
  cabin: { at: [1.25, 1.55, -0.6], look: [-0.1, 0.85, 0.35], fov: 62 },
  front: { at: [0.3, 0.9, 4.2], look: [0, 0.65, 1.8], fov: 30 },
} as const;
type FixedLens = keyof typeof FIXED;

function lensAsked(): CarLensId | FixedLens {
  const asked = params.get('lens') ?? 'quarter';
  if ((CAR_LENSES as string[]).includes(asked)) return asked as CarLensId;
  return asked in FIXED ? (asked as FixedLens) : 'quarter';
}

function liveryAsked(): HeroLivery {
  const asked = params.get('livery');
  return HERO_LIVERIES.find((l) => l === asked) ?? 'taxi';
}

/**
 * Who sits where. Four up: the middle of the back stays empty, because a
 * raccoon there sits shoulder-into-shoulder with both neighbours in a car
 * this size (the coordinator's review, 15 December). The Gym Bro takes the
 * front, as he would.
 */
const CREW: readonly { readonly id: CharacterId; readonly passenger: Passenger }[] = [
  { id: 'boss', passenger: FULL_CAR[0] ?? { seat: 'driver', order: 0 } },
  { id: 'gymbro', passenger: { seat: 'front', order: 1 } },
  { id: 'billpayer', passenger: { seat: 'rearLeft', order: 2 } },
  { id: 'nightowl', passenger: { seat: 'rearRight', order: 3 } },
];

function newMotion(): { current: Motion } {
  return { current: { x: 0, z: 0, facing: 0, speed: 0, action: null, rest: null } };
}

/** A plane whose texture repeats every `tile` metres, lying flat. */
function Ground({
  w,
  d,
  tile,
  at,
  material,
}: {
  readonly w: number;
  readonly d: number;
  readonly tile: number;
  readonly at: readonly [number, number, number];
  readonly material: Material;
}): React.JSX.Element {
  const geometry = useMemo(() => {
    const made = new PlaneGeometry(w, d);
    const uv = made.getAttribute('uv');
    for (let i = 0; i < uv.count; i += 1)
      uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * d) / tile);
    return made;
  }, [w, d, tile]);
  return (
    <mesh
      geometry={geometry}
      material={material}
      rotation-x={-Math.PI / 2}
      position={at}
      receiveShadow
    />
  );
}

/** A street to drive down: asphalt, lane lines, kerbs and pavements. */
function Street(): React.JSX.Element {
  const m = useMemo(() => roadMaterials(), []);
  const length = 320;
  return (
    <group position={[0, 0, length / 2 - 40]}>
      <Ground w={12} d={length} tile={1.6} at={[0, 0, 0]} material={m.asphalt} />
      {Array.from({ length: 50 }, (_, i) => (
        <mesh
          key={i}
          rotation-x={-Math.PI / 2}
          position={[-2.1, 0.005, -length / 2 + i * 6.5]}
          material={m.paint}
        >
          <planeGeometry args={[0.14, 3]} />
        </mesh>
      ))}
      {[1, -1].map((side) => (
        <group key={side}>
          <mesh position={[side * 6.1, 0.07, 0]} receiveShadow castShadow material={m.kerb}>
            <boxGeometry args={[0.3, 0.14, length]} />
          </mesh>
          <Ground w={6} d={length} tile={2} at={[side * 9.25, 0.14, 0]} material={m.paving} />
        </group>
      ))}
    </group>
  );
}

function Scene(): React.JSX.Element {
  const lens = lensAsked();
  const livery = liveryAsked();
  const hour = Number(params.get('hour') ?? '15.5');
  const held = params.get('t');
  const playing = params.has('play') || held === null;
  const clock = useRef(held === null ? 0 : Number(held));
  const car = useRef<Group>(null);
  const rig = useRef<HeroCarRig | null>(null);
  const state = useRef<HeroCarState>(PARKED);
  const focus = useRef<readonly [number, number, number]>([0, 0, 0]);
  const motions = useMemo(() => CREW.map(() => newMotion()), []);
  const crew = useMemo(() => CREW.map((c) => c.passenger), []);
  /* The car waits at the kerb on the left of the road, nose up the street. */
  const kerbX = 4.9;

  useFrame(({ camera }, delta) => {
    if (playing && held === null) clock.current += Math.min(delta, 0.1);
    const frame = rideAt(clock.current, crew);
    state.current = { ...frame.car, headlamps: hour >= 18.5 || hour < 6.5 ? 1 : 0 };
    if (car.current !== null) car.current.position.z = frame.along;
    focus.current = [kerbX, 0, frame.along];
    frame.passengers.forEach((p, i) => {
      const motion = motions[i]?.current;
      if (motion === undefined) return;
      motion.x = p.x;
      motion.z = p.z;
      motion.facing = p.facing;
      motion.rest = p.rest;
      motion.clip = p.clip;
      motion.expression = p.expression;
    });
    if (lens in FIXED) {
      const fixed = FIXED[lens as FixedLens];
      camera.position.set(kerbX + fixed.at[0], fixed.at[1], frame.along + fixed.at[2]);
      camera.lookAt(kerbX + fixed.look[0], fixed.look[1], frame.along + fixed.look[2]);
      if (camera instanceof PerspectiveCamera && camera.fov !== fixed.fov) {
        camera.fov = fixed.fov;
        camera.updateProjectionMatrix();
      }
    }
  });

  return (
    <>
      <RenderFoundation district="downtown" hour={hour} focusRef={focus} />
      <Street />
      <group ref={car} position={[kerbX, 0, 0]}>
        <HeroCar livery={livery} state={state} rigRef={rig}>
          {CREW.map((c, i) => {
            const motion = motions[i];
            return motion === undefined ? null : (
              <CharacterRig key={c.id} characterId={c.id} motion={motion} />
            );
          })}
        </HeroCar>
      </group>
      {lens in FIXED ? null : <CarLens rigRef={rig} lens={lens as CarLensId} />}
    </>
  );
}

export function CarStudio(): React.JSX.Element {
  return (
    <Canvas
      shadows={{ type: PCFShadowMap }}
      dpr={[1, 2]}
      gl={{
        antialias: true,
        toneMapping: AgXToneMapping,
        toneMappingExposure: CITY_LIGHT.exposure,
      }}
      camera={{ fov: 34, near: 0.05, far: 900, position: [9, 1.8, 5] }}
      scene={{ background: new Color('#cdd9df') }}
    >
      <Scene />
    </Canvas>
  );
}
