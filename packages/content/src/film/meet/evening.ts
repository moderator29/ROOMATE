/** Home again, with everybody they ate from. */

import type { Blocking, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;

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

/** 15. Through his own front door, onto a room that is already laughing. */
export const ALREADY_LAUGHING = shot('laughing', {
  light: 'evening',
  scene: {
    seconds: L + 4.8,
    hour: 23,
    struck: ['tv', 'tv-stand'],
    doors: [{ objectId: 'door-front', opens: L + 0.2, shuts: 99 }],
    cast: [
      party('gymbro', [4.4, 1.5], 'nightowl', 'pose-flex', 'proud'),
      party('nightowl', [5.4, 1.9], 'gymbro', 'laugh', 'crying-laughing'),
      party('boss', [3.35, 2.1], 'gymbro', 'cheer', 'laughing'),
      party('bosslady', [5.95, 2.75], 'gymbro', 'laugh', 'laughing'),
      party('freeloader', [3.4, 2.95], 'boss', 'dance-groove', 'happy'),
      party('billpayer', [6.6, 2.1], 'nightowl', 'laugh', 'giggle'),
    ],
    camera: [
      { t: 0, target: [3.2, 0.95, 2.65], azimuth: -90, pitch: 2, distance: 3.9, fov: 40 },
      { t: L + 0.6, target: [3.2, 0.95, 2.65], azimuth: -90, pitch: 2, distance: 3.8, fov: 40 },
      { t: L + 4.8, target: [4.3, 0.9, 2.3], azimuth: -86, pitch: 5, distance: 3.3, fov: 40 },
    ],
  },
});

const FINE = L + 0.2;
const IN = FINE + 2.1;
/** 16. The Bill-Payer gives in. */
export const QUICK_HUG = shot(
  'hug',
  {
    light: 'evening',
    voices: [{ id: 'F1-29', who: 'billpayer', at: FINE }],
    scene: {
      seconds: L + 5.2,
      hour: 23.2,
      struck: ['tv', 'tv-stand', 'coffee-table'],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            { from: 0, to: IN, at: [4.0, 2.2], look: 'freeloader', expression: 'embarrassed' },
            {
              from: IN,
              to: 20,
              at: [4.0, 2.2],
              look: 'freeloader',
              clip: 'hug',
              expression: 'happy',
            },
          ],
        },
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: IN - 0.6,
              at: [4.95, 2.25],
              look: 'billpayer',
              crumbs: 1,
              expression: 'pleading',
            },
            {
              from: IN - 0.6,
              to: IN,
              path: [
                [4.95, 2.25],
                [4.56, 2.23],
              ],
              crumbs: 1,
              expression: 'happy',
            },
            {
              from: IN,
              to: 20,
              at: [4.56, 2.23],
              look: 'billpayer',
              clip: 'hug',
              crumbs: 1,
              expression: 'happy',
            },
          ],
        },
        party('boss', [3.35, 1.55], 'billpayer', 'cheer', 'laughing'),
        party('bosslady', [5.25, 1.55], 'freeloader', 'pose-arms-folded', 'happy'),
      ],
      camera: [
        { t: 0, target: [4.35, 0.85, 2.1], azimuth: 14, pitch: 7, distance: 2.7, fov: 38 },
        { t: L + 5.2, target: [4.3, 0.9, 2.15], azimuth: -12, pitch: 6, distance: 2.0, fov: 38 },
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
