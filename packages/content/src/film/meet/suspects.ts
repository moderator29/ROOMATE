/** The four roommates, one at a time: what each wants, does and looks like doing it. */

import type { Blocking, PlanPoint } from '../../comedy/directed.js';
import type { Expression } from '../../face/expressions.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

const BOSS_STOPS: PlanPoint = [5.5, 1.75];
const BOSS_SAYS = L + 0.4;

/** 3. The Boss inspects his flat, and presents himself. */
export const THE_BOSS = shot(
  'boss',
  {
    light: 'breakfast',
    voices: [{ id: 'F1-01', who: 'boss', at: BOSS_SAYS }],
    scene: {
      seconds: L + 5.9,
      hour: 9.5,
      struck: ['plant-tv', 'chair-1', 'laptop-table', 'mug-table', 'fan-standing'],
      cast: [
        {
          id: 'boss',
          blocking: [
            { from: 0, to: L + 1.7, path: [[2.9, 1.9], BOSS_STOPS], expression: 'neutral' },
            {
              from: L + 1.7,
              to: L + 4.1,
              at: BOSS_STOPS,
              facing: 40,
              clip: 'talk',
              expression: 'neutral',
            },
            {
              from: L + 4.1,
              to: 20,
              at: BOSS_STOPS,
              facing: 40,
              expression: 'wink',
            },
          ],
        },
      ],
      camera: [
        /* Over the table, which the lens crosses with him: any lower and its top slides through the picture. */
        {
          t: 0,
          follow: 'boss',
          target: [0.1, 0.8, 0],
          azimuth: 48,
          pitch: 12,
          distance: 2.7,
          fov: 38,
        },
        {
          t: L + 1.9,
          follow: 'boss',
          target: [0.1, 0.86, 0],
          azimuth: 42,
          pitch: 12,
          distance: 2.2,
          fov: 38,
        },
        {
          t: L + 5.9,
          follow: 'boss',
          target: [0.02, 0.92, 0],
          azimuth: 38,
          pitch: 4,
          distance: 1.5,
          fov: 38,
        },
      ],
    },
  },
  [
    {
      who: 'boss',
      from: BOSS_SAYS,
      to: BOSS_SAYS + 5.3,
      text: 'Captain of the flat. Chores, rent, morale. Mostly morale.',
      tone: 'say',
    },
  ],
);

const LEDGER: PlanPoint = [10.75, 2.35];
const PAYS = L + 0.9;
/** He has begun to look up when the lens cuts to his eyes. */
const LOOKS_UP = PAYS - 0.12;
/** 4. The Bill-Payer writes it down, says so, and writes that down. He tells the rest of the film. */
export const THE_BILL_PAYER = shot(
  'billpayer',
  {
    light: 'morning',
    voices: [{ id: 'M-06', who: 'billpayer', at: PAYS }],
    scene: {
      seconds: L + 5.2,
      hour: 9.5,
      struck: [],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: LOOKS_UP,
              at: LEDGER,
              facing: -78,
              clip: 'phone-type',
              held: 'log',
              expression: 'suspicious',
            },
            {
              from: LOOKS_UP,
              to: PAYS + 3.3,
              at: LEDGER,
              facing: -70,
              clip: 'talk',
              held: 'log',
              expression: 'deadpan',
            },
            {
              from: PAYS + 3.3,
              to: 20,
              at: LEDGER,
              facing: -78,
              clip: 'listen',
              held: 'log',
              expression: 'deadpan',
            },
          ],
        },
      ],
      camera: [
        /* Under the brim of the notebook, up at his eyes. */
        { t: 0, target: [10.75, 0.86, 2.35], azimuth: -72, pitch: -9, distance: 1.7, fov: 36 },
        {
          t: PAYS - 0.06,
          target: [10.75, 0.86, 2.35],
          azimuth: -72,
          pitch: -8,
          distance: 1.6,
          fov: 36,
        },
        /* He looks up on a cut to his eyes, which has the notebook put away unseen; then back for the rest of him. */
        {
          t: PAYS - 0.04,
          target: [10.75, 1.02, 2.35],
          azimuth: -70,
          pitch: 2,
          distance: 0.98,
          fov: 36,
          cut: true,
        },
        {
          t: PAYS + 0.9,
          target: [10.75, 1.0, 2.35],
          azimuth: -69,
          pitch: 3,
          distance: 1.2,
          fov: 36,
        },
        { t: L + 5.2, target: [10.75, 0.92, 2.35], azimuth: -68, pitch: 3, distance: 1.6, fov: 36 },
      ],
    },
  },
  [
    {
      who: 'billpayer',
      from: PAYS,
      to: PAYS + 3.2,
      text: 'This is my log. I write everything down.',
      tone: 'say',
    },
  ],
);

const DOOR_C: PlanPoint = [12.9, 6.9];
const STANDS: PlanPoint = [12.9, 4.25];
/** 5a. Out of her door and across the corridor to us, in the study. The lens looks no farther than the study's own wall, or the house would take it away. */
export const THE_BOSS_LADY = shot('bosslady', {
  light: 'morning',
  scene: {
    seconds: L + 4.7,
    hour: 9.5,
    struck: ['chair-study'],
    cast: [
      {
        id: 'bosslady',
        blocking: [
          { from: 0, to: L + 0.1, at: DOOR_C, facing: 180, expression: 'deadpan' },
          { from: L + 0.1, to: L + 2.1, path: [DOOR_C, STANDS], expression: 'deadpan' },
          {
            from: L + 2.1,
            to: 20,
            at: STANDS,
            facing: 180,
            clip: 'pose-arms-folded',
            expression: 'side-eye',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [12.95, 0.8, 4.7], azimuth: 188, pitch: 6, distance: 2.25, fov: 38 },
      /* Waist up before she puts the clipboard away. */
      { t: L + 2.1, target: [12.95, 0.99, 4.4], azimuth: 189, pitch: 5, distance: 1.6, fov: 38 },
      { t: L + 4.7, target: [12.95, 0.96, 4.25], azimuth: 190, pitch: 4, distance: 1.35, fov: 38 },
    ],
  },
});

/** 5b. What she sees: three who know nothing, till two of them turn to the third. */
export const IN_A_ROW = shot('row', {
  light: 'breakfast',
  scene: {
    seconds: L + 2.2,
    hour: 9.5,
    struck: ['chair-2', 'chair-4', 'plant-corner', 'fan-standing'],
    cast: [
      {
        id: 'boss',
        blocking: [
          { from: 0, to: L + 0.8, at: [7.98, 2.5], facing: 0, expression: 'nervous' },
          { from: L + 0.8, to: 20, at: [7.98, 2.5], look: [9.6, 3.6], expression: 'suspicious' },
        ],
      },
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: L + 1.05,
            at: [8.68, 2.5],
            facing: 0,
            clip: 'phone-type',
            held: 'log',
            expression: 'nervous',
          },
          {
            from: L + 1.05,
            to: 20,
            at: [8.68, 2.5],
            look: [9.5, 3.4],
            clip: 'phone-type',
            held: 'log',
            expression: 'deadpan',
          },
        ],
      },
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: L + 1.5,
            at: [9.36, 2.5],
            facing: 0,
            clip: 'hide-behind-back',
            crumbs: 1,
            expression: 'guilty',
          },
          {
            from: L + 1.5,
            to: 20,
            at: [9.36, 2.5],
            facing: 0,
            clip: 'hide-behind-back',
            crumbs: 1,
            expression: 'gasp',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [8.66, 0.78, 2.5], azimuth: -6, pitch: 5, distance: 2.35, fov: 40 },
      { t: L + 2.2, target: [8.66, 0.8, 2.5], azimuth: -3, pitch: 5, distance: 2.2, fov: 40 },
    ],
  },
});

/** He has to lie down before we look. */
const LAID = 3;
const VIBES = LAID + 0.5;
const TESTING = VIBES + 2.95;
/** On the sofa, chewing, asleep or not. */
const lies = (from: number, to: number, expression: Expression): Blocking => ({
  from,
  to,
  at: [4.2, 3.84],
  rest: 'sofa',
  restPose: 'lie',
  crumbs: 1,
  chews: true,
  expression,
});

/** 6. The Freeloader has not got up. He has eaten. */
export const THE_FREELOADER = shot(
  'freeloader',
  {
    light: 'morning',
    lead: LAID,
    /* Somebody is standing over him; then he hears the word food. */
    pricks: { who: 'freeloader', at: [LAID + 0.2, VIBES + 2.1, TESTING + 0.8, TESTING + 2.3] },
    voices: [
      { id: 'F1-05', who: 'freeloader', at: VIBES },
      { id: 'A03', who: 'freeloader', at: TESTING },
    ],
    scene: {
      seconds: LAID + 6.6,
      hour: 9.5,
      struck: ['tv', 'tv-stand'],
      cast: [
        {
          id: 'freeloader',
          blocking: [
            lies(0, VIBES - 0.15, 'asleep'),
            lies(VIBES - 0.15, TESTING, 'cheeky'),
            lies(TESTING, TESTING + 2.1, 'side-eye'),
            lies(TESTING + 2.1, 20, 'wink'),
          ],
        },
        {
          id: 'bosslady',
          blocking: [
            {
              from: 0,
              to: 20,
              at: [5.05, 4.66],
              look: [3.5, 3.84],
              clip: 'pose-arms-folded',
              expression: 'deadpan',
            },
          ],
        },
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: 20,
              at: [4.2, 4.66],
              look: [3.5, 3.84],
              clip: 'listen',
              held: 'log',
              expression: 'suspicious',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [4.1, 0.75, 3.9], azimuth: 172, pitch: 14, distance: 2.6, fov: 38 },
        {
          t: TESTING - 0.1,
          target: [4.0, 0.75, 3.9],
          azimuth: 168,
          pitch: 13,
          distance: 2.4,
          fov: 38,
        },
        {
          t: TESTING - 0.05,
          target: [3.3, 0.74, 3.8],
          azimuth: 166,
          pitch: 24,
          distance: 1.3,
          fov: 36,
          cut: true,
        },
        {
          t: LAID + 6.6,
          target: [3.3, 0.74, 3.8],
          azimuth: 164,
          pitch: 23,
          distance: 1.15,
          fov: 36,
        },
      ],
    },
  },
  [],
);
