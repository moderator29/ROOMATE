/**
 * Up Tern House's lift to the twelfth: the Freeloader alone in the car,
 * the button, the doors, a long look at himself in the mirror, the floors
 * counting, the chime, and the doors opening on the twelfth floor.
 *
 * The car is the game's own cabin (`world/building/cabin/LiftCabin.tsx`) on
 * Tern House's car (`TERN_CAR`), and every move it makes is the shared lift
 * machine's, replayed on the film's clock at the film's frame rate: the
 * doors, the indicator and the lit button never do a thing the machine did
 * not. Its chime, doors and hum are mixed from the same times
 * (`tools/film1/sound.ts`).
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import { MEET_FPS, meetSet } from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { FilmStage } from '../../film3/FilmStage.tsx';
import type { Shot } from '../../film3/ShotCamera.tsx';
import {
  CABIN_PANEL,
  LiftCabin,
  type LandingSigns,
} from '../../world/building/cabin/LiftCabin.tsx';
import {
  callHere,
  createCabinCar,
  pressClose,
  pressFloor,
  stepCabin,
  type CabinCar,
} from '../../world/building/cabin/cabinCar.ts';
import { TERN_CAR } from '../../world/leisure/liftRide.ts';
import { filmSeconds, smooth } from '../clock.ts';
import { talkAt, useFilmLips } from '../lips.ts';

const SET = meetSet('lift');
const T = (s: number): number => SET.from + s;

/** The machine's index for the twelfth floor, lobby first. */
const TWELFTH = TERN_CAR.stops.findIndex((stop) => stop.plate === '12');
/** The car was called before the set opens, so its doors stand open on the lobby. */
const CALLED_AT = -2;
/** Seconds into the set: the twelve pressed, the doors told to shut. */
const PRESS_AT = 0.5;
const CLOSE_AT = 0.8;
/** The doors stand open on the twelfth from about 10.8: he steps out. */
const OUT_AT = 10.3;

const SIGNS: LandingSigns = { ground: 'Tern House', upper: 'Studios 12A to 12C' };

/** Where he stands in the car (its frame: the sill at the origin, the car behind it). */
const SPOT = { x: 0.12, z: -0.78 } as const;
const TO_PANEL = Math.atan2(CABIN_PANEL.x - SPOT.x, CABIN_PANEL.z - SPOT.z);
const TO_MIRROR = Math.PI;
const TO_DOORS = 0;

const SHOTS: readonly Shot[] = [
  /* From beside the doors: him at the panel, then his back and his face in the mirror. */
  {
    from: T(0),
    to: T(5.6),
    drift: 0.004,
    keys: [
      { t: T(0), pos: [-0.5, 1.42, -0.12], look: [0.2, 1.0, -1.35], fov: 58 },
      { t: T(5.6), pos: [-0.48, 1.4, -0.2], look: [0.15, 1.02, -1.4], fov: 52 },
    ],
  },
  /* From the front corner by the doors: his face as the floors count up and the doors open. */
  {
    from: T(5.6),
    to: T(10.3),
    drift: 0.004,
    keys: [
      { t: T(5.6), pos: [-0.52, 1.4, -0.1], look: [0.12, 1.02, -0.85], fov: 62 },
      { t: T(10.3), pos: [-0.56, 1.39, -0.08], look: [0.12, 1.02, -0.8], fov: 64 },
    ],
  },
  /* From the back corner: the doors open on the twelfth floor and he walks out. */
  {
    from: T(10.3),
    to: T(11.2),
    drift: 0.004,
    keys: [
      { t: T(10.3), pos: [-0.58, 1.48, -1.3], look: [0.18, 0.98, 0.1], fov: 56 },
      { t: T(11.2), pos: [-0.56, 1.46, -1.22], look: [0.16, 1.0, 0.4], fov: 54 },
    ],
  },
];

/**
 * The car at film second `t`, replayed on the machine from the call at a
 * steady film frame, so a frame always shows the same car however it was
 * reached. Steps on from the last frame when the clock went forward.
 */
function useReplayedCar(): CabinCar {
  const shown = useMemo(() => createCabinCar(TERN_CAR, 0), []);
  const live = useRef<{ car: CabinCar; at: number; pressed: boolean; closed: boolean } | null>(
    null,
  );
  useFrame(() => {
    const t = filmSeconds() - SET.from;
    let run = live.current;
    if (run === null || t < run.at) {
      const car = createCabinCar(TERN_CAR, 0);
      callHere(car);
      run = { car, at: CALLED_AT, pressed: false, closed: false };
    }
    const dt = 1 / MEET_FPS;
    while (run.at + dt <= t + 1e-6) {
      if (!run.pressed && run.at >= PRESS_AT) {
        pressFloor(run.car, TWELFTH);
        run.pressed = true;
      }
      if (!run.closed && run.at >= CLOSE_AT) {
        pressClose(run.car);
        run.closed = true;
      }
      stepCabin(run.car, dt);
      run.at += dt;
    }
    live.current = run;
    shown.state = run.car.state;
  }, -6);
  return shown;
}

function Rider(): React.JSX.Element {
  const lips = useFilmLips();
  const motion = useRef<Motion>({
    x: SPOT.x,
    z: SPOT.z,
    facing: TO_PANEL,
    speed: 0,
    action: null,
    rest: null,
  });
  useFrame(() => {
    const t = filmSeconds() - SET.from;
    const m = motion.current;
    const out = smooth(t, OUT_AT, SET.to - SET.from);
    m.x = SPOT.x;
    m.z = SPOT.z + out * 1.3;
    m.speed = t >= OUT_AT ? 1.1 : 0;
    if (t < 1.4) {
      m.facing = TO_PANEL;
      m.clip = 'press-button';
      m.expression = 'smug';
    } else if (t < 5.6) {
      const turn = smooth(t, 1.4, 1.9);
      m.facing = TO_PANEL + (TO_MIRROR - TO_PANEL) * turn;
      m.clip = t < 2.0 ? null : 'pose-nod';
      m.expression = 'smug';
    } else {
      m.facing = TO_DOORS;
      m.clip = t >= OUT_AT ? null : t >= 8.5 ? 'cheer' : 'look-around';
      m.expression = t >= 8.5 ? 'happy' : 'neutral';
    }
    m.talk = talkAt(lips, 'freeloader', filmSeconds());
  });
  return <CharacterRig characterId="freeloader" motion={motion} framed />;
}

function Cabin(): React.JSX.Element {
  const car = useReplayedCar();
  return (
    <>
      <LiftCabin car={car} driven signs={SIGNS} />
      <Rider />
    </>
  );
}

export function LiftSet(): React.JSX.Element {
  return (
    <FilmStage shots={SHOTS} tone="neutral" exposure={1.0} far={60} seconds={filmSeconds}>
      <color attach="background" args={['#1b1c20']} />
      <hemisphereLight args={['#fff4e4', '#5a4c40', 0.55]} />
      <Environment resolution={128} frames={1}>
        <Lightformer
          form="rect"
          intensity={1.2}
          color="#fff1dc"
          position={[0, 4, 0]}
          rotation-x={Math.PI / 2}
          scale={[6, 6, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.5}
          color="#c9d6e6"
          position={[4, 1.5, 0]}
          rotation-y={-Math.PI / 2}
          scale={[6, 3, 1]}
        />
        <Lightformer
          form="rect"
          intensity={0.4}
          color="#ffd9b0"
          position={[-4, 1.5, 0]}
          rotation-y={Math.PI / 2}
          scale={[6, 3, 1]}
        />
      </Environment>
      <Cabin />
    </FilmStage>
  );
}
