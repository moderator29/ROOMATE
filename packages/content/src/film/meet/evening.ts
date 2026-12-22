/** Home again, with everybody they ate from. */

import type { Blocking, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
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

/** 15. Through his own front door, onto a room that is already laughing. */
export const ALREADY_LAUGHING = shot('laughing', {
  light: 'evening',
  scene: {
    seconds: L + 4.8,
    hour: 23,
    struck: CLEARED,
    doors: [{ objectId: 'door-front', opens: L + 0.2, shuts: 99 }],
    cast: [
      party('gymbro', [5.0, 2.35], [2.0, 2.5], 'pose-flex', 'smug'),
      party('nightowl', [3.95, 1.45], [2.2, 2.4], 'laugh', 'crying-laughing'),
      party('bosslady', [5.75, 1.75], [2.4, 2.4], 'laugh', 'laughing'),
      party('boss', [5.8, 3.0], [2.4, 2.8], 'cheer', 'laughing'),
      party('billpayer', [6.55, 2.35], [2.4, 2.6], 'laugh', 'giggle'),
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
      { t: 0, target: [4.1, 0.66, 2.4], azimuth: -90, pitch: 15, distance: 3.3, fov: 40 },
      { t: L + 0.6, target: [4.1, 0.66, 2.4], azimuth: -90, pitch: 15, distance: 3.2, fov: 40 },
      { t: L + 4.8, target: [4.9, 0.74, 2.35], azimuth: -86, pitch: 14, distance: 2.7, fov: 40 },
    ],
  },
});

const FINE = L + 0.2;
const IN = FINE + 2.1;
const WALKS_IN = IN - 0.9;
/** The lens, for whoever looks into it over a shoulder. */
const LENS: PlanPoint = [3.4, 0.6];
/**
 * 16. The Bill-Payer gives in. A hug leans each head to its own right, so it
 * is seen from the window: his face comes over the shoulder on that side.
 */
export const QUICK_HUG = shot(
  'hug',
  {
    light: 'evening',
    voices: [{ id: 'F1-29', who: 'billpayer', at: FINE }],
    scene: {
      seconds: L + 5.2,
      hour: 23.2,
      struck: CLEARED,
      cast: [
        {
          id: 'billpayer',
          blocking: [
            { from: 0, to: IN, at: [3.9, 2.3], look: 'freeloader', expression: 'embarrassed' },
            {
              from: IN,
              to: 20,
              at: [3.9, 2.3],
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
              to: WALKS_IN,
              at: [5.35, 2.3],
              look: 'billpayer',
              crumbs: 1,
              expression: 'pleading',
            },
            {
              from: WALKS_IN,
              to: IN,
              path: [
                [5.35, 2.3],
                [4.72, 2.3],
              ],
              crumbs: 1,
              expression: 'happy',
            },
            {
              from: IN,
              to: IN + 1,
              at: [4.72, 2.3],
              look: 'billpayer',
              clip: 'hug',
              crumbs: 1,
              expression: 'happy',
            },
            {
              from: IN + 1,
              to: 20,
              at: [4.72, 2.3],
              facing: 270,
              clip: 'hug',
              crumbs: 1,
              expression: 'smug',
            },
          ],
        },
        party('boss', [3.05, 3.05], 'billpayer', 'cheer', 'happy'),
        party('bosslady', [5.75, 2.95], LENS, 'pose-arms-folded', 'side-eye'),
      ],
      camera: [
        { t: 0, target: [4.55, 0.82, 2.4], azimuth: 182, pitch: 11, distance: 1.95, fov: 50 },
        { t: IN, target: [4.35, 0.84, 2.35], azimuth: 196, pitch: 11, distance: 1.95, fov: 46 },
        { t: L + 5.2, target: [4.3, 0.9, 2.3], azimuth: 208, pitch: 10, distance: 1.7, fov: 42 },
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
