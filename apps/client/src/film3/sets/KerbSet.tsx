/**
 * 26 to 41.2 s: the kerb outside Number 14 under snow. The Boss claps them
 * in, five raccoons fold into a car built for four, the rear door shuts on
 * the Freeloader's tail, and the Boss, in sunglasses, says tails grow back
 * while the belts click, the key turns and the dials sweep.
 *
 * The street is the game's winter Row (`WinterRow`), the car Lane D's hero
 * car (`FilmCar`), and getting in is the game's own trip (`tripAt`, the
 * flows builder's): each door opens as its rider reaches it, he climbs in
 * with his legs into the footwell, the door shuts, the belts go on, the
 * engine starts, all on the film's clock.
 */

import { useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { HeroDoor } from '@roomate/content';
import { CarBelt } from '../../world/vehicles/hero/CarBelt.tsx';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt, tripBeats, type Passenger } from '../../world/vehicles/hero/ride.ts';
import { Actors, motionAt, type Cast } from '../cast.tsx';
import { filmSeconds } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import type { Shot } from '../ShotCamera.tsx';
import { FilmCar, ridePose, swing, useCarAnchor, type CarPose } from '../props/FilmCar.tsx';
import { WinterRow } from './WinterRow.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** The car at the kerb outside Number 14, nose east. */
export const KERB_CAR = { x: -16.6, z: 20.7, heading: Math.PI / 2 } as const;

/** Car frame to world, for the world shots. */
function world(lx: number, y: number, lz: number): [number, number, number] {
  return [KERB_CAR.x + lz, y, KERB_CAR.z - lx];
}

/**
 * Who sits where, in the order they get in. The Night Owl takes the middle
 * of the back through the left door, and the Freeloader, last, folds in
 * after him: five in a car built for four.
 */
const CREW: Readonly<Record<Who, Passenger>> = {
  boss: { seat: 'driver', order: 0 },
  gymbro: { seat: 'front', order: 1 },
  billpayer: { seat: 'rearRight', order: 2 },
  nightowl: { seat: 'rearMiddle', order: 3 },
  freeloader: { seat: 'rearLeft', order: 4 },
};
const ORDER: readonly Who[] = ['boss', 'gymbro', 'billpayer', 'nightowl', 'freeloader'];
export const CREW_LIST: readonly Passenger[] = ORDER.map((who) => CREW[who]);
export const TRIP = tripBeats(CREW_LIST);

/* The last door shuts on the Freeloader's tail at 34.45 s. */
const TRIP_LEAD = 34.45 - TRIP.allShut;

/** The handbrake off: the trip's own pull-away, on the film's clock. */
export const PULL_AWAY = TRIP_LEAD + TRIP.away;

/** Seconds into the trip at a film moment. */
function tripSeconds(t: number): number {
  return Math.max(0, t - TRIP_LEAD);
}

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
  /*
   * From the middle of the dashboard, out of the open driver's door at the
   * Boss as he calls them in and climbs in. Any further back is where the Gym
   * Bro's head is once he is in his seat.
   */
  {
    from: 27.6,
    to: 30,
    rel: true,
    keys: [
      { t: 27.6, pos: [-0.05, 1.42, 0.55], look: [1.6, 1.1, -0.4], fov: 52 },
      { t: 30, pos: [-0.06, 1.42, 0.53], look: [1.2, 1.05, -0.35], fov: 50 },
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
      { t: 31.4, pos: [-0.04, 1.3, 0.05], look: [0, 1.02, -1.05], fov: 66 },
      { t: 34.8, pos: [-0.03, 1.3, -0.02], look: [0.04, 1.02, -1.05], fov: 62 },
    ],
  },
  {
    from: 34.8,
    to: 37.45,
    rel: true,
    keys: [
      { t: 34.8, pos: [1.45, 1.32, 0.45], look: [0.45, 1.06, -0.85], fov: 44 },
      { t: 37.45, pos: [1.38, 1.3, 0.35], look: [0.45, 1.06, -0.85], fov: 40 },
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
  /* The mirror's view back down the car, the dials lit: "They do not." */
  {
    from: 39.95,
    to: 41.2,
    rel: true,
    keys: [
      { t: 39.95, pos: [-0.04, 1.36, 0.28], look: [0.02, 1.04, -0.9], fov: 64 },
      { t: 41.2, pos: [-0.04, 1.35, 0.24], look: [0.02, 1.04, -0.9], fov: 60 },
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
    dash: tripAt(tripSeconds(t), CREW_LIST).car.dash,
  };
}

function doors(t: number): Readonly<Record<HeroDoor, number>> {
  const d = tripAt(tripSeconds(t), CREW_LIST).car.doors;
  /* Shut on his tail, opened a crack to free it, shut properly. */
  return { ...d, rl: Math.max(d.rl, swing(t, 36.05, 36.5, 0.3) * 0.45) };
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

/** The belts each rider has done up, drawn in the car's frame. */
function Belts(): React.JSX.Element {
  const [on, setOn] = useState<readonly boolean[]>([]);
  useFrame(() => {
    const now = tripAt(tripSeconds(filmSeconds()), CREW_LIST).passengers.map((p) => p.belted);
    if (now.some((b, i) => b !== on[i])) setOn(now);
  });
  return (
    <>{CREW_LIST.map((c, i) => (on[i] === true ? <CarBelt key={c.seat} seat={c.seat} /> : null))}</>
  );
}

const VIEWER = { x: KERB_CAR.x, z: KERB_CAR.z - 2 } as const;

export function KerbSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);

  const direct = (): void => {
    const t = filmSeconds();
    const frame = tripAt(tripSeconds(t), CREW_LIST);
    ORDER.forEach((who, i) => {
      const p = frame.passengers[i];
      if (p !== undefined) ridePose(cast[who], p);
    });
    const { boss, billpayer, nightowl, freeloader } = cast;
    /* Only the faces act: the trip's own clips keep the legs in the footwell. */
    boss.expression = t >= 37.4 ? 'smug' : 'happy';
    billpayer.expression =
      t >= 39.9 ? 'neutral' : t >= 31.3 ? 'frustrated' : (billpayer.expression ?? null);
    nightowl.expression = t >= 34.8 ? 'surprised' : 'happy';
    freeloader.expression = t >= 34.5 && t < 37.4 ? 'angry' : t >= 37.4 ? 'frustrated' : 'smug';
  };

  return (
    <FilmStage shots={SHOTS} anchor={anchor} tone="agx" exposure={1.0}>
      <WinterRow hour={10.4} viewer={VIEWER}>
        <FilmCar pose={pose} doors={doors} rigRef={rig}>
          <Actors cast={cast} who={WHO} direct={direct} />
          <Belts />
        </FilmCar>
      </WinterRow>
    </FilmStage>
  );
}
