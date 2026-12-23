/** What a lamp costs: laundry day, everybody hiding, and the neighbour who keeps spares. */

import type { InteriorObjectDef } from '../../apartment/types.js';
import type { CharacterId } from '../../characters.js';
import type { DirectedLine, PlanPoint } from '../../comedy/directed.js';
import { FLAT_3C } from '../../homes/number-14-3c.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;
const line = (who: CharacterId, from: number, seconds: number, text: string): DirectedLine => ({
  who,
  from,
  to: from + seconds,
  text,
  tone: 'say',
});

/** In the middle of the living room, where he has the space for it. */
const WASHER: PlanPoint = [5.3, 1.75];
const SQUATS: PlanPoint = [4.2, 1.7];
const SOCK = L + 0.3;
const LEGS = SOCK + 3;
const CRASH = LEGS + 2.3;
const LAMP = CRASH + 0.95;
/** A warm sock, a squat, and a noise from the living room. */
export const LAUNDRY_DAY = shot(
  'laundry',
  {
    light: 'morning',
    voices: [
      { id: 'F1-40', who: 'billpayer', at: SOCK },
      { id: 'F1-43', who: 'gymbro', at: LEGS },
      { id: 'F1-44', who: 'billpayer', at: LAMP },
    ],
    scene: {
      seconds: LAMP + 1.7,
      hour: 9,
      struck: [
        'tv',
        'tv-stand',
        'coffee-table',
        'books-coffee',
        'mug-coffee',
        'bowl-coffee',
        'dumbbell-living',
        'pouf-blue-living',
        'lamp-floor',
      ],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: CRASH,
              at: WASHER,
              facing: 10,
              clip: 'sock-sniff',
              held: 'sock',
              expression: 'suspicious',
            },
            { from: CRASH, to: 60, at: WASHER, facing: 350, expression: 'deadpan' },
          ],
        },
        {
          id: 'gymbro',
          blocking: [
            {
              from: 0,
              to: CRASH,
              at: SQUATS,
              facing: 12,
              clip: 'basket-squat',
              expression: 'happy',
            },
            {
              from: CRASH,
              to: 60,
              at: SQUATS,
              facing: 10,
              clip: 'caught-freeze',
              expression: 'surprised',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [4.75, 0.82, 1.7], azimuth: 8, pitch: 10, distance: 2.1, fov: 40 },
        { t: LEGS - 0.1, target: [4.75, 0.84, 1.7], azimuth: 8, pitch: 10, distance: 1.9, fov: 40 },
        {
          t: LEGS - 0.05,
          target: [4.3, 0.74, 1.7],
          azimuth: 6,
          pitch: 9,
          distance: 2.1,
          fov: 40,
          cut: true,
        },
        {
          t: CRASH + 0.7,
          target: [4.4, 0.76, 1.7],
          azimuth: 6,
          pitch: 9,
          distance: 2.05,
          fov: 40,
        },
        {
          t: CRASH + 0.75,
          target: [5.3, 0.96, 1.75],
          azimuth: 2,
          pitch: 7,
          distance: 1.45,
          fov: 38,
          cut: true,
        },
        { t: LAMP + 1.7, target: [5.3, 0.98, 1.75], azimuth: 0, pitch: 7, distance: 1.25, fov: 38 },
      ],
    },
  },
  [
    line('billpayer', SOCK, 2.8, 'Whose sock is this? Why is it warm?'),
    line('gymbro', LEGS, 2.1, 'Laundry day is leg day!'),
    line('billpayer', LAMP, 1.2, 'That was the lamp.'),
  ],
);

const HISS = L + 0.2;
const HIDDEN = HISS + 2.1;
const FAN: InteriorObjectDef = {
  id: 'fan-hide',
  kind: 'standing-fan',
  room: 'living',
  x: 5.3,
  z: 2.0,
  width: 0.42,
  depth: 0.42,
  height: 1.25,
  rotation: 0,
  solid: true,
};
/** Four raccoons, no hiding places. */
export const EVERYBODY_HIDE = shot(
  'hide',
  {
    light: 'morning',
    voices: [{ id: 'F1-45', who: 'boss', at: HISS }],
    scene: {
      seconds: HIDDEN + 3,
      hour: 12.2,
      struck: [
        'tv',
        'tv-stand',
        'coffee-table',
        'books-coffee',
        'mug-coffee',
        'bowl-coffee',
        'dumbbell-living',
        'pouf-blue-living',
        'fan-standing',
        'chair-1',
        'plant-tv',
      ],
      dressing: [FAN],
      cast: [
        {
          id: 'boss',
          blocking: [
            {
              from: 0,
              to: HIDDEN,
              at: [3.3, 1.7],
              look: [3.6, 3.4],
              clip: 'talk',
              expression: 'nervous',
            },
            {
              from: HIDDEN,
              to: 60,
              at: [3.3, 1.7],
              facing: 20,
              clip: 'crouch-hide',
              expression: 'embarrassed',
            },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: HIDDEN + 1.7,
              at: [4.3, 1.55],
              facing: 5,
              clip: 'crouch-hide',
              crumbs: 1,
              expression: 'guilty',
            },
            {
              from: HIDDEN + 1.7,
              to: 60,
              at: [4.3, 1.55],
              facing: 5,
              clip: 'crouch-hide',
              crumbs: 1,
              chews: true,
              expression: 'happy',
            },
          ],
        },
        {
          id: 'gymbro',
          blocking: [
            {
              from: 0,
              to: 60,
              at: [5.3, 1.4],
              facing: 0,
              clip: 'hide-behind-back',
              expression: 'smug',
            },
          ],
        },
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: 60,
              at: [6.2, 1.6],
              look: [5.6, 3.6],
              clip: 'listen',
              held: 'log',
              expression: 'deadpan',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [3.3, 0.94, 1.7], azimuth: 6, pitch: 7, distance: 1.6, fov: 38 },
        {
          t: HIDDEN - 0.05,
          target: [3.3, 0.96, 1.7],
          azimuth: 6,
          pitch: 7,
          distance: 1.35,
          fov: 38,
        },
        {
          t: HIDDEN,
          target: [4.75, 0.64, 1.7],
          azimuth: 2,
          pitch: 10,
          distance: 3.2,
          fov: 42,
          cut: true,
        },
        { t: HIDDEN + 3, target: [4.75, 0.66, 1.7], azimuth: 0, pitch: 10, distance: 2.9, fov: 42 },
      ],
    },
  },
  [line('boss', HISS, 2, 'Landlord! Everybody hide!')],
);

const ASKS = L + 0.2;
const SPARES = ASKS + 3.4;
/** 3C, and why she has four spare lamps on the sideboard. */
export const SPARE_LAMPS = shot(
  'lamps',
  {
    light: 'day',
    interior: FLAT_3C,
    voices: [
      { id: 'F1-51', who: 'billpayer', at: ASKS },
      { id: 'F1-53', who: 'nurse', at: SPARES },
    ],
    scene: {
      seconds: SPARES + 3.5,
      hour: 12.6,
      struck: ['side-table', 'mug-tea', 'books-tea'],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: SPARES - 0.1,
              at: [1.15, 4.6],
              look: [2.6, 3.95],
              clip: 'talk',
              expression: 'embarrassed',
            },
            {
              from: SPARES - 0.1,
              to: 60,
              at: [1.15, 4.6],
              look: [2.6, 3.95],
              clip: 'listen',
              expression: 'deadpan',
            },
          ],
        },
        {
          id: 'nurse',
          blocking: [
            {
              from: 0,
              to: SPARES - 0.1,
              at: [1.15, 3.65],
              look: [2.6, 4.25],
              clip: 'pose-arms-folded',
              expression: 'side-eye',
            },
            {
              from: SPARES - 0.1,
              to: 60,
              at: [1.15, 3.65],
              look: [2.6, 4.25],
              clip: 'talk',
              expression: 'happy',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [1.0, 0.84, 4.15], azimuth: 84, pitch: 10, distance: 2.5, fov: 40 },
        {
          t: SPARES + 3.5,
          target: [1.0, 0.86, 4.1],
          azimuth: 82,
          pitch: 9,
          distance: 2.05,
          fov: 40,
        },
      ],
    },
  },
  [
    line('billpayer', ASKS, 3.2, 'Hi. Sorry. Could we borrow a lamp?'),
    line('nurse', SPARES, 3, 'I keep spares now. Just for you.'),
  ],
);
