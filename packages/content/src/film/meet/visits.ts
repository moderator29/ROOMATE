/**
 * No breakfast at home, so they go round their friends' homes. Three homes,
 * nothing like each other, and the same roommate eats in every one.
 */

import type { InteriorDef } from '../../apartment/types.js';
import type { Blocking, DirectedScene, PlanPoint, SceneProp } from '../../comedy/directed.js';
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
  DOOR_12A.z + DOOR_12A.half + (KNOCK_REACH_M.billpayer ?? KNOCK_REACH_DEFAULT_M) + 0.02,
];
const SHUT = L + 0.04;
/**
 * The landing with its door shut for good: in the game it opens for whoever
 * comes near and is not knocking, and three of them are near.
 */
const LANDING_SHUT: InteriorDef = {
  ...TERN_LANDING_12,
  objects: TERN_LANDING_12.objects.map((one) =>
    one.kind === 'door' && Math.abs(one.x - DOOR_12A.x) < 0.5
      ? { ...one, id: `${one.id}-shut` }
      : one,
  ),
};

/** 9. The knock at 12A, and three behind him who are not with him. */
export const THE_KNOCK = shot('knock', {
  light: 'day',
  interior: LANDING_SHUT,
  ceiling: true,
  sounds: [{ at: SHUT + DOOR_KNOCK_RAPS.soundAt, sound: 'knock', gain: 0.3 }],
  scene: {
    seconds: SHUT + 3.4,
    hour: 11,
    cast: [
      {
        id: 'billpayer',
        blocking: [
          { from: 0, to: SHUT, at: KNOCKS, facing: 180, expression: 'nervous' },
          {
            from: SHUT,
            to: SHUT + 2.05,
            at: KNOCKS,
            facing: 180,
            clip: 'door-knock',
            expression: 'nervous',
          },
          /* Nobody comes. He looks at us, as if we had made him do it. */
          { from: SHUT + 2.05, to: 20, at: KNOCKS, look: [7.5, 0.95], expression: 'nervous' },
        ],
      },
      stays('bosslady', [4.3, 1.7], {
        look: [6.4, 0.9],
        clip: 'pose-arms-folded',
        expression: 'side-eye',
      }),
      stays('freeloader', [4.75, 1.95], { look: [6.4, 0.8], crumbs: 1, expression: 'hungry' }),
      stays('boss', [5.05, 2.65], { look: [7.4, 1.2], expression: 'smug' }),
    ],
    camera: [
      /* Along the wall: his fist on the wood, his face, and the three behind him in the depth. */
      { t: 0, target: [5.9, 0.84, 0.72], azimuth: 101, pitch: 7, distance: 1.85, fov: 46 },
      { t: SHUT + 3.4, target: [5.9, 0.86, 0.72], azimuth: 99, pitch: 7, distance: 1.65, fov: 46 },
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
    struck: [
      'hall-plant',
      'fig',
      'dining-table',
      'dining-chair-west',
      'dining-chair-east',
      'fruit-table',
    ],
    fridge: ['milk', 'eggs', 'leftover-pizza'],
    doors: [{ objectId: 'fridge', opens: 0.1, shuts: 99 }],
    cast: [
      stays('nightowl', [5.2, 2.25], { look: [6.6, 4.4], clip: 'talk', expression: 'neutral' }),
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: 20,
            at: [2.65, 1.75],
            look: [6.2, 4.1],
            clip: 'eat-sandwich',
            crumbs: 1,
            expression: 'love-struck',
          },
        ],
      },
    ],
    camera: [
      { t: 0, target: [3.7, 0.7, 1.95], azimuth: 48, pitch: 14, distance: 3.9, fov: 38 },
      { t: L + 2.9, target: [3.6, 0.74, 1.8], azimuth: 48, pitch: 12, distance: 3.3, fov: 38 },
    ],
  },
});

const GRIND = L + 0.6;
/** 12. Glasshouse: the Tech Bro's fire, and what his guest does in front of it, an armchair on either side. */
export const GLASSHOUSE_FIRE = shot(
  'fire',
  {
    light: 'day',
    interior: GLASSHOUSE,
    voices: [{ id: 'F1-00', who: 'gymbro', at: GRIND }],
    scene: {
      seconds: L + 3.2,
      hour: 13,
      struck: ['coffee-table', 'books-coffee', 'vase-coffee', 'mug-coffee', 'tree-living'],
      cast: [
        {
          id: 'gymbro',
          blocking: [
            {
              from: 0,
              to: GRIND + 1.7,
              at: [2.4, 3.28],
              look: [5.2, 3.7],
              clip: 'pose-flex',
              expression: 'proud',
            },
            {
              from: GRIND + 1.7,
              to: 20,
              at: [2.4, 3.28],
              look: [5.2, 3.7],
              clip: 'pose-flex',
              expression: 'wink',
            },
          ],
        },
        stays('techbro', [2.5, 1.6], { look: 'gymbro', clip: 'listen', expression: 'deadpan' }),
        stays('boss', [1.4, 4.15], {
          rest: 'chair-woven-2',
          look: 'gymbro',
          expression: 'starstruck',
        }),
        stays('billpayer', [1.4, 2.35], {
          rest: 'chair-woven-1',
          look: 'gymbro',
          expression: 'yawn',
        }),
      ],
      camera: [
        { t: 0, target: [2.3, 0.72, 2.8], azimuth: 72, pitch: 12, distance: 3.0, fov: 40 },
        { t: L + 3.2, target: [2.3, 0.78, 2.85], azimuth: 70, pitch: 10, distance: 2.6, fov: 40 },
      ],
    },
  },
  [{ who: 'gymbro', from: GRIND, to: GRIND + 1.7, text: 'Rise and grind!', tone: 'shout' }],
);

const MINE = L + 0.2;
const RISK = MINE + 1.9;
/** What the Freeloader tells: us, not him. */
const TO_US: PlanPoint = [4.2, 3.6];
/** At each other, less the third of a turn that gives us both faces. */
const CHEATS_RIGHT: PlanPoint = [4.0, 2.5];
const CHEATS_LEFT: PlanPoint = [2.95, 2.5];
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
              look: CHEATS_RIGHT,
              clip: 'talk',
              expression: 'suspicious',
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
              look: CHEATS_LEFT,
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
/** He has had four. The banker has counted. */
const HIS_BOWLS: readonly SceneProp[] = [0, 1, 2, 3].map((n) => ({
  id: `his-bowl-${String(n)}`,
  kind: 'empty-bowl',
  at: [4.52, 0.75 + n * 0.034, 7.0],
  turn: n * 47,
}));

/** 14. Number 4: five laughing at a table for six. The sixth is ours, and he is eating. */
export const TABLE_FOR_SIX = shot('six', {
  light: 'evening',
  interior: DUPLEX_GROUND,
  scene: {
    seconds: L + 3.6,
    hour: 22,
    /* Our side of the table left open: a chair and a pot of leaves stood in front of him. */
    struck: ['chair-n1', 'chair-n2', 'vase-table'],
    props: HIS_BOWLS,
    cast: [
      stays('banker', [3.35, 6.7], { look: [4.4, 6.6], clip: 'listen', expression: 'suspicious' }),
      /* The host is on her feet, at the head of her own table. */
      stays('shopkeeper', [6.2, 7.0], {
        look: [4.6, 6.4],
        clip: 'hands-hips',
        expression: 'laughing',
      }),
      stays('caretaker', [5.55, 6.05], {
        rest: 'chair-n3',
        look: 'freeloader',
        expression: 'happy',
      }),
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: LOOKS_UP,
            at: [4.15, 7.55],
            rest: 'chair-s1',
            look: [4.3, 6.7],
            crumbs: 1,
            chews: true,
            expression: 'happy',
          },
          {
            from: LOOKS_UP,
            to: 20,
            at: [4.15, 7.55],
            rest: 'chair-s1',
            look: [4.3, 4.6],
            crumbs: 1,
            chews: true,
            expression: 'cheeky',
          },
        ],
      },
      stays('cook', [4.85, 7.55], { rest: 'chair-s2', look: [4.4, 6], expression: 'giggle' }),
      stays('student', [5.55, 7.55], {
        rest: 'chair-s3',
        look: [4.7, 6],
        expression: 'laughing',
      }),
    ],
    camera: [
      /* From the empty side, so that every face is ours. */
      { t: 0, target: [4.65, 0.8, 7.0], azimuth: -173, pitch: 13, distance: 2.8, fov: 42 },
      { t: L + 3.6, target: [4.4, 0.86, 7.2], azimuth: -176, pitch: 11, distance: 2.35, fov: 42 },
    ],
  },
});
