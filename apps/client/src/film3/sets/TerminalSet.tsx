/**
 * 66.2 to 101.2 s: through Riverside International, staffed and busy (the
 * game's own crowd): in through the doors ("Define passport"), the
 * Bill-Payer checks the bag in as play, the X-ray finds the Gym Bro's
 * protein bar and the Freeloader eats the evidence, the Night Owl sleeps
 * across three gate seats, and the Gym Bro boards first, as play.
 *
 * Every spot is the terminal plan's own (`RIVERSIDE_INTL`): desk 4's
 * passenger mark, the X-ray, gate 2's seat rows and desk.
 */

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import type { Group } from 'three';
import { GATE_SEAT_Y } from '@roomate/content';
import { Actors, act, faceTo, motionAt, sit, stand, walk, type Cast } from '../cast.tsx';
import { filmSeconds, smooth } from '../clock.ts';
import { ShotCamera, type Shot } from '../ShotCamera.tsx';
import { Suitcase } from '../props/Suitcase.tsx';
import { FIELD_RATE } from './AirfieldSet.tsx';
import { AirportStage } from './AirportStage.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

/** Desk 4's passenger mark and its bag scale. */
const DESK = { x: 11.4, z: 18.45 } as const;
/** Where the Night Owl's head rests on gate 2's front row. */
const NAP = { x: 35.5, z: 18.4 } as const;
const GATE_DESK = { x: 41.6, z: 17.55 } as const;

function minuteAt(t: number): number {
  return 2071.5 + (t - 66.2) * FIELD_RATE * 0.25;
}

const SHOTS: readonly Shot[] = [
  /* In through the doors, the boards and the hall behind them. */
  {
    from: 66.2,
    to: 68.2,
    drift: 0.02,
    keys: [
      { t: 66.2, pos: [5.6, 2.7, 21.6], look: [7.8, 1.0, 29.0], fov: 46 },
      { t: 68.2, pos: [6.4, 2.2, 22.4], look: [8.2, 1.0, 26.8], fov: 44 },
    ],
  },
  {
    from: 68.2,
    to: 70.8,
    drift: 0.012,
    keys: [
      { t: 68.2, pos: [9.0, 1.3, 23.7], look: [8.6, 1.2, 25.6], fov: 46 },
      { t: 70.8, pos: [9.05, 1.28, 23.95], look: [8.6, 1.2, 25.6], fov: 42 },
    ],
  },
  {
    from: 70.8,
    to: 72.2,
    keys: [
      { t: 70.8, pos: [10.15, 1.2, 24.35], look: [10.0, 1.06, 26.0], fov: 34 },
      { t: 72.2, pos: [10.15, 1.18, 24.5], look: [10.0, 1.06, 26.0], fov: 30 },
    ],
  },
  /* Play: the Bill-Payer checks the bag in, from the game's own height. */
  {
    from: 72.2,
    to: 74.6,
    keys: [
      { t: 72.2, pos: [10.2, 3.3, 23.8], look: [11.4, 0.9, 18.8], fov: 42 },
      { t: 74.6, pos: [10.4, 3.0, 23.0], look: [11.4, 0.9, 18.6], fov: 40 },
    ],
  },
  {
    from: 74.6,
    to: 77.8,
    drift: 0.012,
    keys: [
      { t: 74.6, pos: [12.9, 1.3, 17.45], look: [11.4, 1.12, 18.45], fov: 38 },
      { t: 77.8, pos: [12.75, 1.28, 17.6], look: [11.4, 1.12, 18.45], fov: 33 },
    ],
  },
  {
    from: 77.8,
    to: 79.4,
    keys: [
      { t: 77.8, pos: [12.0, 1.5, 21.0], look: [10.5, 0.95, 18.8], fov: 42 },
      { t: 79.4, pos: [11.9, 1.46, 20.85], look: [10.5, 0.95, 18.8], fov: 39 },
    ],
  },
  /* Security: the lanes, the trays, the officers; the X-ray screen insert lies over it. */
  {
    from: 79.4,
    to: 81.0,
    keys: [
      { t: 79.4, pos: [17.4, 2.6, 24.5], look: [21.5, 1.0, 18.0], fov: 50 },
      { t: 81.0, pos: [17.8, 2.4, 24.0], look: [21.5, 1.0, 18.0], fov: 48 },
    ],
  },
  {
    from: 81.0,
    to: 83.2,
    keys: [
      { t: 81.0, pos: [22.25, 1.34, 17.55], look: [23.2, 1.18, 18.9], fov: 38 },
      { t: 83.2, pos: [22.35, 1.32, 17.7], look: [23.2, 1.18, 18.9], fov: 33 },
    ],
  },
  {
    from: 83.2,
    to: 86.0,
    drift: 0.01,
    keys: [
      { t: 83.2, pos: [25.1, 1.22, 19.55], look: [23.7, 1.02, 18.3], fov: 36 },
      { t: 86.0, pos: [24.95, 1.2, 19.4], look: [23.7, 1.02, 18.3], fov: 31 },
    ],
  },
  /* The gate: full rows, the aircraft at the glass, one raccoon across three seats. */
  {
    from: 86.0,
    to: 88.6,
    drift: 0.02,
    keys: [
      { t: 86.0, pos: [39.8, 2.7, 25.2], look: [36.4, 0.9, 17.6], fov: 50 },
      { t: 88.6, pos: [39.0, 2.2, 23.6], look: [36.2, 0.8, 17.8], fov: 46 },
    ],
  },
  {
    from: 88.6,
    to: 92.26,
    keys: [
      { t: 88.6, pos: [35.0, 1.2, 17.0], look: [35.7, 0.64, 18.4], fov: 40 },
      { t: 92.26, pos: [35.15, 1.12, 17.2], look: [35.75, 0.62, 18.4], fov: 34 },
    ],
  },
  {
    from: 92.26,
    to: 94.8,
    drift: 0.012,
    keys: [
      { t: 92.26, pos: [39.75, 1.4, 20.55], look: [38.3, 1.14, 19.75], fov: 38 },
      { t: 94.8, pos: [39.65, 1.38, 20.45], look: [38.3, 1.14, 19.75], fov: 34 },
    ],
  },
  /* Play: boarding at gate 2's desk. */
  {
    from: 94.8,
    to: 97.0,
    keys: [
      { t: 94.8, pos: [43.8, 3.4, 22.6], look: [41.5, 0.9, 17.9], fov: 42 },
      { t: 97.0, pos: [43.5, 3.1, 21.9], look: [41.5, 0.9, 17.8], fov: 40 },
    ],
  },
  {
    from: 97.0,
    to: 101.2,
    drift: 0.012,
    keys: [
      { t: 97.0, pos: [42.7, 1.28, 19.15], look: [41.7, 1.14, 17.7], fov: 38 },
      { t: 99.4, pos: [42.6, 1.3, 19.0], look: [41.9, 1.14, 17.4], fov: 36 },
      { t: 101.2, pos: [43.2, 1.5, 19.3], look: [43.6, 1.1, 15.6], fov: 44 },
    ],
  },
];

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(10.0, 31, Math.PI),
    gymbro: motionAt(6.2, 31, Math.PI),
    billpayer: motionAt(7.2, 32, Math.PI),
    nightowl: motionAt(5.6, 32.4, Math.PI),
    boss: motionAt(8.4, 30.5, Math.PI),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

/** Facing from one spot to another. */
function toward(x: number, z: number, tx: number, tz: number): number {
  return Math.atan2(tx - x, tz - z);
}

export function TerminalSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const lid = useRef(0.04);
  const squash = useRef(1);
  const toaster = useRef(true);
  const bag = useRef<{ x: number; z: number }>({ x: 10.75, z: 18.3 });

  const direct = (): void => {
    const t = filmSeconds();
    const { freeloader: fl, gymbro: gb, billpayer: bp, nightowl: no, boss } = cast;

    if (t < 79.4) {
      /* The doors to the desks. */
      walk(
        boss,
        t,
        66.2,
        68.0,
        [
          [7.4, 31],
          [8.6, 25.6],
        ],
        Math.PI,
      );
      walk(
        fl,
        t,
        66.2,
        68.3,
        [
          [8.6, 31.8],
          [10.0, 26.0],
        ],
        Math.PI,
      );
      walk(
        gb,
        t,
        66.2,
        68.4,
        [
          [6.4, 31.6],
          [7.4, 26.3],
        ],
        Math.PI,
      );
      walk(
        no,
        t,
        66.2,
        68.6,
        [
          [6.0, 32.6],
          [6.6, 27.0],
        ],
        Math.PI,
      );
      if (t < 72.2) {
        walk(
          bp,
          t,
          66.2,
          68.5,
          [
            [7.8, 32.4],
            [9.4, 26.6],
          ],
          Math.PI,
        );
        act(bp, t > 68.6 ? 'eye-roll' : null, 'neutral');
      } else {
        walk(
          bp,
          t,
          72.2,
          73.1,
          [
            [11.4, 20.4],
            [DESK.x, DESK.z],
          ],
          Math.PI,
        );
        act(
          bp,
          t >= 73.3 && t < 74.6 ? 'load-bag' : t >= 74.6 ? 'double-take' : null,
          t >= 76.4 ? 'frustrated' : t >= 74.6 ? 'gasp' : 'neutral',
        );
      }
      if (t >= 68.6) {
        stand(boss, 8.6, 25.6, toward(8.6, 25.6, 9.0, 23.7));
        act(boss, t < 70.8 ? 'cheer' : 'phone', 'happy');
      }
      if (t >= 68.8) {
        stand(fl, 10.0, 26.0, toward(10.0, 26.0, 10.15, 24.3));
        act(fl, t >= 70.8 ? 'shrug' : 'listen', t >= 70.8 ? 'guilty' : 'neutral');
      }
      if (t >= 72.2) {
        /* He holds the case while the bag goes in, then will not let go. */
        stand(fl, 10.45, 18.8, toward(10.45, 18.8, 11.25, 19.85));
        act(
          fl,
          t >= 77.8 ? 'hug' : 'listen',
          t >= 78.5 ? 'pleading' : t >= 77.8 ? 'sad' : 'cheeky',
        );
        stand(boss, 9.0, 21.2, toward(9.0, 21.2, DESK.x, DESK.z));
        act(boss, 'phone', 'happy');
        stand(gb, 13.4, 20.8, toward(13.4, 20.8, DESK.x, DESK.z));
        act(gb, 'pose-arms-folded', t >= 75.4 ? 'side-eye' : 'neutral');
        stand(no, 8.2, 20.4, toward(8.2, 20.4, DESK.x, DESK.z));
        act(no, 'phone', 'sleepy');
      }
    } else if (t < 86.0) {
      /* Security. */
      stand(gb, 23.2, 18.9, toward(23.2, 18.9, 21.9, 17.1));
      act(
        gb,
        t >= 81.0 ? 'double-take' : 'listen',
        t >= 82.0 ? 'suspicious' : t >= 81.0 ? 'gasp' : 'nervous',
      );
      if (t >= 83.0) faceTo(gb, 23.7, 18.3);
      stand(fl, 23.7, 18.3, toward(23.7, 18.3, 25.1, 19.5));
      act(
        fl,
        t >= 83.2 ? 'talk' : 'hide-behind-back',
        t >= 84.8 ? 'smug' : t >= 83.2 ? 'cheeky' : 'nervous',
      );
      stand(bp, 19.6, 19.4, Math.PI / 2);
      act(bp, 'facepalm', t >= 82.6 ? 'deadpan' : 'frustrated');
      stand(boss, 18.2, 20.6, Math.PI / 2);
      act(boss, 'phone', 'neutral');
      stand(no, 17.0, 21.4, Math.PI / 2);
      act(no, 'look-around', t >= 82.0 ? 'yawn' : 'sleepy');
    } else {
      /* Gate 2. */
      /* Dozing upright in his own seat: curled on the row he went through the cushions and the cloth. */
      sit(no, NAP.x, GATE_SEAT_Y, NAP.z, Math.PI);
      act(no, null, 'asleep');
      sit(bp, 39.4, GATE_SEAT_Y, 18.4, Math.PI);
      act(bp, null, t >= 89.4 && t < 90.8 ? 'yawn' : 'sleepy');
      sit(fl, 37.6, GATE_SEAT_Y, 20.7, 0);
      act(fl, null, t >= 88.6 ? 'giggle' : 'happy');
      stand(boss, 38.3, 19.75, toward(38.3, 19.75, 39.75, 20.55));
      act(boss, t >= 92.26 && t < 94.8 ? 'talk' : 'listen', t >= 92.26 ? 'proud' : 'happy');
      if (t < 94.8) {
        stand(gb, 40.6, 19.6, toward(40.6, 19.6, 36.0, 18.4));
        act(gb, 'pose-arms-folded', 'neutral');
      } else if (t < 99.6) {
        walk(
          gb,
          t,
          94.8,
          95.7,
          [
            [40.6, 19.6],
            [GATE_DESK.x, GATE_DESK.z],
          ],
          Math.PI,
        );
        if (t >= 96.9)
          stand(gb, GATE_DESK.x, GATE_DESK.z, toward(GATE_DESK.x, GATE_DESK.z, 42.7, 19.15));
        act(gb, t >= 96.8 && t < 99.1 ? 'talk' : 'hands-hips', t >= 99.1 ? 'starstruck' : 'smug');
      } else {
        walk(gb, t, 99.6, 101.2, [
          [GATE_DESK.x, GATE_DESK.z],
          [43.0, 16.6],
          [43.8, 15.4],
        ]);
        act(gb, null, 'smug');
      }
    }

    /* The case: on the floor by the desk, onto the scale on the press. */
    const k = smooth(t, 73.6, 74.3);
    bag.current.x = 10.75 + k * 0.5;
    bag.current.z = 18.3 - k * 0.45;
  };

  return (
    <AirportStage minuteAt={minuteAt} hour={10.6} focus={[22, 1.1, 20]}>
      <ShotCamera shots={SHOTS} />
      <MovingCase at={bag} lid={lid} squash={squash} toaster={toaster} />
      <Actors cast={cast} who={WHO} direct={direct} />
    </AirportStage>
  );
}

/** The bag: on the floor by the desk, slid onto the scale on the press, gone after. */
function MovingCase({
  at,
  lid,
  squash,
  toaster,
}: {
  readonly at: { readonly current: { x: number; z: number } };
  readonly lid: { current: number };
  readonly squash: { current: number };
  readonly toaster: { current: boolean };
}): React.JSX.Element {
  const group = useRef<Group>(null);
  useFrame(() => {
    const g = group.current;
    if (g === null) return;
    g.position.set(at.current.x, 0, at.current.z);
    g.visible = filmSeconds() < 79.4;
  }, -1);
  return (
    <group ref={group}>
      <Suitcase position={[0, 0, 0]} lidRef={lid} squashRef={squash} toasterRef={toaster} />
    </group>
  );
}
