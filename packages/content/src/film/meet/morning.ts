/** Seven in the morning: one alarm, one bathroom, and everybody wants it. */

import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

/** The alarm goes. He was not asleep; he was counting. */
export const THE_ALARM = shot('alarm', {
  light: 'morning',
  panels: [
    [
      [0, 6],
      [4.5, 6],
    ],
  ],
  sounds: [{ at: L, sound: 'alarm', gain: 0.5 }],
  lead: 2,
  pricks: { who: 'billpayer', at: [2.1, 3.2] },
  scene: {
    seconds: 2 + 3.4,
    hour: 7,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: 20,
            at: [1.2, 7.5],
            rest: 'bed-a',
            restPose: 'lie',
            action: 'lie',
            clip: 'sleep-bed',
            expression: 'deadpan',
          },
        ],
      },
    ],
    camera: [
      /* Across the bed at the window wall: the wall on the corridor's side is the one the house opens. */
      { t: 0, target: [1.2, 0.68, 7.05], azimuth: 108, pitch: 16, distance: 2.1, fov: 30 },
      { t: 5.4, target: [1.15, 0.7, 6.98], azimuth: 106, pitch: 15, distance: 1.75, fov: 30 },
    ],
  },
});

const MINE = L + 0.25;
/** The Gym Bro and the only mirror in the flat. */
export const THE_BATHROOM = shot(
  'bathroom',
  {
    light: 'morning',
    /* To the balcony, and to the corridor. */
    panels: [
      [
        [9, 6],
        [9, 9],
      ],
      [
        [9, 6],
        [12, 6],
      ],
    ],
    voices: [{ id: 'F1-08', who: 'gymbro', at: MINE }],
    scene: {
      seconds: L + 4.6,
      hour: 7.1,
      struck: ['mat-bathroom', 'plant-bathroom'],
      cast: [
        {
          id: 'gymbro',
          blocking: [
            {
              from: 0,
              to: 20,
              at: [10.25, 7.6],
              facing: 90,
              clip: 'pose-flex',
              expression: 'proud',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [10.2, 0.82, 7.55], azimuth: 82, pitch: 7, distance: 1.62, fov: 50 },
        { t: L + 4.6, target: [10.2, 0.88, 7.55], azimuth: 86, pitch: 6, distance: 1.4, fov: 50 },
      ],
    },
  },
  [
    {
      who: 'gymbro',
      from: MINE,
      to: MINE + 3.9,
      text: 'Bathroom is mine. Twenty minutes. Pump first.',
      tone: 'shout',
    },
  ],
);

const COUNTS = L + 0.3;
const PLANET = COUNTS + 3.75;
/** The queue outside it, and the one who leaves it for the planet. */
export const THE_QUEUE = shot(
  'queue',
  {
    light: 'morning',
    voices: [
      { id: 'F1-09', who: 'billpayer', at: COUNTS },
      { id: 'F1-10', who: 'freeloader', at: PLANET },
    ],
    scene: {
      seconds: L + 7.4,
      hour: 7.3,
      struck: [
        'island',
        'stool-island-1',
        'stool-island-2',
        'bowl-island',
        'mug-island',
        'plant-corner',
      ],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: 20,
              at: [9.75, 4.4],
              look: [9.4, 2.4],
              clip: 'pose-arms-folded',
              expression: 'deadpan',
            },
          ],
        },
        {
          id: 'nightowl',
          blocking: [
            {
              from: 0,
              to: 20,
              at: [9.0, 4.45],
              look: [9.2, 2.4],
              clip: 'listen',
              expression: 'sleepy',
            },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: PLANET - 0.2,
              at: [8.25, 4.4],
              look: [8.9, 2.4],
              carry: ['face-towel'],
              expression: 'neutral',
            },
            {
              from: PLANET - 0.2,
              to: 20,
              at: [8.25, 4.4],
              look: [8.4, 2.4],
              carry: ['face-towel'],
              clip: 'talk',
              expression: 'smug',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [9.0, 0.76, 4.4], azimuth: 176, pitch: 11, distance: 2.7, fov: 42 },
        {
          t: PLANET - 0.15,
          target: [9.05, 0.8, 4.4],
          azimuth: 178,
          pitch: 11,
          distance: 2.4,
          fov: 42,
        },
        {
          t: PLANET - 0.1,
          target: [8.25, 0.9, 4.4],
          azimuth: 176,
          pitch: 7,
          distance: 1.55,
          fov: 38,
          cut: true,
        },
        { t: L + 7.4, target: [8.25, 0.93, 4.4], azimuth: 178, pitch: 7, distance: 1.3, fov: 38 },
      ],
    },
  },
  [
    {
      who: 'billpayer',
      from: COUNTS,
      to: COUNTS + 3.5,
      text: 'Five raccoons. One sink. Great planning.',
      tone: 'say',
    },
    {
      who: 'freeloader',
      from: PLANET,
      to: PLANET + 3,
      text: 'I will shower tomorrow. For the planet.',
      tone: 'say',
    },
  ],
);
