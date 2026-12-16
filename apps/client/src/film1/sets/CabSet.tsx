/**
 * Plan B: the Freeloader, left on the kerb when the car pulled away, flags
 * a cab. It brakes in beside him, and then we are in the back seat with
 * him, the Row going by in the side glass and the road ahead through the
 * windscreen, on the way to a friend at Tower Quay.
 *
 * The cab is the game's hero car in its taxi livery (`HeroCar`), driven by
 * the Musician; who sits where, belted, legs in the footwell, is the game's
 * own trip (`tripAt`). The car's road pose is a plain function of the film
 * second: a brake to the kerb, then a cruise along the sunny stretch of the
 * Row by Number 14, each inside shot on its own stretch so it never drives
 * off the end of the street.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { meetSet } from '@roomate/content';
import { CharacterRig } from '../../scene/CharacterRig.tsx';
import type { Motion } from '../../scene/motion.ts';
import { FilmStage } from '../../film3/FilmStage.tsx';
import type { Shot } from '../../film3/ShotCamera.tsx';
import { WinterRow } from '../../film3/sets/WinterRow.tsx';
import { ridePose, useCarAnchor } from '../../film3/props/FilmCar.tsx';
import { CarBelt } from '../../world/vehicles/hero/CarBelt.tsx';
import { HeroCar } from '../../world/vehicles/hero/HeroCar.tsx';
import { PARKED, type HeroCarRig, type HeroCarState } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt, tripBeats, type Passenger } from '../../world/vehicles/hero/ride.ts';
import { filmSeconds, smooth } from '../clock.ts';
import { talkAt, useFilmLips } from '../lips.ts';

const SET = meetSet('cab');
const T = (s: number): number => SET.from + s;

/** The kerb outside Number 14, nose east along the Row, where the ride left him. */
const KERB = { x: -21.5, z: 21.9 } as const;
const YAW = Math.PI / 2;
/** Where he was left standing (`RideSet`). */
const LEFT_BEHIND = { x: KERB.x - 1.2, z: KERB.z - 2.6 } as const;

/** The cab brakes to a stop at the kerb this far into the set, at this rate. */
const STOP_AT = 4.4;
const BRAKE = 2.2;
/** The cut into the back seat: from here the cab is on the move. */
const INSIDE_AT = 5.0;
const CRUISE = 6;
/** Each inside shot's own stretch of the Row: where it starts and when. */
const STRETCHES: readonly { readonly from: number; readonly x0: number }[] = [
  { from: INSIDE_AT, x0: -16 },
  { from: 9.6, x0: -12 },
];

type Who = 'musician' | 'freeloader';
const CREW: readonly { readonly id: Who; readonly passenger: Passenger }[] = [
  { id: 'musician', passenger: { seat: 'driver', order: 0 } },
  { id: 'freeloader', passenger: { seat: 'rearLeft', order: 1 } },
];
const PASSENGERS = CREW.map((c) => c.passenger);
/** Everyone as the trip has them on the move: sat, belted. */
const RIDING = tripAt(tripBeats(PASSENGERS).away + 2, PASSENGERS).passengers;

interface RoadPose {
  readonly x: number;
  readonly rolled: number;
  readonly accel: number;
}

/** The cab along the Row at set second `s`. */
function road(s: number): RoadPose {
  if (s < INSIDE_AT) {
    const left = Math.max(0, STOP_AT - s);
    const x = KERB.x - 0.5 * BRAKE * left * left;
    return { x, rolled: x - KERB.x, accel: left > 0 ? -BRAKE : 0 };
  }
  const stretch = [...STRETCHES].reverse().find((one) => s >= one.from);
  const x = (stretch?.x0 ?? 0) + (s - (stretch?.from ?? INSIDE_AT)) * CRUISE;
  return { x, rolled: x - KERB.x + 40, accel: 0 };
}

const SHOTS: readonly Shot[] = [
  /* On the pavement with him: the arm up, the cab braking in out of the Row. */
  {
    from: T(0),
    to: T(INSIDE_AT),
    drift: 0.015,
    keys: [
      { t: T(0), pos: [-18.6, 1.3, 18.0], look: [-26.0, 0.95, 20.9], fov: 40 },
      { t: T(INSIDE_AT), pos: [-18.9, 1.28, 18.1], look: [-22.6, 0.95, 21.1], fov: 38 },
    ],
  },
  /* In the back with him, from the front: his face, the Row going by in the side glass. */
  {
    from: T(INSIDE_AT),
    to: T(9.6),
    rel: true,
    keys: [
      { t: T(INSIDE_AT), pos: [-0.12, 1.3, 0.05], look: [0.36, 1.02, -1.05], fov: 62 },
      { t: T(9.6), pos: [-0.1, 1.29, -0.02], look: [0.36, 1.02, -1.05], fov: 56 },
    ],
  },
  /* From the back seat: the driver, the dash and the road ahead through the windscreen. */
  {
    from: T(9.6),
    to: T(99),
    rel: true,
    keys: [
      { t: T(9.6), pos: [-0.08, 1.3, -1.2], look: [0.05, 1.08, 3], fov: 60 },
      { t: T(14), pos: [-0.06, 1.3, -1.12], look: [0.05, 1.08, 3], fov: 56 },
    ],
  },
];

function newMotion(): { current: Motion } {
  return { current: { x: 0, z: 0, facing: 0, speed: 0, action: null, rest: null } };
}

function Cab({ rigRef }: { readonly rigRef: { current: HeroCarRig | null } }): React.JSX.Element {
  const lips = useFilmLips();
  const car = useRef<Group>(null);
  const kerbside = useRef<Group>(null);
  const inside = useRef<Group>(null);
  const state = useRef<HeroCarState>(PARKED);
  const riders = useMemo(() => CREW.map(() => newMotion()), []);
  const waiting = useMemo(newMotion, []);
  useFrame(() => {
    const t = filmSeconds();
    const s = t - SET.from;
    const p = road(s);
    const g = car.current;
    if (g !== null) g.position.x = p.x;
    const bounce = s >= INSIDE_AT ? Math.sin(s * 9.1) * 0.006 + Math.sin(s * 3.7 + 1) * 0.004 : 0;
    state.current = {
      ...PARKED,
      rolledM: p.rolled,
      pitch: -0.006 * p.accel,
      bounce,
      dash: 1,
      braking: p.accel < 0,
    };
    CREW.forEach((c, i) => {
      const m = riders[i]?.current;
      const pose = RIDING[i];
      if (m === undefined || pose === undefined) return;
      ridePose(m, pose);
      /* The city out of the window, starstruck; then his line to the driver; then delighted. */
      m.expression =
        c.id !== 'freeloader' ? 'neutral' : s < 7.2 ? 'starstruck' : s < 11.2 ? 'smug' : 'happy';
      m.talk = talkAt(lips, c.id, t);
    });
    /* On the kerb: the arm up at the cab, then a look back at us, pleased with himself. */
    const m = waiting.current;
    const toCab = Math.atan2(p.x - LEFT_BEHIND.x, KERB.z - LEFT_BEHIND.z);
    const turn = smooth(s, 3.2, 3.8);
    m.x = LEFT_BEHIND.x;
    m.z = LEFT_BEHIND.z;
    m.speed = 0;
    m.facing = toCab + (Math.atan2(1, 0.4) - toCab) * turn;
    m.clip = s < 0.4 ? 'look-around' : s < 3.2 ? 'wave' : 'pose-nod';
    m.expression = s < 3.2 ? 'neutral' : 'smug';
    m.talk = 0;
    if (kerbside.current !== null) kerbside.current.visible = s < INSIDE_AT;
    if (inside.current !== null) inside.current.visible = s >= INSIDE_AT;
  }, -4);
  return (
    <>
      <group ref={car} position={[KERB.x, 0, KERB.z]} rotation-y={YAW}>
        <HeroCar livery="taxi" state={state} rigRef={rigRef}>
          {CREW.map((c, i) => {
            const motion = riders[i];
            if (motion === undefined) return null;
            const rider = (
              <>
                <CharacterRig characterId={c.id} motion={motion} framed />
                <CarBelt seat={c.passenger.seat} />
              </>
            );
            /* His seat stays empty, belt and all, until the cut in. */
            return c.id === 'freeloader' ? (
              <group key={c.id} ref={inside}>
                {rider}
              </group>
            ) : (
              <group key={c.id}>{rider}</group>
            );
          })}
        </HeroCar>
      </group>
      <group ref={kerbside}>
        <CharacterRig characterId="freeloader" motion={waiting} framed />
      </group>
    </>
  );
}

export function CabSet(): React.JSX.Element {
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);
  return (
    <FilmStage shots={SHOTS} anchor={anchor} tone="agx" exposure={1.0} seconds={filmSeconds}>
      <WinterRow hour={12.2} viewer={{ x: KERB.x + 10, z: KERB.z }}>
        <Cab rigRef={rig} />
      </WinterRow>
    </FilmStage>
  );
}
