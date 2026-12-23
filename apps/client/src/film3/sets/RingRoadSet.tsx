/**
 * The Boss drives three of the others round the Ring Road, for The World
 * (`/film3.html?ring-road`): both his paws on the wheel the whole way, and
 * everybody talking. It stands in the drive's own seconds of the film.
 *
 * The founder, 23 December: "all of them hand be on the steering like human
 * being hand ... talking inside the car to other guys with him inside make
 * it funny and lovely".
 */

import { useEffect, useMemo, useRef } from 'react';
import { Vector3 } from 'three';
import type { HeroDoor } from '@roomate/content';
import { levelAt, voiceTakeLips, type VoiceEnvelope } from '../../scene/face/lipFlap.ts';
import type { Motion } from '../../scene/motion.ts';
import { CarBelt } from '../../world/vehicles/hero/CarBelt.tsx';
import type { HeroCarRig } from '../../world/vehicles/hero/heroCar.ts';
import { tripAt, tripBeats, type Passenger } from '../../world/vehicles/hero/ride.ts';
import { Actors, motionAt, type Cast } from '../cast.tsx';
import { filmSeconds, smooth } from '../clock.ts';
import { FilmStage } from '../FilmStage.tsx';
import { pendingStarted } from '../loading.ts';
import type { Shot } from '../ShotCamera.tsx';
import {
  FilmCar,
  holdWheel,
  ridePose,
  useCarAnchor,
  wheelSway,
  type CarPose,
} from '../props/FilmCar.tsx';
import { KERB_CAR } from './KerbSet.tsx';
import { WinterRow } from './WinterRow.tsx';

type Who = 'boss' | 'gymbro' | 'billpayer' | 'nightowl';

/** The second of the film page's clock it opens on, and its cuts after that. */
const START = 42;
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
const ORDER = Object.keys(CREW) as Who[];
const CREW_LIST = ORDER.map((who) => CREW[who]);
const RIDING = tripAt(tripBeats(CREW_LIST).away + 2, CREW_LIST).passengers;
const WHO: Readonly<Record<Who, Who>> = {
  boss: 'boss',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
};

/** Who says what, and when: the same seconds as the shot's sound (`tools/film4/cues.ts`). */
const LINES: readonly { readonly id: string; readonly who: Who; readonly at: number }[] = [
  { id: 'F4-16', who: 'boss', at: START + 0.3 },
  { id: 'F4-49', who: 'billpayer', at: BACK + 0.25 },
  { id: 'F4-50', who: 'boss', at: BOSS + 0.1 },
  { id: 'F4-51', who: 'gymbro', at: GYM + 0.25 },
];

const CRUISE = 4.6;
/** Each angle has its own run of the sunny stretch, so the street never ends. */
const STRETCHES = [
  { from: START - 1, x0: -20 },
  { from: BACK, x0: -14 },
  { from: BOSS, x0: -10 },
  { from: GYM, x0: -14 },
] as const;

function pose(t: number): CarPose {
  const stretch = [...STRETCHES].reverse().find((s) => t >= s.from) ?? STRETCHES[0];
  const x = stretch.x0 + (t - stretch.from) * CRUISE;
  return {
    x,
    z: KERB_CAR.z,
    heading: KERB_CAR.heading,
    rolled: x,
    bounce: Math.sin(t * 9.1) * 0.006 + Math.sin(t * 3.7 + 1) * 0.004,
    pitch: Math.sin(t * 2.3) * 0.002,
    steer: wheelSway(t),
    dash: 1,
  };
}

const SHUT: Readonly<Record<HeroDoor, number>> = { fl: 0, fr: 0, rl: 0, rr: 0 };

const SHOTS: readonly Shot[] = [
  /* From the far end of the dash: his face, the whole wheel, and who is behind. */
  {
    from: 0,
    to: BACK,
    rel: true,
    keys: [
      { t: START, pos: [-0.24, 1.27, 0.66], look: [0.33, 1.0, 0.06], fov: 62 },
      { t: BACK, pos: [-0.16, 1.26, 0.67], look: [0.34, 1.01, 0.08], fov: 56 },
    ],
  },
  {
    from: BACK,
    to: BOSS,
    rel: true,
    keys: [
      { t: BACK, pos: [0, 1.4, -0.34], look: [-0.06, 1.05, -1.07], fov: 66 },
      { t: BOSS, pos: [-0.03, 1.39, -0.4], look: [-0.14, 1.05, -1.07], fov: 60 },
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
      { t: GYM, pos: [0.12, 1.27, 0.68], look: [-0.34, 1.02, 0], fov: 58 },
      { t: LAST, pos: [0.02, 1.28, 0.7], look: [-0.06, 1.02, 0], fov: 74 },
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

function newCast(): Cast<Who> {
  return {
    boss: motionAt(0, 0),
    gymbro: motionAt(0, 0),
    billpayer: motionAt(0, 0),
    nightowl: motionAt(0, 0),
  };
}

const VIEWER = { x: KERB_CAR.x, z: KERB_CAR.z - 2 } as const;

/** At another's face, in the car's frame. */
function lookAcross(from: Motion, to: Motion): void {
  from.lookAt = { x: to.x, y: 1.15, z: to.z };
}

export function RingRoadSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const rig = useRef<HeroCarRig | null>(null);
  const anchor = useCarAnchor(rig);
  const paws = useMemo(() => [new Vector3(), new Vector3()] as const, []);
  const lips = useRef<ReadonlyMap<string, VoiceEnvelope> | null>(null);
  useEffect(() => {
    const done = pendingStarted();
    voiceTakeLips()
      .then((loaded) => {
        lips.current = loaded;
      })
      .catch(() => {
        /* No envelopes: the mouths stay shut, the picture still plays. */
      })
      .finally(done);
  }, []);

  const direct = (): void => {
    const t = filmSeconds();
    ORDER.forEach((who, i) => {
      const p = RIDING[i];
      if (p !== undefined) ridePose(cast[who], p);
    });
    const { boss, gymbro, billpayer, nightowl } = cast;
    holdWheel(rig.current, boss);

    /* The road, then a look round at whoever has to listen, and the road again. */
    const round = t > START + 2.5 && t < START + 4.5;
    boss.lookAt = { x: boss.x, y: 1.1, z: 9 };
    if (round) lookAcross(boss, gymbro);
    if (t >= BOSS + 0.7 && t < GYM) boss.lookAt = { x: 0, y: 1.2, z: 0.6 };
    boss.expression = t < BACK ? 'happy' : t < GYM ? 'smug' : 'suspicious';
    if (t >= GYM + 1.7) lookAcross(boss, gymbro);

    lookAcross(billpayer, t < BACK + 1.9 ? boss : nightowl);
    billpayer.expression = t >= GYM ? 'happy' : 'frustrated';
    lookAcross(nightowl, t < BACK + 1.2 ? boss : billpayer);
    nightowl.expression = 'happy';

    lookAcross(gymbro, boss);
    gymbro.expression = t >= GYM ? 'proud' : 'happy';
    const riders = rig.current?.riders;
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
  };

  const talk = (who: Who, t: number): number => {
    const line = LINES.find((l) => l.who === who && t >= l.at && t < l.at + 6);
    const envelope = line === undefined ? undefined : lips.current?.get(line.id);
    return line === undefined || envelope === undefined ? 0 : levelAt(envelope, t - line.at);
  };

  return (
    <FilmStage shots={SHOTS} anchor={anchor} tone="agx" exposure={1.0}>
      <WinterRow hour={10.4} viewer={VIEWER}>
        <FilmCar pose={pose} doors={() => SHUT} rigRef={rig}>
          <Actors cast={cast} who={WHO} direct={direct} talk={talk} />
          {CREW_LIST.map((c) => (
            <CarBelt key={c.seat} seat={c.seat} />
          ))}
        </FilmCar>
      </WinterRow>
    </FilmStage>
  );
}
