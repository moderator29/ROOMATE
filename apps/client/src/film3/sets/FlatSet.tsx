/**
 * 6 to 26 s: packing chaos in Flat 3B's living room (comedy library 109).
 * The Freeloader brings the toaster, the lid will not shut, the Gym Bro
 * sits on it, and the Night Owl spots what is inside.
 *
 * The flat is the game's own (`HouseScene` in director mode, the morning
 * light); the suitcase is the film's prop.
 */

import { useMemo, useRef } from 'react';
import { DAY_HOME, FLAT_3B } from '@roomate/content';
import { stageFloor } from '@roomate/sim';
import { HouseScene } from '../../scene/HouseScene.tsx';
import { Actors, act, faceTo, motionAt, sit, stand, walk, type Cast } from '../cast.tsx';
import { filmSeconds, smooth } from '../clock.ts';
import { ShotCamera, type Shot } from '../ShotCamera.tsx';
import { Suitcase } from '../props/Suitcase.tsx';

type Who = 'freeloader' | 'gymbro' | 'billpayer' | 'nightowl' | 'boss';

const CASE = { x: 5.35, z: 2.95 } as const;
/** The top of the shut lid, where the Gym Bro sits. */
const LID_TOP = 0.42;
/**
 * Where on the lid he sits: back from the front edge, so the thighs lie
 * along the lid and the knees land on the lip, the shins hanging down the
 * outside and the feet on the floor, never through the shell.
 */
const SIT_Z = CASE.z + 0.1;
/** The floor line the others keep clear of: the case's footprint and a body's radius. */
const KEEP_X = CASE.x + 0.39 + 0.3;

const FLOOR = stageFloor(FLAT_3B);

const SHOTS: readonly Shot[] = [
  /*
   * The hook: between the sofa and the table at the Gym Bro, all of him, as
   * he sits on the case and it bursts, the others spread so no face is
   * behind another.
   */
  {
    from: 0,
    to: 2.9,
    keys: [
      { t: 0, pos: [5.8, 1.35, 4.8], look: [5.45, 0.62, 2.95], fov: 50 },
      { t: 2.9, pos: [5.78, 1.3, 4.6], look: [5.45, 0.64, 2.95], fov: 48 },
    ],
  },
  /* Calm under the motto: the morning flat, a slow drift. */
  {
    from: 2.9,
    to: 6,
    drift: 0.02,
    keys: [
      { t: 2.9, pos: [1.8, 2.9, 7.6], look: [6.0, 0.9, 2.4], fov: 44 },
      { t: 6, pos: [2.4, 2.6, 6.9], look: [6.0, 0.8, 2.5], fov: 42 },
    ],
  },
  {
    from: 6,
    to: 11.8,
    drift: 0.03,
    keys: [
      { t: 6, pos: [2.6, 3.6, 7.2], look: [5.6, 0.5, 2.6], fov: 42 },
      { t: 11.8, pos: [3.4, 2.7, 6.0], look: [5.6, 0.6, 2.7], fov: 40 },
    ],
  },
  {
    from: 11.8,
    to: 15.2,
    drift: 0.02,
    keys: [
      { t: 11.8, pos: [4.0, 1.3, 3.45], look: [6.0, 0.8, 3.15], fov: 46 },
      { t: 15.2, pos: [4.3, 1.22, 3.4], look: [6.0, 0.78, 3.15], fov: 42 },
    ],
  },
  {
    from: 15.2,
    to: 19.4,
    drift: 0.02,
    keys: [
      { t: 15.2, pos: [3.7, 1.5, 5.0], look: [5.0, 0.7, 2.9], fov: 40 },
      { t: 19.4, pos: [4.2, 1.15, 4.5], look: [5.35, 0.65, 2.95], fov: 38 },
    ],
  },
  {
    from: 19.4,
    to: 21.8,
    keys: [
      { t: 19.4, pos: [5.4, 0.8, 4.35], look: [5.35, 0.78, 2.95], fov: 34 },
      { t: 21.8, pos: [5.45, 0.78, 4.05], look: [5.35, 0.8, 2.95], fov: 32 },
    ],
  },
  /*
   * The Night Owl's question and the Freeloader's answer: from between the
   * case and the table at the two of them. From behind them the lens stood
   * where the Freeloader does, and the shot was the inside of his fur.
   */
  {
    from: 21.8,
    to: 26,
    drift: 0.02,
    keys: [
      { t: 21.8, pos: [6.0, 1.25, 2.75], look: [6.36, 0.92, 4.5], fov: 44 },
      { t: 26, pos: [6.04, 1.22, 2.92], look: [6.44, 0.94, 4.5], fov: 42 },
    ],
  },
];

function newCast(): Cast<Who> {
  return {
    freeloader: motionAt(8.6, 2.6, -Math.PI / 2),
    gymbro: motionAt(5.2, 4.7, Math.PI),
    billpayer: motionAt(6.35, 1.75, -0.6),
    nightowl: motionAt(5.0, 5.5, Math.PI),
    boss: motionAt(2.1, 1.4, Math.PI / 2),
  };
}

const WHO: Readonly<Record<Who, Who>> = {
  freeloader: 'freeloader',
  gymbro: 'gymbro',
  billpayer: 'billpayer',
  nightowl: 'nightowl',
  boss: 'boss',
};

/** The Night Owl is in the corridor, out of the shots, until his entrance. */
function onStage(k: Who, t: number): boolean {
  return k !== 'nightowl' || t < 6 || t >= 19.7;
}

export function FlatSet(): React.JSX.Element {
  const cast = useMemo(newCast, []);
  const lid = useRef(1);
  const squash = useRef(0);
  const toaster = useRef(false);
  const direct = (): void => {
    const t = filmSeconds();
    const { freeloader: fl, gymbro: gb, billpayer: bp, nightowl: no, boss } = cast;

    /* The hook, a flash-forward: he sits, he bounces, the case wins. */
    if (t < 6) {
      const burst = 1.55;
      stand(fl, 6.6, 1.9, -Math.PI / 2);
      faceTo(fl, CASE.x, CASE.z + 0.6);
      act(fl, t < burst ? 'hands-hips' : 'caught-freeze', t < burst ? 'smug' : 'guilty');
      stand(bp, 3.9, 1.75, 0.7);
      faceTo(bp, CASE.x, CASE.z);
      act(bp, t < burst ? 'listen' : 'facepalm', 'frustrated');
      stand(no, 5.9, 1.0, 0);
      act(no, 'double-take', 'surprised');
      stand(boss, 2.1, 1.4, 1.2);
      act(boss, 'phone', 'happy');
      if (t < burst) {
        const bounce = Math.abs(Math.sin(t * 8.5)) * 0.03;
        sit(gb, CASE.x, LID_TOP + 0.02 + bounce, SIT_Z, 0);
        act(gb, null, 'frustrated');
        lid.current = 0.08;
        squash.current = 1;
      } else {
        stand(gb, CASE.x + 0.15, CASE.z + 0.75, Math.PI + 0.3);
        act(gb, t < burst + 1.1 ? 'react-jump' : 'shrug', 'surprised');
        lid.current = 0.08 + smooth(t, burst, burst + 0.18) * 0.92;
        squash.current = 1 - smooth(t, burst, burst + 0.25);
      }
      toaster.current = true;
      return;
    }

    /* The Freeloader: in from the kitchen with the toaster, in it goes, he pushes. */
    if (t < 12.8) {
      walk(
        fl,
        t,
        6.2,
        9.0,
        [
          [8.6, 2.6],
          [8.25, 4.45],
          [KEEP_X, 4.45],
          [KEEP_X, 3.45],
        ],
        -Math.PI / 2,
      );
      act(fl, t < 9.0 ? null : 'carry', t < 12.2 ? 'smug' : 'happy');
      if (t >= 12.2) act(fl, 'talk', 'smug');
    } else if (t < 15.0) {
      stand(fl, KEEP_X, 3.45, -Math.PI / 2 - 0.2);
      act(fl, 'push', 'frustrated');
    } else if (t < 23.8) {
      walk(
        fl,
        t,
        15.0,
        16.6,
        [
          [KEEP_X, 3.45],
          [KEEP_X, 4.4],
          [6.85, 4.55],
        ],
        -2.2,
      );
      act(fl, t < 21.9 ? 'hands-hips' : 'caught-freeze', t < 21.9 ? 'smug' : 'guilty');
    } else {
      stand(fl, 6.85, 4.55, -2.4);
      act(fl, 'talk', 'smug');
    }
    toaster.current = t >= 12.9;

    /* The Bill-Payer, reading the list. */
    stand(bp, 6.35, 1.75, -0.7);
    faceTo(bp, CASE.x, CASE.z);
    if (t < 9.4) act(bp, 'phone', 'neutral');
    else if (t < 12.0) act(bp, 'talk', 'frustrated');
    else if (t < 15.0) act(bp, 'eye-roll', 'frustrated');
    else act(bp, t < 21 ? 'listen' : 'facepalm', 'frustrated');

    /* The Gym Bro: the line, the walk, the sit, the win. */
    if (t < 16.0) {
      stand(gb, 5.2, 4.7, Math.PI);
      act(gb, t >= 15.4 ? 'talk' : 'listen', t >= 15.4 ? 'happy' : 'neutral');
    } else if (t < 16.9) {
      /* In front of the case, square to it, never into it. */
      walk(gb, t, 16.0, 16.9, [
        [5.2, 4.7],
        [5.55, 4.4],
        [CASE.x + 0.15, 3.85],
      ]);
      act(gb, null, 'happy');
    } else if (t < 17.4) {
      /* Hops up and backs onto the lid: he rises over the front edge, he does not pass through it. */
      const u = smooth(t, 16.9, 17.4);
      const hop = Math.sin(u * Math.PI) * 0.18;
      sit(gb, CASE.x + 0.15 * (1 - u), LID_TOP + 0.02 + hop, 3.85 + (SIT_Z - 3.85) * u, 0);
      act(gb, null, 'happy');
    } else {
      const bounce =
        t < 19.2 ? Math.abs(Math.sin((t - 16.9) * 7.5)) * 0.06 * (1 - smooth(t, 18.6, 19.2)) : 0;
      sit(gb, CASE.x, LID_TOP + 0.02 + bounce, SIT_Z, 0);
      act(gb, null, t < 19.5 ? 'frustrated' : t < 21.8 ? 'happy' : 'smug');
    }
    lid.current =
      t < 13.0
        ? 1
        : t < 15.0
          ? 0.82 + Math.sin(t * 9) * 0.08
          : t < 16.9
            ? 0.85
            : 1 - smooth(t, 16.9, 18.4) * 0.92 - smooth(t, 18.6, 19.2) * 0.08;
    squash.current = smooth(t, 16.9, 19.0);

    /* The Night Owl comes in from the corridor and squints at the zip. */
    if (t < 21.6) {
      walk(no, t, 19.8, 21.6, [
        [5.0, 5.5],
        [6.0, 5.4],
        [KEEP_X, 4.45],
      ]);
      act(no, null, 'neutral');
    } else {
      /* Inside the door, beside the Freeloader and not in him. */
      stand(no, KEEP_X, 4.45, -2.6);
      faceTo(no, CASE.x, CASE.z);
      act(no, t < 23.7 ? 'double-take' : 'eye-roll', t < 23.7 ? 'surprised' : 'frustrated');
    }

    /* The Boss by the front door, checking the flight. */
    stand(boss, 2.1, 1.4, 1.2);
    act(boss, 'phone', 'happy');
  };

  return (
    <HouseScene
      director
      hours={7.4}
      focus={[CASE.x, 0, CASE.z]}
      interior={FLAT_3B}
      homeLight={DAY_HOME}
      outside="winter"
    >
      <ShotCamera shots={SHOTS} />
      <Suitcase
        position={[CASE.x, 0, CASE.z]}
        lidRef={lid}
        squashRef={squash}
        toasterRef={toaster}
      />
      <Actors cast={cast} who={WHO} direct={direct} present={onStage} floor={FLOOR} />
    </HouseScene>
  );
}
