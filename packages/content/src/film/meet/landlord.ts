/** Rent day: his knuckles on the door, and what the Boss tells him. */

import { CLOSED_LANDING } from './landing.js';
import type { InteriorDef } from '../../apartment/types.js';
import type { PlanPoint } from '../../comedy/directed.js';
import { DOOR_KNOCK_RAPS, KNOCK_REACH_DEFAULT_M, KNOCK_REACH_M } from '../../clips/knock.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

/** 3B's door on the landing: its middle, and the face of its leaf. */
const DOOR_3B = { x: 12.6, face: 0.16 } as const;
const KNOCKS: PlanPoint = [
  DOOR_3B.x,
  DOOR_3B.face + (KNOCK_REACH_M.landlord ?? KNOCK_REACH_DEFAULT_M) + 0.02,
];
const RAPS = L + 0.04;
/** The door opens for whoever comes near: under another id it stays shut (`visits.ts`). */
const LANDING_SHUT: InteriorDef = {
  ...CLOSED_LANDING,
  objects: CLOSED_LANDING.objects.map((one) =>
    one.id === 'door-3b' ? { ...one, id: 'door-3b-shut' } : one,
  ),
};

/** The Landlord knocks on rent day. Never on any other. */
export const THE_LANDLORD = shot('landlord-knocks', {
  light: 'day',
  interior: LANDING_SHUT,
  ceiling: true,
  sounds: [{ at: RAPS + DOOR_KNOCK_RAPS.soundAt, sound: 'knock' }],
  scene: {
    seconds: L + 4.2,
    hour: 12.2,
    cast: [
      {
        id: 'landlord',
        blocking: [
          { from: 0, to: RAPS, at: KNOCKS, facing: 180, expression: 'deadpan' },
          {
            from: RAPS,
            to: RAPS + 2.05,
            at: KNOCKS,
            facing: 180,
            clip: 'door-knock',
            expression: 'deadpan',
          },
          { from: RAPS + 2.05, to: 20, at: KNOCKS, look: [14.1, 1.0], expression: 'suspicious' },
        ],
      },
    ],
    camera: [
      { t: 0, target: [12.5, 0.9, 0.72], azimuth: 101, pitch: 7, distance: 1.9, fov: 46 },
      { t: L + 4.2, target: [12.5, 0.92, 0.72], azimuth: 99, pitch: 7, distance: 1.65, fov: 46 },
    ],
  },
});

const SAYS = L + 0.3;
const COUNTS = SAYS + 2.2;
/** At each other, less the third of a turn that gives us both faces. */
const BOSS_AT: PlanPoint = [4.1, 2.3];
const LANDLORD_AT: PlanPoint = [5.15, 2.25];
/** The rent is in the post. It has been in the post for three weeks. */
export const IN_THE_POST = shot(
  'post',
  {
    light: 'morning',
    voices: [{ id: 'M-15', who: 'boss', at: SAYS }],
    scene: {
      seconds: L + 5.6,
      hour: 12.3,
      struck: [
        'tv',
        'tv-stand',
        'coffee-table',
        'books-coffee',
        'mug-coffee',
        'bowl-coffee',
        'pouf-blue-living',
        'dumbbell-living',
      ],
      cast: [
        {
          id: 'boss',
          blocking: [
            {
              from: 0,
              to: COUNTS,
              at: BOSS_AT,
              look: [5.1, 3.2],
              clip: 'talk',
              expression: 'nervous',
            },
            {
              from: COUNTS,
              to: 20,
              at: BOSS_AT,
              look: [4.4, 4.2],
              clip: 'caught-freeze',
              expression: 'guilty',
            },
          ],
        },
        {
          id: 'landlord',
          blocking: [
            {
              from: 0,
              to: COUNTS,
              at: LANDLORD_AT,
              look: [4.2, 3.1],
              clip: 'hands-hips',
              expression: 'suspicious',
            },
            /* Out of the Boss's close-up altogether. */
            { from: COUNTS, to: 20, at: [6.6, 3.6], look: [4.2, 3.1], expression: 'suspicious' },
          ],
        },
      ],
      camera: [
        { t: 0, target: [4.65, 0.84, 2.25], azimuth: 5, pitch: 9, distance: 2.6, fov: 38 },
        {
          t: COUNTS - 0.05,
          target: [4.62, 0.86, 2.25],
          azimuth: 4,
          pitch: 9,
          distance: 2.45,
          fov: 38,
        },
        {
          t: COUNTS,
          target: [4.1, 0.96, 2.3],
          azimuth: 8,
          pitch: 7,
          distance: 1.6,
          fov: 36,
          cut: true,
        },
        { t: L + 5.6, target: [4.1, 0.97, 2.3], azimuth: 6, pitch: 7, distance: 1.25, fov: 36 },
      ],
    },
  },
  [{ who: 'boss', from: SAYS, to: SAYS + 2, text: 'The rent is in the post.', tone: 'say' }],
);
