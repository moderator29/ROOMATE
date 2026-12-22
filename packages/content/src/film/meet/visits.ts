/**
 * No breakfast at home, so they go round their friends' homes. Three homes,
 * nothing like each other, and the same roommate eats in every one.
 */

import type { Blocking, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
import { DOOR_KNOCK_RAPS, KNOCK_REACH_DEFAULT_M, KNOCK_REACH_M } from '../../clips/knock.js';
import { GLASSHOUSE } from '../../homes/glasshouse.js';
import { DUPLEX_GROUND } from '../../homes/larkhill-duplex.js';
import { TERN_HOUSE_12A } from '../../homes/tern-house-12a.js';
import { TERN_LANDING_12 } from '../../homes/tern-house-tower.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

/** Somebody who keeps to one mark for a whole shot. */
const stays = (
  id: CharacterId,
  at: PlanPoint,
  beat: Omit<Blocking, 'from' | 'to' | 'at'>,
): DirectedScene['cast'][number] => ({ id, blocking: [{ from: 0, to: 60, at, ...beat }] });

/** 12A's door on the landing: its middle, and half its thickness. */
const DOOR_12A = { x: 6, z: 0.11, half: 0.05 } as const;
/** Arm's length off the leaf, as the game's own knock works it out (`game/playerKnock.ts`). */
const KNOCKS: PlanPoint = [
  DOOR_12A.x,
  DOOR_12A.z + DOOR_12A.half + (KNOCK_REACH_M.billpayer ?? KNOCK_REACH_DEFAULT_M),
];
const RAP = L + 0.7;

/** 9. The knock at 12A, and three behind him who are not with him. */
export const THE_KNOCK = shot('knock', {
  light: 'day',
  interior: TERN_LANDING_12,
  sounds: [{ at: RAP + DOOR_KNOCK_RAPS.soundAt, sound: 'knock', gain: 0.3 }],
  scene: {
    seconds: L + 3.4,
    hour: 9,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          { from: 0, to: RAP, at: KNOCKS, facing: 180, expression: 'nervous' },
          { from: RAP, to: 20, at: KNOCKS, facing: 180, clip: 'door-knock', expression: 'nervous' },
        ],
      },
      stays('boss', [5.05, 1.25], { look: [6, 0.2], clip: 'hands-hips', expression: 'proud' }),
      stays('bosslady', [5.0, 2.0], {
        look: [6, 0.2],
        clip: 'pose-arms-folded',
        expression: 'side-eye',
      }),
      stays('freeloader', [5.65, 1.75], { look: [6, 0.2], crumbs: 1, expression: 'hungry' }),
    ],
    camera: [
      { t: 0, target: [5.75, 0.8, 0.95], azimuth: 62, pitch: 6, distance: 2.7, fov: 38 },
      { t: L + 3.4, target: [5.85, 0.88, 0.8], azimuth: 66, pitch: 5, distance: 2.2, fov: 38 },
    ],
  },
});

const GROANS = L + 0.4;
/** 11. The Night Owl, up before noon for the first time this year. */
export const THE_NIGHT_OWL = shot(
  'nightowl',
  {
    light: 'day',
    interior: TERN_HOUSE_12A,
    voices: [{ id: 'F1-07', who: 'nightowl', at: GROANS }],
    scene: {
      seconds: L + 4.2,
      hour: 9,
      cast: [
        stays('nightowl', [6.3, 4.05], { facing: 6, expression: 'sleepy' }),
        stays('billpayer', [6.95, 5.35], { look: 'nightowl', expression: 'embarrassed' }),
      ],
      camera: [
        { t: 0, target: [6.35, 0.85, 4.2], azimuth: -14, pitch: 5, distance: 2.5, fov: 36 },
        { t: L + 4.2, target: [6.3, 0.95, 4.05], azimuth: -10, pitch: 4, distance: 1.75, fov: 36 },
      ],
    },
  },
  [
    {
      who: 'nightowl',
      from: GROANS,
      to: GROANS + 3.5,
      text: 'Alarm? I only just went to bed.',
      tone: 'say',
    },
  ],
);

/** 12. Still talking. Behind them, somebody has found the fridge. */
export const THE_FRIDGE = shot('fridge', {
  light: 'day',
  interior: TERN_HOUSE_12A,
  scene: {
    seconds: L + 2.9,
    hour: 9,
    fridge: ['milk', 'eggs', 'leftover-pizza'],
    doors: [{ objectId: 'fridge', opens: L + 0.5, shuts: 99 }],
    cast: [
      stays('nightowl', [4.95, 3.0], { look: 'boss', clip: 'talk', expression: 'sleepy' }),
      stays('boss', [5.75, 3.55], { look: 'nightowl', clip: 'listen', expression: 'happy' }),
      stays('bosslady', [5.15, 4.0], {
        look: 'nightowl',
        clip: 'pose-arms-folded',
        expression: 'deadpan',
      }),
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: L + 0.4,
            path: [
              [3.2, 1.7],
              [2.05, 1.25],
            ],
            expression: 'scheming',
          },
          { from: L + 0.4, to: L + 1.7, at: [2.05, 1.25], facing: 180, expression: 'love-struck' },
          {
            from: L + 1.7,
            to: 20,
            at: [2.05, 1.25],
            facing: 60,
            chews: true,
            crumbs: 1,
            expression: 'happy',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [3.7, 0.72, 2.4], azimuth: 48, pitch: 11, distance: 4.2, fov: 38 },
      { t: L + 2.9, target: [3.4, 0.72, 2.2], azimuth: 48, pitch: 10, distance: 3.8, fov: 38 },
    ],
  },
});

const GRIND = L + 0.6;
/** 14a. Glasshouse: the Tech Bro's fire, and what his guest does in front of it. */
export const GLASSHOUSE_FIRE = shot(
  'fire',
  {
    light: 'day',
    interior: GLASSHOUSE,
    voices: [{ id: 'F1-00', who: 'gymbro', at: GRIND }],
    scene: {
      seconds: L + 3.2,
      hour: 10,
      cast: [
        {
          id: 'gymbro',
          blocking: [
            { from: 0, to: GRIND, at: [2.9, 1.55], facing: 40, expression: 'proud' },
            {
              from: GRIND,
              to: 20,
              at: [2.9, 1.55],
              facing: 40,
              clip: 'pose-flex',
              expression: 'proud',
            },
          ],
        },
        stays('techbro', [4.55, 1.55], {
          look: 'gymbro',
          clip: 'phone-type',
          expression: 'neutral',
        }),
        stays('boss', [4.95, 3.75], { look: 'gymbro', clip: 'listen', expression: 'starstruck' }),
        stays('billpayer', [5.4, 3.05], { look: 'gymbro', expression: 'deadpan' }),
      ],
      camera: [
        { t: 0, target: [3.2, 0.95, 2.4], azimuth: 40, pitch: 13, distance: 5.4, fov: 40 },
        { t: L + 3.2, target: [3.2, 0.95, 2.2], azimuth: 38, pitch: 11, distance: 4.7, fov: 40 },
      ],
    },
  },
  [{ who: 'gymbro', from: GRIND, to: GRIND + 1.7, text: 'Rise and grind!', tone: 'shout' }],
);

const MINE = L + 0.2;
const RISK = MINE + 1.9;
/** 14b. His protein bar has been handled. */
export const PROTEIN_BAR = shot(
  'protein',
  {
    light: 'day',
    interior: GLASSHOUSE,
    voices: [
      { id: 'F3-20', who: 'gymbro', at: MINE },
      { id: 'F3-21', who: 'freeloader', at: RISK },
    ],
    scene: {
      seconds: L + 5.2,
      hour: 10,
      cast: [
        {
          id: 'gymbro',
          blocking: [
            {
              from: 0,
              to: MINE + 1.8,
              at: [3.0, 1.6],
              look: 'freeloader',
              clip: 'double-take',
              expression: 'gasp',
            },
            { from: MINE + 1.8, to: 20, at: [3.0, 1.6], look: 'freeloader', expression: 'sad' },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: RISK,
              at: [3.95, 1.65],
              look: 'gymbro',
              chews: true,
              crumbs: 1,
              expression: 'happy',
            },
            {
              from: RISK,
              to: 20,
              at: [3.95, 1.65],
              look: 'gymbro',
              crumbs: 1,
              clip: 'shrug',
              expression: 'smug',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [3.45, 0.88, 1.65], azimuth: 4, pitch: 5, distance: 2.6, fov: 36 },
        { t: RISK - 0.1, target: [3.45, 0.9, 1.65], azimuth: 2, pitch: 5, distance: 2.45, fov: 36 },
        {
          t: RISK - 0.05,
          target: [3.9, 0.95, 1.65],
          azimuth: 14,
          pitch: 4,
          distance: 1.55,
          fov: 36,
          cut: true,
        },
        { t: L + 5.2, target: [3.9, 0.95, 1.65], azimuth: 12, pitch: 4, distance: 1.4, fov: 36 },
      ],
    },
  },
  [
    { who: 'gymbro', from: MINE, to: MINE + 1.7, text: 'Is that my protein bar?', tone: 'say' },
    {
      who: 'freeloader',
      from: RISK,
      to: RISK + 2.5,
      text: 'It was a security risk. I handled it.',
      tone: 'say',
    },
  ],
);

/** 10. Number 4: five laughing at a table for six. The sixth is ours, and he is eating. */
export const TABLE_FOR_SIX = shot('six', {
  light: 'evening',
  interior: DUPLEX_GROUND,
  scene: {
    seconds: L + 3.4,
    hour: 22,
    cast: [
      stays('banker', [4.15, 6.05], { rest: 'chair-n1', expression: 'giggle' }),
      stays('shopkeeper', [4.85, 6.05], { rest: 'chair-n2', expression: 'laughing' }),
      stays('caretaker', [5.55, 6.05], { rest: 'chair-n3', expression: 'happy' }),
      stays('student', [4.15, 7.55], { rest: 'chair-s1', expression: 'laughing' }),
      stays('cook', [4.85, 7.55], { rest: 'chair-s2', expression: 'happy' }),
      stays('freeloader', [5.55, 7.55], {
        rest: 'chair-s3',
        crumbs: 1,
        chews: true,
        expression: 'happy',
      }),
    ],
    camera: [
      { t: 0, target: [4.95, 0.75, 6.8], azimuth: -90, pitch: 9, distance: 4.0, fov: 38 },
      { t: L + 3.4, target: [5.1, 0.78, 6.8], azimuth: -88, pitch: 9, distance: 3.0, fov: 38 },
    ],
  },
});
