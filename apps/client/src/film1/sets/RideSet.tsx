/**
 * Off to the mall, in the game's own car. The crew climb in outside Number
 * 14 one at a time — the pick-up the car's ride plays (`world/vehicles/
 * hero/ride.ts`) — the doors shut, and the car pulls away down the snowy
 * Row. Four seats, five raccoons: the Freeloader is left on the kerb.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { meetSet, type CharacterId } from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { FilmStage } from '../../film3/FilmStage.tsx';
import type { Shot } from '../../film3/ShotCamera.tsx';
import { WinterRow } from '../../film3/sets/WinterRow.tsx';
import { HeroCar } from '../../world/vehicles/hero/HeroCar.tsx';
import { PARKED, type HeroCarState } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt, type Passenger } from '../../world/vehicles/hero/ride.ts';
import { filmSeconds, smooth } from '../clock.ts';
import { talkAt, useFilmLips } from '../lips.ts';

const SET = meetSet('ride');
const T = (s: number): number => SET.from + s;
/** The pick-up's own clock is this far ahead of the set's: the doors open at once. */
const RIDE_LEAD = 0.7;

/** At the kerb outside Number 14, nose east along the Row. */
const KERB = { x: -21.5, z: 21.9 } as const;
/** The car's frame to the world's: its nose (+z) points down the Row (+x). */
const YAW = Math.PI / 2;

const CREW: readonly { readonly id: CharacterId; readonly passenger: Passenger }[] = [
  { id: 'boss', passenger: { seat: 'driver', order: 0 } },
  { id: 'gymbro', passenger: { seat: 'front', order: 1 } },
  { id: 'nightowl', passenger: { seat: 'rearLeft', order: 2 } },
  { id: 'billpayer', passenger: { seat: 'rearRight', order: 3 } },
];
const PASSENGERS = CREW.map((c) => c.passenger);

/** The Freeloader's spot on the pavement, by the rear door. */
const LEFT_BEHIND = { x: KERB.x - 1.2, z: KERB.z - 2.6 } as const;

/** Where the lens stands for the close shot on him, from the pavement side. */
const CLOSE = { x: LEFT_BEHIND.x - 1.0, z: LEFT_BEHIND.z - 1.7 } as const;
const TO_CLOSE = Math.atan2(CLOSE.x - LEFT_BEHIND.x, CLOSE.z - LEFT_BEHIND.z);
/** When the lens moves alongside the car, seconds into the set. */
const TRACK_FROM = 11.0;

const SHOTS: readonly Shot[] = [
  /* The crew climbing in, three-quarter from the road, Number 14 behind. */
  {
    from: T(0),
    to: T(4.6),
    drift: 0.02,
    keys: [
      {
        t: T(0),
        pos: [KERB.x + 5.6, 1.7, KERB.z + 5.4],
        look: [KERB.x, 1.0, KERB.z - 0.4],
        fov: 38,
      },
      {
        t: T(4.6),
        pos: [KERB.x + 4.4, 1.55, KERB.z + 4.6],
        look: [KERB.x - 0.2, 1.0, KERB.z - 0.6],
        fov: 36,
      },
    ],
  },
  /* From the pavement behind him: the doors shut and the car pulls away without him. */
  {
    from: T(4.6),
    to: T(8.6),
    drift: 0.015,
    keys: [
      {
        t: T(4.6),
        pos: [LEFT_BEHIND.x - 2.6, 1.35, LEFT_BEHIND.z - 1.9],
        look: [KERB.x + 1.5, 0.9, KERB.z + 0.6],
        fov: 42,
      },
      {
        t: T(8.6),
        pos: [LEFT_BEHIND.x - 2.3, 1.3, LEFT_BEHIND.z - 1.7],
        look: [KERB.x + 5.5, 0.9, KERB.z + 0.6],
        fov: 40,
      },
    ],
  },
  /* On his face for the punchline. */
  {
    from: T(8.6),
    to: T(TRACK_FROM),
    drift: 0.008,
    keys: [
      {
        t: T(8.6),
        pos: [CLOSE.x, 1.12, CLOSE.z],
        look: [LEFT_BEHIND.x, 0.98, LEFT_BEHIND.z],
        fov: 34,
      },
      {
        t: T(TRACK_FROM),
        pos: [CLOSE.x + 0.15, 1.08, CLOSE.z + 0.25],
        look: [LEFT_BEHIND.x, 0.98, LEFT_BEHIND.z],
        fov: 32,
      },
    ],
  },
  /* Alongside the car down the Row: the lens in `Ride` follows it; this holds the place. */
  { from: T(TRACK_FROM), to: T(99), keys: [{ t: T(TRACK_FROM), pos: [0, 2, 0], look: [1, 1, 0] }] },
];

function newMotion(): { current: Motion } {
  return { current: { x: 0, z: 0, facing: 0, speed: 0, action: null, rest: null } };
}

function Ride(): React.JSX.Element {
  const lips = useFilmLips();
  const car = useRef<Group>(null);
  const state = useRef<HeroCarState>(PARKED);
  const motions = useMemo(() => CREW.map(() => newMotion()), []);
  const freeloader = useMemo(() => newMotion(), []);
  useFrame(({ camera }) => {
    const s = filmSeconds() - SET.from;
    const frame = tripAt(s + RIDE_LEAD, PASSENGERS);
    state.current = { ...frame.car };
    if (car.current !== null) car.current.position.x = KERB.x + frame.along;
    frame.passengers.forEach((p, i) => {
      const motion = motions[i]?.current;
      const who = CREW[i]?.id;
      if (motion === undefined || who === undefined) return;
      motion.x = p.x;
      motion.z = p.z;
      motion.facing = p.facing;
      motion.rest = p.rest;
      motion.clip = p.clip;
      motion.expression = p.expression ?? (who === 'gymbro' ? 'happy' : null);
      motion.talk = talkAt(lips, who, filmSeconds());
    });
    /* Left on the kerb: waits his turn, watches them go, then turns to us. */
    const m = freeloader.current;
    const carX = KERB.x + frame.along;
    const watching = Math.atan2(carX - LEFT_BEHIND.x, KERB.z - LEFT_BEHIND.z);
    const turn = smooth(s, 8.3, 8.9);
    m.x = LEFT_BEHIND.x;
    m.z = LEFT_BEHIND.z;
    m.speed = 0;
    m.facing = watching + (TO_CLOSE - watching) * turn;
    m.clip = s < 5.6 ? 'listen' : s < 6.6 ? 'double-take' : s < 9.4 ? 'hands-hips' : 'shrug';
    m.expression = s < 5.6 ? 'neutral' : s < 8.6 ? 'surprised' : 'smug';
    m.talk = talkAt(lips, 'freeloader', filmSeconds());
    /* Alongside the car, at its pace, the Row going by behind it. */
    if (s >= TRACK_FROM) {
      const k = s - TRACK_FROM;
      camera.position.set(carX + 2.4 - k * 0.5, 1.3 + k * 0.12, KERB.z + 5.6);
      camera.lookAt(carX + 0.5, 0.95, KERB.z);
    }
  });
  return (
    <>
      <group ref={car} position={[KERB.x, 0, KERB.z]} rotation-y={YAW}>
        <HeroCar livery="private" paint="#2f6b5a" state={state}>
          {CREW.map((c, i) => {
            const motion = motions[i];
            return motion === undefined ? null : (
              <CharacterRig key={c.id} characterId={c.id} motion={motion} />
            );
          })}
        </HeroCar>
      </group>
      <CharacterRig characterId="freeloader" motion={freeloader} />
    </>
  );
}

export function RideSet(): React.JSX.Element {
  return (
    <FilmStage shots={SHOTS} tone="agx" exposure={1.0} seconds={filmSeconds}>
      <WinterRow hour={12.2} viewer={{ x: KERB.x + 10, z: KERB.z }}>
        <Ride />
      </WinterRow>
    </FilmStage>
  );
}
