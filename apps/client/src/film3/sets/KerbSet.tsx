/**
 * 26 to 41.2 s: the kerb outside Number 14 under snow. The Boss claps them
 * in, five raccoons fold into a car built for four, the rear door shuts on
 * the Freeloader's tail, and the Boss, in sunglasses, says tails grow back.
 *
 * The street is the game's winter Row (`WinterRow`), the car Lane D's hero
 * car (`FilmCar`); the crew ride in the car's frame.
 */

import { useMemo, useRef } from 'react';
import type { HeroDoor, HeroSeat } from '@roomate/content';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { Actors, act, motionAt, type Cast } from '../cast.tsx';
import { filmSeconds } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';
import { FilmCar, seatIn, swing, useCarAnchor, waitAt, type CarPose } from '../props/FilmCar.tsx';
import { WinterRow } from './WinterRow.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** The car at the kerb outside Number 14, nose east. */
export const KERB_CAR = { x: -16.6, z: 20.7, heading: Math.PI / 2 } as const;

/** Car frame to world, for the world shots. */
function world(lx: number, y: number, lz: number): [number, number, number] {
  return [KERB_CAR.x + lz, y, KERB_CAR.z - lx];
}

const SEATS: Readonly<Record<Who, HeroSeat>> = {
  boss: 'driver',
  gymbro: 'front',
  billpayer: 'rearRight',
  nightowl: 'rearMiddle',
  freeloader: 'rearLeft',
};

/** When each climbs in, film seconds. */
const BOARD: Readonly<Record<Who, number>> = {
  gymbro: 30.0,
  boss: 30.35,
  billpayer: 30.75,
  nightowl: 31.2,
  freeloader: 33.3,
};

const PULL_AWAY = 40.7;

const SHOTS: readonly Shot[] = [
  {
    from: 26,
    to: 27.6,
    drift: 0.04,
    keys: [
      { t: 26, pos: [-8.5, 6.5, 31], look: [-17.2, 1.2, 19.8], fov: 42 },
      { t: 27.6, pos: [-10.8, 3.6, 28.2], look: [-17.2, 1.0, 20.0], fov: 40 },
    ],
  },
  {
    from: 27.6,
    to: 30,
    drift: 0.015,
    keys: [
      { t: 27.6, pos: world(3.15, 1.3, 0.25), look: world(1.48, 1.12, -0.34), fov: 36 },
      { t: 30, pos: world(2.9, 1.28, 0.05), look: world(1.48, 1.1, -0.34), fov: 32 },
    ],
  },
  {
    from: 30,
    to: 31.4,
    drift: 0.02,
    keys: [
      { t: 30, pos: world(2.9, 1.55, 1.7), look: world(0, 0.95, -0.6), fov: 46 },
      { t: 31.4, pos: world(2.8, 1.5, 1.2), look: world(0, 0.95, -0.6), fov: 44 },
    ],
  },
  {
    from: 31.4,
    to: 34.8,
    rel: true,
    keys: [
      { t: 31.4, pos: [0, 1.3, 0.05], look: [0, 1.02, -1.05], fov: 66 },
      { t: 34.8, pos: [0.02, 1.3, -0.02], look: [0.04, 1.02, -1.05], fov: 62 },
    ],
  },
  {
    from: 34.8,
    to: 37.45,
    rel: true,
    keys: [
      { t: 34.8, pos: [0.1, 1.42, -0.42], look: [0.46, 1.04, -1.08], fov: 46 },
      { t: 37.45, pos: [0.12, 1.41, -0.46], look: [0.46, 1.04, -1.08], fov: 40 },
    ],
  },
  {
    from: 37.45,
    to: 39.95,
    rel: true,
    keys: [
      { t: 37.45, pos: [0.06, 1.25, 0.68], look: [0.42, 1.1, -0.2], fov: 52 },
      { t: 39.95, pos: [0.08, 1.24, 0.62], look: [0.42, 1.1, -0.2], fov: 46 },
    ],
  },
  {
    from: 39.95,
    to: 41.2,
    rel: true,
    keys: [
      { t: 39.95, pos: [-0.08, 1.42, -0.4], look: [-0.46, 1.05, -1.07], fov: 44 },
      { t: 41.2, pos: [-0.1, 1.41, -0.44], look: [-0.46, 1.05, -1.07], fov: 40 },
    ],
  },
];

function pose(t: number): CarPose {
  const d = Math.max(0, t - PULL_AWAY);
  const along = 0.5 * 2.4 * d * d;
  return {
    x: KERB_CAR.x + along,
    z: KERB_CAR.z,
    heading: KERB_CAR.heading,
    rolled: along,
    pitch: d > 0 ? -0.02 * Math.max(0, 1 - d / 2) : 0,
  };
}

function doors(t: number): Readonly<Record<HeroDoor, number>> {
  const front = swing(t, 29.5, 32.2);
  return {
    fl: front,
    fr: front,
    rr: swing(t, 29.6, 32.4),
    /* Shut on his tail, opened a crack, shut properly. */
    rl: Math.max(swing(t, 29.6, 34.45, 0.55), swing(t, 36.05, 36.5, 0.3) * 0.45),
  };
}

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

const VIEWER = { x: KERB_CAR.x, z: KERB_CAR.z - 2 } as const;

export function KerbSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);

  const direct = (): void => {
    const t = filmSeconds();
    for (const who of Object.keys(SEATS) as Who[]) {
      const m = cast[who];
      if (t >= BOARD[who]) seatIn(m, SEATS[who], false);
      else waitAt(m, SEATS[who], who === 'boss' ? Math.PI / 2 : undefined);
    }
    const { boss, gymbro, billpayer, nightowl, freeloader } = cast;
    if (t < BOARD.boss) act(boss, t >= 27.6 && t < 30 ? 'cheer' : 'listen', 'happy');
    else act(boss, t >= 37.4 && t < 40 ? 'talk' : null, t >= 37.4 ? 'smug' : 'neutral');
    if (t >= PULL_AWAY - 0.4) boss.clip = 'drive';
    act(gymbro, t < BOARD.gymbro ? 'hands-hips' : null, 'happy');
    act(
      billpayer,
      t < BOARD.billpayer ? 'eye-roll' : null,
      t >= 39.9 ? 'neutral' : t >= 31.3 ? 'frustrated' : 'neutral',
    );
    act(nightowl, t < BOARD.nightowl ? 'look-around' : null, t >= 34.8 ? 'surprised' : 'happy');
    act(
      freeloader,
      t < BOARD.freeloader ? 'carry' : null,
      t >= 34.5 && t < 37.4 ? 'angry' : t >= 37.4 ? 'frustrated' : 'smug',
    );
  };

  return (
    <FilmStage shots={SHOTS} anchor={anchor} tone="agx" exposure={1.0}>
      <WinterRow hour={10.4} viewer={VIEWER}>
        <FilmCar pose={pose} doors={doors} rigRef={rig}>
          <Actors cast={cast} who={WHO} direct={direct} />
        </FilmCar>
      </WinterRow>
    </FilmStage>
  );
}
