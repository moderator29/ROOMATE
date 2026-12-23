/**
 * The breakfast table, in the morning and in the dead of night: the film's
 * first two shots and its last two. The staging agrees with the game's own
 * opening (`comedy/breakfast.ts`), seen from the chair nobody is in.
 */

import type { InteriorObjectDef } from '../../apartment/types.js';
import type { CharacterId } from '../../characters.js';
import type { DirectedScene, PlanPoint, SceneProp } from '../../comedy/directed.js';
import type { Expression } from '../../face/expressions.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;
/** The table in Flat 3B: its middle, and its top. */
const TABLE = { x: 7, z: 3.2, top: 0.75 } as const;
const MIDDLE: PlanPoint = [TABLE.x, TABLE.z];
const at = (x: number, z: number): PlanPoint => [TABLE.x + x, TABLE.z + z];

/** What stands on the table by day, and what a body would have to stand in. */
const CLEARED = ['laptop-table', 'mug-table', 'fan-standing', 'chair-1', 'chair-2'];
const EVERY_CHAIR = [...CLEARED, 'chair-3', 'chair-4'];

/** The name on the box. It is the one looking. */
const YOU = 'You';

const WRECK: readonly SceneProp[] = [
  { id: 'bowl', kind: 'empty-bowl', at: [TABLE.x + 0.36, TABLE.top, TABLE.z + 0.1], turn: 0 },
  {
    id: 'box',
    kind: 'cereal-box',
    at: [TABLE.x - 0.1, TABLE.top, TABLE.z + 0.06],
    turn: -9,
    label: YOU,
  },
  { id: 'crumbs', kind: 'cereal-crumbs', at: [TABLE.x, TABLE.top, TABLE.z], turn: 0 },
];

/** The lens, as somebody in the fifth chair would see the table. */
const FIFTH: PlanPoint = at(0, 1.6);

const chair = (id: string, x: number, z: number, rotation: number): InteriorObjectDef => ({
  id,
  kind: 'chair',
  room: 'living',
  x,
  z,
  width: 0.45,
  depth: 0.45,
  height: 0.9,
  rotation,
  solid: true,
});

const STOPS = L + 1.5;
const TURNS = L + 1.05;

/** 1. Out of the fifth chair: they were waiting for us, and one stops chewing. */
export const MORNING_TABLE = shot('morning', {
  light: 'breakfast',
  sounds: [{ at: L, sound: 'freeloader-munch', gain: 0.8 }],
  scene: {
    seconds: L + 3.2,
    hour: 9.5,
    struck: ['laptop-table', 'mug-table', 'fan-standing', 'chair-3', 'chair-4'],
    props: WRECK,
    cast: [
      {
        id: 'boss',
        blocking: [
          {
            from: 0,
            to: TURNS,
            at: at(-1.22, -0.02),
            look: MIDDLE,
            clip: 'pose-arms-folded',
            expression: 'suspicious',
          },
          {
            from: TURNS,
            to: 9,
            at: at(-1.22, -0.02),
            look: at(0.2, 0.9),
            clip: 'pose-arms-folded',
            expression: 'suspicious',
          },
        ],
      },
      {
        id: 'billpayer',
        blocking: [
          {
            from: 0,
            to: TURNS + 0.25,
            at: at(-0.6, -0.7),
            rest: 'chair-1',
            look: MIDDLE,
            expression: 'sad',
          },
          {
            from: TURNS + 0.25,
            to: 9,
            at: at(-0.6, -0.7),
            rest: 'chair-1',
            look: FIFTH,
            expression: 'deadpan',
          },
        ],
      },
      {
        id: 'bosslady',
        blocking: [
          {
            from: 0,
            to: TURNS - 0.25,
            at: at(0.6, -0.7),
            rest: 'chair-2',
            look: at(1.1, -0.2),
            expression: 'suspicious',
          },
          {
            from: TURNS - 0.25,
            to: 9,
            at: at(0.6, -0.7),
            rest: 'chair-2',
            look: FIFTH,
            expression: 'suspicious',
          },
        ],
      },
      {
        id: 'freeloader',
        blocking: [
          {
            from: 0,
            to: STOPS,
            at: at(1.27, -0.22),
            look: at(0.3, 0.5),
            chews: true,
            crumbs: 1,
            expression: 'happy',
          },
          { from: STOPS, to: 9, at: at(1.27, -0.22), look: FIFTH, crumbs: 1, expression: 'gasp' },
        ],
      },
    ],
    camera: [
      {
        t: 0,
        target: [TABLE.x, 0.84, TABLE.z - 0.2],
        azimuth: 4,
        pitch: 15,
        distance: 2.6,
        fov: 42,
      },
      {
        t: L + 3.2,
        target: [TABLE.x, 0.86, TABLE.z - 0.2],
        azimuth: 0,
        pitch: 13,
        distance: 2.5,
        fov: 42,
      },
    ],
  },
});

/** 2. The box, and whose name is on it. Her eyes come up over the top. */
export const THE_BOX = shot('box', {
  light: 'breakfast',
  scene: {
    seconds: L + 2.8,
    hour: 9.5,
    struck: EVERY_CHAIR,
    props: WRECK,
    cast: [
      {
        id: 'bosslady',
        blocking: [
          {
            from: 0,
            to: L + 1.1,
            at: at(0.05, -0.85),
            look: at(-0.16, 0.06),
            clip: 'hands-hips',
            expression: 'suspicious',
          },
          {
            from: L + 1.1,
            to: 9,
            at: at(0.05, -0.85),
            look: FIFTH,
            clip: 'hands-hips',
            expression: 'side-eye',
          },
        ],
      },
    ],
    camera: [
      {
        t: 0,
        target: [TABLE.x - 0.06, 0.95, TABLE.z + 0.06],
        azimuth: -10,
        pitch: 14,
        distance: 1.35,
        fov: 32,
      },
      {
        t: L + 2.8,
        target: [TABLE.x - 0.08, 0.95, TABLE.z + 0.06],
        azimuth: -5,
        pitch: 14,
        distance: 0.98,
        fov: 32,
      },
    ],
  },
});

/** The red school chair The World's film carries home the night before. */
const FIFTH_CHAIR = { at: [TABLE.x, 0, TABLE.z + 0.98], turn: 180 } as const;
const NEW_BOX: SceneProp = {
  id: 'new-box',
  kind: 'cereal-box',
  at: [TABLE.x + 0.04, TABLE.top, TABLE.z + 0.16],
  turn: -6,
  standing: true,
  label: YOU,
};
const FIFTH_BOWL: SceneProp = {
  id: 'fifth-bowl',
  kind: 'empty-bowl',
  at: [TABLE.x - 0.24, TABLE.top, TABLE.z + 0.28],
  turn: 20,
};

/** When the four of them stop laughing and look at it. */
const THEY_LOOK = L + 3.6;
const sits = (
  id: CharacterId,
  rest: string,
  where: PlanPoint,
  laughsWith: CharacterId,
  expression: Expression,
): DirectedScene['cast'][number] => ({
  id,
  blocking: [
    { from: 0, to: THEY_LOOK, at: where, rest, look: laughsWith, expression },
    { from: THEY_LOOK, to: 20, at: where, rest, look: at(-1.05, 0), expression: 'happy' },
  ],
});

/*
 * For the five chairs the table is seen along its length from the living
 * room: from its long side the lens would stand in the corridor, and the wall
 * between comes and goes.
 */
const HEAD_CHAIR = { at: [TABLE.x - 1.05, 0, TABLE.z], turn: 72 } as const;
const HEAD: PlanPoint = at(-1.05, 0);
/** 17. Four of the five chairs are taken. The lens comes in behind the fifth. */
export const FIVE_CHAIRS = shot('chairs', {
  light: 'evening',
  ceiling: true,
  redChair: HEAD_CHAIR,
  /* They look, and half a second later so does the light. */
  spot: { at: HEAD, from: THEY_LOOK + 0.9, to: THEY_LOOK + 2.1, intensity: 26 },
  scene: {
    seconds: L + 7.4,
    hour: 23.5,
    struck: [...EVERY_CHAIR, 'dumbbell-living', 'pouf-blue-living'],
    dressing: [
      /* The two sides fan open to the head of the table, so that no face hides another. */
      chair('seat-1', TABLE.x - 0.4, TABLE.z - 0.85, 325),
      chair('seat-2', TABLE.x + 0.6, TABLE.z - 0.7, 315),
      chair('seat-3', TABLE.x + 1.05, TABLE.z, 270),
      chair('seat-4', TABLE.x + 0.4, TABLE.z + 0.75, 215),
    ],
    props: [
      { ...NEW_BOX, at: [TABLE.x - 0.4, TABLE.top, TABLE.z - 0.1], turn: -98 },
      { ...FIFTH_BOWL, at: [TABLE.x - 0.46, TABLE.top, TABLE.z + 0.2] },
      {
        id: 'bowl-1',
        kind: 'empty-bowl',
        at: [TABLE.x - 0.1, TABLE.top, TABLE.z - 0.28],
        turn: 40,
      },
      {
        id: 'bowl-2',
        kind: 'empty-bowl',
        at: [TABLE.x + 0.42, TABLE.top, TABLE.z - 0.26],
        turn: 110,
      },
      {
        id: 'bowl-3',
        kind: 'empty-bowl',
        at: [TABLE.x + 0.54, TABLE.top, TABLE.z + 0.04],
        turn: 200,
      },
      {
        id: 'bowl-4',
        kind: 'empty-bowl',
        at: [TABLE.x + 0.4, TABLE.top, TABLE.z + 0.28],
        turn: 300,
      },
    ],
    cast: [
      sits('billpayer', 'seat-1', at(-0.4, -0.85), 'boss', 'happy'),
      sits('bosslady', 'seat-2', at(0.6, -0.7), 'freeloader', 'giggle'),
      sits('boss', 'seat-3', at(1.05, 0), 'bosslady', 'happy'),
      sits('freeloader', 'seat-4', at(0.4, 0.75), 'billpayer', 'happy'),
    ],
    camera: [
      {
        t: 0,
        target: [TABLE.x - 0.05, 0.62, TABLE.z],
        azimuth: -76,
        pitch: 19,
        distance: 3.35,
        fov: 40,
      },
      {
        t: L + 1,
        target: [TABLE.x - 0.05, 0.62, TABLE.z],
        azimuth: -76.5,
        pitch: 19,
        distance: 3.3,
        fov: 40,
      },
      {
        t: L + 7.4,
        target: [TABLE.x - 0.25, 0.56, TABLE.z],
        azimuth: -80,
        pitch: 16,
        distance: 2.75,
        fov: 40,
      },
    ],
  },
});

const RISES = L + 1.2;
/** 18. Shot 2 again, in the dark. */
export const DO_NOT_TOUCH = shot(
  'untouched',
  {
    light: 'night',
    redChair: FIFTH_CHAIR,
    voices: [
      { id: 'A01', who: 'freeloader', at: L + 2 },
      /* From the dark behind us: he is not in the picture. */
      { id: 'A11', who: 'billpayer', at: L + 6.5 },
    ],
    scene: {
      seconds: L + 9.2,
      hour: 3,
      struck: EVERY_CHAIR,
      dressing: [],
      props: [{ ...NEW_BOX, label: 'Do not touch' }, FIFTH_BOWL],
      doors: [{ objectId: 'fridge', opens: 0, shuts: 99 }],
      cast: [
        {
          id: 'freeloader',
          blocking: [
            { from: 0, to: RISES, path: [at(1.5, -0.8), at(0.1, -0.8)], expression: 'scheming' },
            {
              from: RISES,
              to: L + 2,
              at: at(0.1, -0.8),
              look: at(0.2, 0.12),
              expression: 'love-struck',
            },
            { from: L + 2, to: L + 5.8, at: at(0.1, -0.8), look: FIFTH, expression: 'cheeky' },
            {
              from: L + 5.8,
              to: 20,
              at: at(0.1, -0.8),
              look: FIFTH,
              clip: 'caught-freeze',
              expression: 'guilty',
            },
          ],
        },
      ],
      camera: [
        /* High enough that his mouth clears the box he is hiding behind. */
        {
          t: 0,
          target: [TABLE.x + 0.06, 0.93, TABLE.z - 0.1],
          azimuth: -9,
          pitch: 18,
          distance: 1.85,
          fov: 34,
        },
        {
          t: L + 9.2,
          target: [TABLE.x + 0.08, 0.95, TABLE.z - 0.1],
          azimuth: -4,
          pitch: 17,
          distance: 1.55,
          fov: 34,
        },
      ],
    },
  },
  [
    {
      who: 'freeloader',
      from: L + 2,
      to: L + 5.8,
      text: 'It says "do not touch". Not "do not eat".',
      tone: 'whisper',
    },
    {
      who: 'billpayer',
      from: L + 6.5,
      to: L + 9.1,
      text: 'Fridge lock. Ordering it now.',
      tone: 'say',
    },
  ],
);
