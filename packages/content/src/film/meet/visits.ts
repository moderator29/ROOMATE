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
const SHUT = 3;
/** A door holds shut only for somebody knocking, so he is at it before we look, and starts again. */
const RAP = SHUT + 0.05;

/** 9. The knock at 12A, and three behind him who are not with him. */
export const THE_KNOCK = shot('knock', {
  light: 'day',
  interior: TERN_LANDING_12,
  /* The door is still swinging shut from the last one through it. */
  lead: SHUT,
  sounds: [{ at: RAP + DOOR_KNOCK_RAPS.soundAt, sound: 'knock', gain: 0.3 }],
  scene: {
    seconds: SHUT + 3.4,
    hour: 11,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          { from: 0, to: SHUT, at: KNOCKS, facing: 180, clip: 'door-knock', expression: 'nervous' },
          { from: SHUT, to: RAP, at: KNOCKS, facing: 180, clip: 'listen', expression: 'nervous' },
          { from: RAP, to: 20, at: KNOCKS, facing: 180, clip: 'door-knock', expression: 'nervous' },
        ],
      },
      stays('boss', [7.15, 0.85], { look: [4.2, 2.6], expression: 'smug' }),
      stays('bosslady', [7.6, 1.65], {
        look: [6, 0.9],
        clip: 'pose-arms-folded',
        expression: 'side-eye',
      }),
      stays('freeloader', [6.85, 1.6], { look: [5.7, 0.6], crumbs: 1, expression: 'hungry' }),
    ],
    camera: [
      { t: 0, target: [6.35, 0.76, 0.8], azimuth: -56, pitch: 10, distance: 3.7, fov: 34 },
      { t: SHUT + 3.4, target: [6.25, 0.82, 0.75], azimuth: -54, pitch: 9, distance: 3.4, fov: 34 },
    ],
  },
});

const GROANS = L + 0.4;
const OWL: PlanPoint = [5.75, 3.35];
/** 10. The Night Owl, up before noon for the first time this year. */
export const THE_NIGHT_OWL = shot(
  'nightowl',
  {
    light: 'day',
    interior: TERN_HOUSE_12A,
    voices: [{ id: 'F1-07', who: 'nightowl', at: GROANS }],
    scene: {
      seconds: L + 4.2,
      hour: 11,
      struck: ['hall-plant'],
      cast: [
        {
          id: 'nightowl',
          blocking: [
            { from: 0, to: GROANS, at: OWL, look: [5.0, 5.4], expression: 'yawn' },
            {
              from: GROANS,
              to: 20,
              at: OWL,
              look: [5.0, 5.4],
              clip: 'talk',
              expression: 'neutral',
            },
          ],
        },
        stays('billpayer', [6.55, 4.75], { look: 'nightowl', expression: 'embarrassed' }),
      ],
      camera: [
        { t: 0, target: [5.95, 0.82, 3.5], azimuth: -24, pitch: 10, distance: 2.3, fov: 38 },
        { t: L + 4.2, target: [5.8, 0.92, 3.35], azimuth: -22, pitch: 9, distance: 1.7, fov: 38 },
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

/** 11. Still talking. Behind them, somebody has found the fridge. */
export const THE_FRIDGE = shot('fridge', {
  light: 'day',
  interior: TERN_HOUSE_12A,
  scene: {
    seconds: L + 2.9,
    hour: 11,
    struck: ['hall-plant', 'fig'],
    fridge: ['milk', 'eggs', 'leftover-pizza'],
    doors: [{ objectId: 'fridge', opens: L + 0.5, shuts: 99 }],
    cast: [
      stays('nightowl', [5.2, 2.25], { look: [6.2, 4.2], clip: 'talk', expression: 'neutral' }),
      stays('boss', [6.1, 2.5], { look: 'nightowl', clip: 'listen', expression: 'happy' }),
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
          { from: L + 0.4, to: L + 1.5, at: [2.05, 1.25], facing: 180, expression: 'love-struck' },
          {
            from: L + 1.5,
            to: 20,
            at: [2.05, 1.25],
            look: [6.4, 4.8],
            chews: true,
            crumbs: 1,
            expression: 'happy',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [3.75, 0.7, 2.35], azimuth: 48, pitch: 17, distance: 4.4, fov: 38 },
      { t: L + 2.9, target: [3.3, 0.72, 2.05], azimuth: 48, pitch: 16, distance: 4.0, fov: 38 },
    ],
  },
});

const GRIND = L + 0.6;
/** 12. Glasshouse: the Tech Bro's fire, and what his guest does in front of it. */
export const GLASSHOUSE_FIRE = shot(
  'fire',
  {
    light: 'day',
    interior: GLASSHOUSE,
    voices: [{ id: 'F1-00', who: 'gymbro', at: GRIND }],
    scene: {
      seconds: L + 3.2,
      hour: 13,
      struck: ['vase-coffee', 'tree-living'],
      cast: [
        {
          id: 'gymbro',
          blocking: [
            { from: 0, to: GRIND, at: [2.95, 1.6], look: [6.4, 2.7], expression: 'smug' },
            {
              from: GRIND,
              to: 20,
              at: [2.95, 1.6],
              look: [6.4, 2.7],
              clip: 'pose-flex',
              expression: 'smug',
            },
          ],
        },
        stays('techbro', [4.1, 0.95], { look: 'gymbro', clip: 'listen', expression: 'deadpan' }),
        stays('boss', [1.4, 4.15], {
          rest: 'chair-woven-2',
          look: 'gymbro',
          expression: 'starstruck',
        }),
        stays('billpayer', [1.4, 2.35], {
          rest: 'chair-woven-1',
          look: 'gymbro',
          expression: 'deadpan',
        }),
      ],
      camera: [
        { t: 0, target: [2.8, 0.75, 2.4], azimuth: 82, pitch: 15, distance: 3.9, fov: 46 },
        { t: L + 3.2, target: [2.7, 0.78, 2.2], azimuth: 80, pitch: 13, distance: 3.4, fov: 46 },
      ],
    },
  },
  [{ who: 'gymbro', from: GRIND, to: GRIND + 1.7, text: 'Rise and grind!', tone: 'shout' }],
);

const MINE = L + 0.2;
const RISK = MINE + 1.9;
/** What the Freeloader tells: us, not him. */
const TO_US: PlanPoint = [4.2, 3.6];
/** 13. His protein bar has been handled. */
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
      hour: 13,
      struck: ['vase-coffee', 'tree-living'],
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
              to: RISK - 0.3,
              at: [3.95, 1.65],
              look: 'gymbro',
              chews: true,
              crumbs: 1,
              expression: 'happy',
            },
            {
              from: RISK - 0.3,
              to: 20,
              at: [3.95, 1.65],
              look: TO_US,
              crumbs: 1,
              clip: 'shrug',
              expression: 'smug',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [3.45, 0.82, 1.65], azimuth: 4, pitch: 9, distance: 2.6, fov: 36 },
        {
          t: RISK - 0.1,
          target: [3.45, 0.84, 1.65],
          azimuth: 2,
          pitch: 9,
          distance: 2.45,
          fov: 36,
        },
        {
          t: RISK - 0.05,
          target: [3.86, 0.9, 1.65],
          azimuth: 9,
          pitch: 8,
          distance: 1.7,
          fov: 36,
          cut: true,
        },
        { t: L + 5.2, target: [3.9, 0.92, 1.65], azimuth: 7, pitch: 8, distance: 1.45, fov: 36 },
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

const LOOKS_UP = L + 2.1;
/** 14. Number 4: five laughing at a table for six. The sixth is ours, and he is eating. */
export const TABLE_FOR_SIX = shot('six', {
  light: 'evening',
  interior: DUPLEX_GROUND,
  scene: {
    seconds: L + 3.6,
    hour: 22,
    cast: [
      stays('banker', [4.15, 6.05], { rest: 'chair-n1', look: 'shopkeeper', expression: 'giggle' }),
      stays('shopkeeper', [4.85, 6.05], { rest: 'chair-n2', look: 'cook', expression: 'laughing' }),
      stays('caretaker', [5.55, 6.05], { rest: 'chair-n3', look: 'cook', expression: 'happy' }),
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: LOOKS_UP,
            at: [4.15, 7.55],
            rest: 'chair-s1',
            look: [4.15, 6.7],
            crumbs: 1,
            chews: true,
            expression: 'happy',
          },
          {
            from: LOOKS_UP,
            to: 20,
            at: [4.15, 7.55],
            rest: 'chair-s1',
            look: [1.8, 6.4],
            crumbs: 1,
            chews: true,
            expression: 'cheeky',
          },
        ],
      },
      stays('cook', [4.85, 7.55], { rest: 'chair-s2', look: 'shopkeeper', expression: 'laughing' }),
      stays('student', [5.55, 7.55], {
        rest: 'chair-s3',
        look: 'caretaker',
        expression: 'laughing',
      }),
    ],
    camera: [
      { t: 0, target: [4.95, 0.68, 6.75], azimuth: -90, pitch: 14, distance: 3.7, fov: 36 },
      { t: L + 3.6, target: [4.85, 0.74, 6.85], azimuth: -92, pitch: 12, distance: 2.8, fov: 36 },
    ],
  },
});
