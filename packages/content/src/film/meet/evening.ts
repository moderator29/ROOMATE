/** Home again, with everybody they ate from. */

import type { Blocking, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
import { CLOSED_LANDING } from './landing.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

/** The coffee table with what is on it, the television, and the seat in front of the lens. */
const CLEARED: readonly string[] = [
  'tv',
  'tv-stand',
  'coffee-table',
  'books-coffee',
  'mug-coffee',
  'bowl-coffee',
  'pouf-blue-living',
  'dumbbell-living',
];

const party = (
  id: CharacterId,
  at: PlanPoint,
  look: Blocking['look'],
  clip: Blocking['clip'],
  expression: Blocking['expression'],
): DirectedScene['cast'][number] => ({
  id,
  blocking: [
    {
      from: 0,
      to: 60,
      at,
      ...(look === undefined ? {} : { look }),
      ...(clip === undefined ? {} : { clip }),
      ...(expression === undefined ? {} : { expression }),
    },
  ],
});

/** Along the landing in file, `behind` metres after the one with the key. */
const comesHome = (
  id: CharacterId,
  behind: number,
  z: number,
  beat: Omit<Blocking, 'from' | 'to' | 'path'>,
): DirectedScene['cast'][number] => ({
  id,
  blocking: [
    {
      from: 0,
      to: 3.2,
      path: [
        [11 - behind, z],
        [13.1 - behind, z - 0.15],
      ],
      ...beat,
    },
  ],
});

/** 14b. Why they are home: somebody at Number 4 gave them a box. He carries it. */
export const HOME_WITH_IT = shot('home', {
  light: 'evening',
  interior: CLOSED_LANDING,
  ceiling: true,
  scene: {
    seconds: L + 1.7,
    hour: 23,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: 2.4,
            path: [
              [11, 1.75],
              [12.6, 1.1],
            ],
            expression: 'happy',
          },
        ],
      },
      comesHome('freeloader', 0.95, 1.9, {
        carry: ['breakfast-cereal'],
        crumbs: 1,
        expression: 'happy',
      }),
      comesHome('gymbro', 1.65, 1.35, { expression: 'laughing' }),
      comesHome('nightowl', 2.35, 2.15, { expression: 'giggle' }),
      comesHome('boss', 2.75, 2.75, { expression: 'laughing' }),
      comesHome('bosslady', 3.75, 2.15, { expression: 'happy' }),
    ],
    camera: [
      { t: 0, target: [11.25, 0.62, 1.7], azimuth: 66, pitch: 15, distance: 3.4, fov: 38 },
      { t: L + 1.7, target: [12.05, 0.66, 1.6], azimuth: 68, pitch: 14, distance: 3.4, fov: 38 },
    ],
  },
});

/** 15. Through his own front door, onto a room that is already laughing. */
export const ALREADY_LAUGHING = shot('laughing', {
  light: 'evening',
  ceiling: true,
  scene: {
    seconds: L + 4.8,
    hour: 23,
    struck: CLEARED,
    doors: [{ objectId: 'door-front', opens: L + 0.2, shuts: 99 }],
    cast: [
      party('gymbro', [4.9, 2.2], [2.0, 2.5], 'dance', 'laughing'),
      party('nightowl', [4.35, 1.35], [2.2, 2.4], 'laugh', 'crying-laughing'),
      party('bosslady', [5.55, 1.65], [2.4, 2.4], 'laugh', 'laughing'),
      party('boss', [5.35, 3.2], [2.4, 2.8], 'cheer', 'laughing'),
      party('billpayer', [5.95, 2.72], [2.4, 2.6], 'laugh', 'giggle'),
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: 60,
            at: [4.2, 3.84],
            rest: 'sofa',
            look: [2, 2.6],
            crumbs: 1,
            chews: true,
            expression: 'happy',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [4.2, 0.74, 2.5], azimuth: -90, pitch: 11, distance: 3.2, fov: 38 },
      { t: L + 0.6, target: [4.2, 0.74, 2.5], azimuth: -90, pitch: 11, distance: 3.15, fov: 38 },
      { t: L + 4.8, target: [4.35, 0.76, 2.5], azimuth: -88, pitch: 10, distance: 2.95, fov: 38 },
    ],
  },
});

const FINE = L + 0.2;
const IN = FINE + 2.1;
/** Nearer than the stage lets two bodies stand (`closer`): one has his arms round the other. */
const HELD: PlanPoint = [4, 2.3];
const HOLDS: PlanPoint = [4.52, 2.3];
/** When he has been held long enough to stop minding. */
const GIVES_IN = IN + 1.7;
/** 16. The Bill-Payer gives in. He is hugged, arms by his sides; and then, a little, he likes it. */
export const QUICK_HUG = shot(
  'hug',
  {
    light: 'evening',
    closerFrom: IN,
    voices: [{ id: 'F1-29', who: 'billpayer', at: FINE }],
    scene: {
      seconds: L + 5.2,
      hour: 23.2,
      struck: CLEARED,
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: IN,
              at: [3.95, 2.3],
              look: [4.9, 3.1],
              clip: 'talk',
              expression: 'deadpan',
            },
            {
              from: IN,
              to: GIVES_IN,
              at: HELD,
              look: [5.3, 3.2],
              clip: 'listen',
              expression: 'gasp',
            },
            {
              from: GIVES_IN,
              to: 20,
              at: HELD,
              look: [5.3, 3.2],
              clip: 'listen',
              expression: 'happy',
            },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: IN,
              at: [5.35, 2.3],
              look: [4.4, 3.1],
              clip: 'listen',
              crumbs: 1,
              expression: 'pleading',
            },
            {
              from: IN,
              to: 20,
              at: HOLDS,
              facing: 270,
              clip: 'hug',
              crumbs: 1,
              expression: 'happy',
            },
          ],
        },
        party('boss', [3.2, 1.35], 'billpayer', 'cheer', 'laughing'),
        party('bosslady', [5.5, 1.2], 'billpayer', 'pose-arms-folded', 'side-eye'),
      ],
      camera: [
        { t: 0, target: [4.6, 0.82, 2.2], azimuth: 6, pitch: 12, distance: 2.2, fov: 46 },
        { t: IN - 0.05, target: [4.6, 0.83, 2.2], azimuth: 8, pitch: 12, distance: 2.1, fov: 46 },
        /* The cut is the step in. From the side: the arms round him, and the face of the one held. */
        {
          t: IN,
          target: [4.2, 0.92, 2.32],
          azimuth: 34,
          pitch: 9,
          distance: 1.95,
          fov: 38,
          cut: true,
        },
        { t: L + 5.2, target: [4.15, 0.95, 2.3], azimuth: 30, pitch: 8, distance: 1.6, fov: 38 },
      ],
    },
  },
  [
    {
      who: 'billpayer',
      from: FINE,
      to: FINE + 3,
      text: 'Fine. Bring it in. Quick hug.',
      tone: 'say',
    },
  ],
);

/** The second before the arms are round him, and after it. */
const YES = L + 0.3;
const CLOSE = YES + 3.2;
const MELTS = CLOSE + 1.6;
const PAYS_AT: PlanPoint = [4.3, 2.35];
/** At his shoulder and a little behind, his head on him and an arm across: the two faces are side by side, and ours. */
const LEANS_AT: PlanPoint = [4.78, 2.22];
/** The hug, and nobody is funny in it. Only the two of them are in it. */
export const WARM_HUG = shot(
  'warm-hug',
  {
    light: 'evening',
    closerFrom: CLOSE,
    voices: [{ id: 'F1-29', who: 'billpayer', at: YES }],
    scene: {
      /* As long as the arms stay round him. */
      seconds: L + 6.9,
      hour: 23.2,
      struck: CLEARED,
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: CLOSE,
              at: PAYS_AT,
              look: [4.35, 4.4],
              clip: 'talk',
              expression: 'deadpan',
            },
            {
              from: CLOSE,
              to: MELTS,
              at: PAYS_AT,
              facing: 8,
              clip: 'listen',
              expression: 'surprised',
            },
            { from: MELTS, to: 20, at: PAYS_AT, facing: 8, clip: 'listen', expression: 'happy' },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            /* Out of the picture until he has been told he may. */
            { from: 0, to: CLOSE, at: [5.6, 3.3], look: 'billpayer', expression: 'happy' },
            {
              from: CLOSE,
              to: 20,
              at: LEANS_AT,
              facing: 338,
              clip: 'hug',
              expression: 'happy',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [4.3, 0.95, 2.35], azimuth: 4, pitch: 7, distance: 1.75, fov: 38 },
        {
          t: CLOSE - 0.05,
          target: [4.3, 0.97, 2.35],
          azimuth: 4,
          pitch: 7,
          distance: 1.5,
          fov: 38,
        },
        {
          t: CLOSE,
          target: [4.42, 0.92, 2.3],
          azimuth: 2,
          pitch: 7,
          distance: 1.95,
          fov: 38,
          cut: true,
        },
        { t: L + 6.9, target: [4.44, 0.98, 2.3], azimuth: -2, pitch: 6, distance: 1.35, fov: 38 },
      ],
    },
  },
  [
    {
      who: 'billpayer',
      from: YES,
      to: YES + 3,
      text: 'Fine. Bring it in. Quick hug.',
      tone: 'say',
    },
  ],
);

/** The arms are round him by the time it opens. */
const ARMS_ROUND = LEAD_S + 0.95;
const HELD_RATE = 0.4;
const HELD_FOR = 4.4;
const HELD_END = ARMS_ROUND + HELD_FOR * HELD_RATE;
/** The same hug, close and slow: his surprise goes, and he lets himself be held. */
export const HELD_HUG = shot('held', {
  light: 'evening',
  closerFrom: 0,
  lead: ARMS_ROUND,
  slow: { from: ARMS_ROUND, rate: HELD_RATE },
  scene: {
    seconds: ARMS_ROUND + HELD_FOR,
    hour: 23.2,
    struck: CLEARED,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: ARMS_ROUND + 0.3,
            at: PAYS_AT,
            facing: 8,
            clip: 'listen',
            expression: 'surprised',
          },
          {
            from: ARMS_ROUND + 0.3,
            to: 20,
            at: PAYS_AT,
            facing: 8,
            clip: 'listen',
            expression: 'happy',
          },
        ],
      },
      {
        id: 'freeloader',
        blocking: [
          { from: 0, to: LEAD_S, at: LEANS_AT, facing: 338, expression: 'happy' },
          { from: LEAD_S, to: 20, at: LEANS_AT, facing: 338, clip: 'hug', expression: 'happy' },
        ],
      },
    ],
    camera: [
      { t: 0, target: [4.47, 0.98, 2.3], azimuth: 0, pitch: 6, distance: 1.45, fov: 36 },
      { t: ARMS_ROUND, target: [4.47, 0.98, 2.3], azimuth: 0, pitch: 6, distance: 1.45, fov: 36 },
      { t: HELD_END, target: [4.48, 1.01, 2.3], azimuth: -3, pitch: 5, distance: 1.12, fov: 36 },
    ],
  },
});
