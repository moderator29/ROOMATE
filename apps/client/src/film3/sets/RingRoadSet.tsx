/**
 * The Boss drives three of the others round the Ring Road, for The World
 * (`/film3.html?ring-road`): both his paws on the wheel the whole way, and
 * everybody talking. It stands in the drive's own seconds of the film.
 *
 * The founder, 23 December: "all of them hand be on the steering like human
 * being hand ... talking inside the car to other guys with him inside make
 * it funny and lovely".
 */

import { Vector3 } from 'three';
import type { Motion } from '../../scene/motion.ts';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import type { Passenger } from '../../world/vehicles/hero/ride.ts';
import type { Cast } from '../cast.tsx';
import { smooth } from '../clock.ts';
import type { Shot } from '../ShotCamera.tsx';
import { CarRide, RIDE_START, type RideLine } from './CarRide.tsx';

type Who = 'boss' | 'gymbro' | 'billpayer' | 'nightowl';

/** Where it opens, and its cuts after that. */
const START = RIDE_START;
const BACK = START + 5.25;
const BOSS = START + 8.25;
const GYM = START + 10.3;
const LAST = START + 14.4;

const CREW: Readonly<Record<Who, Passenger>> = {
  boss: { seat: 'driver', order: 0 },
  gymbro: { seat: 'front', order: 1 },
  billpayer: { seat: 'rearRight', order: 2 },
  nightowl: { seat: 'rearLeft', order: 3 },
};

/** Who says what, and when. */
const LINES: readonly RideLine<Who>[] = [
  { id: 'F4-16', who: 'boss', at: START + 0.3 },
  { id: 'F4-49', who: 'billpayer', at: BACK + 0.25 },
  { id: 'F4-50', who: 'boss', at: BOSS + 0.1 },
  { id: 'F4-51', who: 'gymbro', at: GYM + 0.25 },
];

const STRETCHES = [
  { from: START - 1, x0: -20 },
  { from: BACK, x0: -14 },
  { from: BOSS, x0: -10 },
  { from: GYM, x0: -14 },
] as const;

const SHOTS: readonly Shot[] = [
  /* From the far end of the dash: his face, the whole wheel, and who is behind. */
  {
    from: 0,
    to: BACK,
    rel: true,
    keys: [
      { t: START, pos: [0.0, 1.29, 0.74], look: [0.2, 1.01, 0.05], fov: 70 },
      { t: BACK, pos: [0.04, 1.28, 0.74], look: [0.25, 1.02, 0.08], fov: 64 },
    ],
  },
  {
    from: BACK,
    to: BOSS,
    rel: true,
    keys: [
      { t: BACK, pos: [0.03, 1.33, -0.57], look: [-0.06, 1.08, -1.07], fov: 84 },
      { t: BOSS, pos: [0.03, 1.33, -0.59], look: [-0.06, 1.09, -1.07], fov: 82 },
    ],
  },
  /* Over the top of the wheel, both paws on it. */
  {
    from: BOSS,
    to: GYM,
    rel: true,
    keys: [
      { t: BOSS, pos: [0.12, 1.27, 0.69], look: [0.38, 1.03, 0.04], fov: 58 },
      { t: GYM, pos: [0.14, 1.27, 0.68], look: [0.38, 1.04, 0.04], fov: 54 },
    ],
  },
  {
    from: GYM,
    to: 1e3,
    rel: true,
    keys: [
      { t: GYM, pos: [-0.28, 1.28, 0.74], look: [-0.42, 1.0, 0], fov: 58 },
      { t: LAST, pos: [-0.24, 1.29, 0.76], look: [-0.1, 1.0, 0], fov: 72 },
    ],
  },
];

/** Metres in the car's own frame: his left paw and his right. */
type Paws = readonly [readonly [number, number, number], readonly [number, number, number]];

/** The Gym Bro's: on his knees, then up under the roof with the whole car in them. */
const ON_KNEES: Paws = [
  [-0.3, 0.68, 0.2],
  [-0.55, 0.68, 0.2],
];
const LIFTED: Paws = [
  [-0.2, 1.2, 0.2],
  [-0.64, 1.2, 0.2],
];

/** Places to look, in the car's frame: between the two in front, and at the mirror from the back. */
const AMONG_THEM = { x: 0, y: 1.2, z: 0.8 } as const;
const IN_FRONT = { x: 0, y: 1.6, z: 0.2 } as const;

/** At another's face, in the car's frame. */
function lookAcross(from: Motion, to: Motion): void {
  from.lookAt = { x: to.x, y: 1.15, z: to.z };
}

const paws = [new Vector3(), new Vector3()] as const;

function act(cast: Cast<Who>, t: number, rig: HeroCarRig | null): void {
  const { boss, gymbro, billpayer, nightowl } = cast;
  /* The road, and in between it whoever has to listen. */
  const road = { x: 0.1, y: 1.12, z: 3 };
  boss.lookAt = road;
  if (t > START + 1.9 && t < START + 4.6) boss.lookAt = AMONG_THEM;
  if (t >= BOSS + 0.6 && t < GYM) boss.lookAt = AMONG_THEM;
  if (t >= GYM + 1.7) lookAcross(boss, gymbro);
  boss.expression = t < BACK ? 'happy' : t < GYM ? 'smug' : 'suspicious';

  /* From the back they talk to the mirror, and to each other out of the corner of an eye. */
  billpayer.lookAt = t < BACK + 2 ? IN_FRONT : { ...IN_FRONT, x: 0.5 };
  billpayer.expression = t >= GYM ? 'happy' : 'deadpan';
  nightowl.lookAt = t < BACK + 1 ? IN_FRONT : { ...IN_FRONT, x: -0.6 };
  nightowl.expression = 'happy';

  if (t < GYM || t > GYM + 2.6) lookAcross(gymbro, boss);
  else gymbro.lookAt = AMONG_THEM;
  gymbro.expression = t >= GYM ? 'proud' : 'happy';
  const riders = rig?.riders;
  if (riders !== undefined) {
    const up = smooth(t, GYM + 0.3, GYM + 1.0) * (1 - smooth(t, GYM + 2.6, GYM + 3.2));
    const shake = up * 0.02 * Math.sin(t * 11);
    riders.updateWorldMatrix(true, false);
    paws.forEach((paw, i) => {
      const low = ON_KNEES[i === 0 ? 0 : 1];
      const high = LIFTED[i === 0 ? 0 : 1];
      paw.set(
        low[0] + (high[0] - low[0]) * up,
        low[1] + (high[1] - low[1]) * up + shake,
        low[2] + (high[2] - low[2]) * up,
      );
      riders.localToWorld(paw);
    });
    gymbro.grip = paws;
  }
}

export function RingRoadSet(): React.JSX.Element {
  return (
    <CarRide
      crew={CREW}
      driver="boss"
      lines={LINES}
      shots={SHOTS}
      stretches={STRETCHES}
      act={act}
    />
  );
}
