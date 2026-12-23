/**
 * 41.2 to 59.2 s: the drive to the airport, along the winter Row. Inside
 * the car: the Night Owl's wrong left, the Boss who is the map (the dash
 * lens on his face and eyes), the Bill-Payer counting bakeries, the Gym Bro
 * who could carry the car. Outside: the pull-away and a tracking shot.
 *
 * Each shot has its own stretch of street (`STRETCHES`), so the car never
 * drives off the end of the Row; inside a shot it moves without a break.
 */

import { useMemo, useRef } from 'react';
import type { HeroDoor } from '@roomate/content';
import { CarBelt } from '../../world/vehicles/hero/CarBelt.tsx';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt } from '../../world/vehicles/hero/ride.ts';
import { Actors, motionAt, type Cast } from '../cast.tsx';
import { filmSeconds } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';
import {
  FilmCar,
  holdWheel,
  ridePose,
  useCarAnchor,
  wheelSway,
  type CarPose,
} from '../props/FilmCar.tsx';
import { CREW_LIST, KERB_CAR, PULL_AWAY, TRIP } from './KerbSet.tsx';
import { WinterRow } from './WinterRow.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** Everyone as the game's trip has them on the move: sat, belted, legs in the footwell. */
const RIDING = tripAt(TRIP.away + 2, CREW_LIST).passengers;
const ORDER: readonly Who[] = ['boss', 'gymbro', 'billpayer', 'nightowl', 'freeloader'];

const ACCEL = 2.4;
const CRUISE = 7;

/**
 * Where the car is along the Row in each shot: from `x0` at `from`, at cruise.
 * Kept to the sunny stretch by Number 14: further west the towers shade the
 * street and the car goes dark.
 */
const STRETCHES: readonly { readonly from: number; readonly x0: number }[] = [
  { from: 44.2, x0: -12 },
  { from: 47.6, x0: -16 },
  { from: 49.8, x0: -8 },
  { from: 53.2, x0: -14 },
  { from: 56.0, x0: -6 },
];

function along(t: number): number {
  const d = Math.max(0, t - PULL_AWAY);
  const toCruise = CRUISE / ACCEL;
  return d < toCruise
    ? 0.5 * ACCEL * d * d
    : 0.5 * ACCEL * toCruise * toCruise + (d - toCruise) * CRUISE;
}

function pose(t: number): CarPose {
  const stretch = [...STRETCHES].reverse().find((s) => t >= s.from);
  const x =
    stretch === undefined ? KERB_CAR.x + along(t) : stretch.x0 + (t - stretch.from) * CRUISE;
  /* A soft road: the body breathes a centimetre at cruise. */
  const bounce = Math.sin(t * 9.1) * 0.006 + Math.sin(t * 3.7 + 1) * 0.004;
  return {
    x,
    z: KERB_CAR.z,
    heading: KERB_CAR.heading,
    rolled: along(t) + x,
    bounce,
    pitch: Math.sin(t * 2.3) * 0.002,
    steer: wheelSway(t),
    dash: 1,
  };
}

const SHUT: Readonly<Record<HeroDoor, number>> = { fl: 0, fr: 0, rl: 0, rr: 0 };

const SHOTS: readonly Shot[] = [
  {
    from: 41.2,
    to: 44.2,
    drift: 0.03,
    keys: [
      { t: 41.2, pos: [-25, 4.6, 26.5], look: [-14, 1.0, 20.7], fov: 42 },
      { t: 44.2, pos: [-15, 3.4, 26.0], look: [-3, 1.0, 20.7], fov: 40 },
    ],
  },
  /* Down the road between the two in front, over their shoulders, never from inside one of them. */
  {
    from: 44.2,
    to: 45.4,
    rel: true,
    keys: [
      { t: 44.2, pos: [0, 1.4, -0.42], look: [0.02, 1.0, 6], fov: 62 },
      { t: 45.4, pos: [0.01, 1.4, -0.36], look: [0.02, 1.0, 6], fov: 60 },
    ],
  },
  {
    from: 45.4,
    to: 47.6,
    rel: true,
    keys: [
      { t: 45.4, pos: [-0.04, 1.42, -0.36], look: [0.02, 1.04, -1.07], fov: 58 },
      { t: 47.6, pos: [-0.04, 1.41, -0.42], look: [0.02, 1.06, -1.07], fov: 50 },
    ],
  },
  {
    from: 47.6,
    to: 49.8,
    rel: true,
    keys: [
      { t: 47.6, pos: [3.4, 1.2, 1.4], look: [0, 1.0, 0.0], fov: 40 },
      { t: 49.8, pos: [3.1, 1.15, -0.6], look: [0, 1.0, -0.4], fov: 40 },
    ],
  },
  {
    from: 49.8,
    to: 53.2,
    rel: true,
    keys: [
      { t: 49.8, pos: [0.06, 1.25, 0.68], look: [0.42, 1.12, -0.2], fov: 54 },
      { t: 53.2, pos: [0.1, 1.24, 0.58], look: [0.42, 1.12, -0.2], fov: 44 },
    ],
  },
  {
    from: 53.2,
    to: 56,
    rel: true,
    keys: [
      { t: 53.2, pos: [-0.08, 1.42, -0.38], look: [-0.46, 1.05, -1.07], fov: 46 },
      { t: 56, pos: [-0.1, 1.41, -0.44], look: [-0.46, 1.05, -1.07], fov: 40 },
    ],
  },
  {
    from: 56,
    to: 59.2,
    rel: true,
    keys: [
      { t: 56, pos: [-0.1, 1.25, 0.66], look: [-0.4, 1.14, 0], fov: 52 },
      { t: 59.2, pos: [-0.12, 1.24, 0.58], look: [-0.4, 1.14, 0], fov: 46 },
    ],
  },
];

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(0, 0),
    gymbro: motionAt(0, 0),
    billpayer: motionAt(0, 0),
    nightowl: motionAt(0, 0),
    boss: motionAt(0, 0),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

/*
 * Held at the kerb: the car only drives the stretch by Number 14. Moving the
 * Row's viewer with the car turned the street night-dark (docs/TODO.md).
 */
const VIEWER = { x: KERB_CAR.x, z: KERB_CAR.z - 2 } as const;

export function DriveSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);

  const direct = (): void => {
    const t = filmSeconds();
    ORDER.forEach((who, i) => {
      const p = RIDING[i];
      if (p !== undefined) ridePose(cast[who], p);
    });
    /* In the car only the faces act: the trip's own clips keep the legs in the footwell. */
    const { boss, gymbro, billpayer, nightowl, freeloader } = cast;
    holdWheel(rig.current, boss);
    boss.expression = t >= 49.8 && t < 53.2 ? 'smug' : 'happy';
    nightowl.expression = t >= 45.4 ? 'happy' : 'neutral';
    billpayer.expression = t >= 53 ? 'frustrated' : 'neutral';
    gymbro.expression = t >= 56 ? 'happy' : 'neutral';
    freeloader.expression = t >= 41.2 && t < 45 ? 'frustrated' : 'sleepy';
  };

  return (
    <FilmStage shots={SHOTS} anchor={anchor} tone="agx" exposure={1.0}>
      {/* 10.4, the kerb's hour: at 10.6 this set rendered with the car unlit (see docs/TODO.md). */}
      <WinterRow hour={10.4} viewer={VIEWER}>
        <FilmCar pose={pose} doors={() => SHUT} rigRef={rig}>
          <Actors cast={cast} who={WHO} direct={direct} />
          {CREW_LIST.map((c) => (
            <CarBelt key={c.seat} seat={c.seat} />
          ))}
        </FilmCar>
      </WinterRow>
    </FilmStage>
  );
}
