/**
 * The hero car studio at `/car.html`: the whole trip on a street (walk up,
 * doors, in, belts, key, drive, park, belts off, out, walk off), for
 * looking at the car properly and for the films' shots. A developer tool.
 *
 *   /car.html?lens=auto&play=1            the trip, cut between the lenses
 *   /car.html?lens=quarter&t=0            the car, doors shut, three-quarter
 *   /car.html?lens=doors&t=6              doors open, crew climbing in
 *   /car.html?lens=dash&beat=start        the dash lens as the key turns
 *   /car.html?lens=passenger&beat=away&after=4   the windscreen on the move
 *   &beat=allShut|start|away|brake|stopped|engineOff|end, &after= seconds on
 *   &livery=private                       the private car instead of the taxi
 *   &hour=19                              dusk, lamps lit
 *   /car.html?lens=seat&beat=away&after=3  the driver's own eyes, as the game has them
 *   &steer=0.6&kph=31&who=boss            the wheel, the dials and the paws there
 *
 * Lenses: the car's own (`HERO_CAR.lenses`: dash, passenger, rear, follow,
 * side), the studio's fixed ones (quarter, rear-quarter, doors, cabin) and
 * `auto`, which cuts between them as the trip goes (`tripLens`).
 */

import { useMemo, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import {
  AgXToneMapping,
  Color,
  type Group,
  type Material,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  Vector3,
} from 'three';
import {
  CHARACTERS,
  CITY_LIGHT,
  DRIVER_WHEEL,
  HERO_CAR,
  HERO_LIVERIES,
  type CarLensId,
  type CharacterId,
  type HeroLivery,
} from '@roomate/content';
import { CharacterRig, type Motion } from '../../../../scene/CharacterRig.tsx';
import { RenderFoundation } from '../../../../render/foundation/RenderFoundation.tsx';
import { roadMaterials } from '../../../road/roadMaterials.ts';
import { CarBelt } from '../CarBelt.tsx';
import { useSeatView } from '../useSeatView.ts';
import { DriverPaws } from '../DriverPaws.tsx';
import { DriveLens, driverFov } from '../../../../scene/camera/driveLens.ts';
import { CarLens } from '../CarLens.tsx';
import { HeroCar } from '../HeroCar.tsx';
import { PARKED, wheelAngle, type HeroCarRig, type HeroCarState } from '../heroCar.ts';
import { rimWrists } from '../pawPose.ts';
import { FULL_CAR, tripAt, tripBeats, type Passenger, type TripBeats } from '../ride.ts';
import { WorldLens } from '../../../../film4/WorldLens.tsx';

const params = new URLSearchParams(window.location.search);

const CAR_LENSES = Object.keys(HERO_CAR.lenses) as CarLensId[];
/** How far the wheel wanders under a driver's corrections, as a steer (0 to 1). */
const DRIVER_SWAY = 0.12;
const FIXED = {
  quarter: { at: [4.6, 1.75, 5.4], look: [0, 0.85, 0.2], fov: 34 },
  'rear-quarter': { at: [-4.2, 1.9, -5.6], look: [0, 0.8, -0.3], fov: 34 },
  doors: { at: [4.9, 1.6, -0.9], look: [0.4, 0.95, -0.45], fov: 40 },
  cabin: { at: [1.25, 1.55, -0.6], look: [-0.1, 0.85, 0.35], fov: 62 },
  seat: { at: [0, 1, 0], look: [0, 1, 1], fov: 60 },
  front: { at: [0.3, 0.9, 4.2], look: [0, 0.65, 1.8], fov: 30 },
} as const;
type FixedLens = keyof typeof FIXED;

function lensAsked(): CarLensId | FixedLens | 'auto' {
  const asked = params.get('lens') ?? 'auto';
  if (asked === 'auto') return 'auto';
  if ((CAR_LENSES as string[]).includes(asked)) return asked as CarLensId;
  return asked in FIXED ? (asked as FixedLens) : 'quarter';
}

/** The trip, cut between lenses: outside for the doors, the faces for belts and key, the road. */
function tripLens(b: TripBeats, t: number): CarLensId | FixedLens {
  const first = b.riders[0];
  if (first === undefined || t < first.climb) return 'quarter';
  if (t < b.allShut) return 'doors';
  if (t < b.start) return t < (b.allShut + b.start) / 2 ? 'dash' : 'rearFace';
  if (t < b.away + 1) return 'dash';
  if (t < b.brake) {
    const into = t - b.away - 1;
    return into < 4 ? 'passenger' : into < 7 ? 'mirror' : into < 10 ? 'follow' : 'side';
  }
  if (t < b.engineOff + 0.4) return 'dash';
  return t < first.out ? 'rearFace' : 'doors';
}

function isBeat(b: TripBeats, name: string | null): name is keyof Omit<TripBeats, 'riders'> {
  return name !== null && name !== 'riders' && name in b;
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

const BEATS = tripBeats(CREW.map((c) => c.passenger));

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

/** What `lens=seat` is asked to show. */
const ASKED: Partial<HeroCarState> = {
  ...(params.has('steer') ? { steer: Number(params.get('steer')) * HERO_CAR.maxSteer } : {}),
  ...(params.has('kph') ? { speedMps: Number(params.get('kph')) / 3.6, gear: 'D' } : {}),
};
const WHO = CHARACTERS.find(({ id }) => id === params.get('who'))?.id ?? 'boss';
const SEAT_CAR = { kindId: HERO_CAR.street.kind } as const;
const always = (): boolean => true;
const never = (): boolean => false;
const look = new Vector3();

function Scene(): React.JSX.Element {
  const lens = lensAsked();
  const livery = liveryAsked();
  const hour = Number(params.get('hour') ?? '15.5');
  const beat = params.get('beat');
  const held = isBeat(BEATS, beat)
    ? String(BEATS[beat] + Number(params.get('after') ?? '0'))
    : params.get('t');
  const playing = params.has('play') || held === null;
  const clock = useRef(held === null ? 0 : Number(held));
  const [belted, setBelted] = useState<readonly boolean[]>(() => CREW.map(() => false));
  const car = useRef<Group>(null);
  const rig = useRef<HeroCarRig | null>(null);
  useSeatView(rig, lens === 'seat' ? always : never);
  const state = useRef<HeroCarState>(PARKED);
  const focus = useRef<readonly [number, number, number]>([0, 0, 0]);
  const shown = useRef<CarLensId | FixedLens>('quarter');
  const [carLens, setCarLens] = useState<CarLensId | null>(null);
  useFrame(() => {
    const now = shown.current;
    const wanted = now in FIXED ? null : (now as CarLensId);
    if (wanted !== carLens) setCarLens(wanted);
  });
  const motions = useMemo(() => CREW.map(() => newMotion()), []);
  const grips = useMemo(() => CREW.map(() => [new Vector3(), new Vector3()] as const), []);
  const eyes = useMemo(() => new DriveLens(), []);
  const crew = useMemo(() => CREW.map((c) => c.passenger), []);
  /* The car waits at the kerb on the left of the road, nose up the street. */
  const kerbX = 4.9;

  useFrame(({ camera }, delta) => {
    if (playing && held === null) clock.current += Math.min(delta, 0.1);
    const frame = tripAt(clock.current, crew);
    const driving = frame.passengers.some(
      (p, i) => CREW[i]?.passenger.seat === 'driver' && p.clip === 'drive',
    );
    /* A driver's small corrections: the wheel never sits dead still under his paws. */
    const sway = driving
      ? DRIVER_SWAY * Math.sin(clock.current * 0.9) * Math.sin(clock.current * 0.37 + 1)
      : 0;
    state.current = {
      ...frame.car,
      steer: frame.car.steer + sway,
      headlamps: hour >= 18.5 || hour < 6.5 ? 1 : 0,
      ...ASKED,
    };
    if (frame.passengers.some((p, i) => p.belted !== belted[i])) {
      setBelted(frame.passengers.map((p) => p.belted));
    }
    if (car.current !== null) car.current.position.z = frame.along;
    focus.current = [kerbX, 0, frame.along];
    frame.passengers.forEach((p, i) => {
      const motion = motions[i]?.current;
      if (motion === undefined) return;
      motion.x = p.x;
      motion.z = p.z;
      motion.facing = p.facing;
      motion.speed = p.speed;
      motion.rest = p.rest;
      motion.clip = p.clip;
      motion.expression = p.expression;
      const wheel = rig.current?.steering;
      if (CREW[i]?.passenger.seat === 'driver' && p.clip === 'drive' && wheel !== undefined) {
        /* As the game has him, seen from outside (`DRIVER_WHEEL.outside`). */
        const { backM, stretch } = DRIVER_WHEEL.outside;
        const at = grips[i] ?? [new Vector3(), new Vector3()];
        if (lens !== 'seat') wheel.position.z = -backM;
        motion.grip = rimWrists(
          { x: kerbX, z: frame.along, facing: 0 },
          wheelAngle(state.current.steer),
          backM,
          at,
        );
        motion.gripStretch = stretch;
      } else {
        motion.grip = null;
      }
    });
    const now = lens === 'auto' ? tripLens(BEATS, clock.current) : lens;
    shown.current = now;
    if (now === 'seat' && camera instanceof PerspectiveCamera) {
      const pose = { x: kerbX, z: frame.along, facing: 0, colour: '', ...SEAT_CAR };
      eyes.step({
        ...{ on: true, car: { ...pose, steer: state.current.steer }, turned: 0, tilted: 0 },
        ...{ steering: false, still: true, aspect: camera.aspect, seconds: delta },
      });
      camera.position.set(eyes.x, eyes.y, eyes.z);
      eyes.ahead(look);
      camera.lookAt(look);
      camera.fov = driverFov(camera.aspect);
      camera.updateProjectionMatrix();
    } else if (now in FIXED) {
      const fixed = FIXED[now as FixedLens];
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
          {lens === 'seat' ? (
            <DriverPaws characterId={WHO} state={state} shown={always} holding={always} />
          ) : null}
          {CREW.map((c, i) => {
            if (lens === 'seat' && c.passenger.seat === 'driver') return null;
            const motion = motions[i];
            return motion === undefined ? null : (
              <CharacterRig key={c.id} characterId={c.id} motion={motion} />
            );
          })}
          {CREW.map((c, i) =>
            belted[i] === true ? <CarBelt key={`belt-${c.id}`} seat={c.passenger.seat} /> : null,
          )}
        </HeroCar>
      </group>
      {carLens === null ? null : <CarLens rigRef={rig} lens={carLens} />}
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
      <WorldLens />
    </Canvas>
  );
}
