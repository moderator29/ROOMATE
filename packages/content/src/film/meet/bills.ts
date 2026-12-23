/** Bills night: everybody pays in something. Nobody pays in coins. */

import type { DirectedLine, DirectedScene, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
import type { CharacterClip } from '../../clips/authored.js';
import type { Expression } from '../../face/expressions.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;
const ASKS = L + 0.5;
const GAINS = ASKS + 4.5;
const STORIES = GAINS + 1.65;
const ATTENTION = STORIES + 2.8;
const SHARES = ATTENTION + 2.4;
const END = SHARES + 3.1;

/** Where the wide shot's lens is: they answer him by telling us. */
const US: PlanPoint = [4.3, 0.9];

const stands = (
  id: CharacterId,
  at: PlanPoint,
  look: PlanPoint,
  says: readonly [number, number],
  clip: CharacterClip,
  expression: Expression,
): DirectedScene['cast'][number] => ({
  id,
  blocking: [
    { from: 0, to: says[0] - 0.1, at, look, clip: 'listen', expression: 'neutral' },
    { from: says[0] - 0.1, to: says[1], at, look, clip, expression },
    { from: says[1], to: 60, at, look, clip: 'listen', expression: 'happy' },
  ],
});
const sits = (
  id: CharacterId,
  seat: number,
  look: PlanPoint,
  says: number,
  expression: Expression,
): DirectedScene['cast'][number] => ({
  id,
  blocking: [
    { from: 0, to: says - 0.1, at: [4.2, 3.9], rest: 'sofa', seat, look, expression: 'neutral' },
    { from: says - 0.1, to: 60, at: [4.2, 3.9], rest: 'sofa', seat, look, expression },
  ],
});
const line = (who: CharacterId, from: number, seconds: number, text: string): DirectedLine => ({
  who,
  from,
  to: from + seconds,
  text,
  tone: 'say',
});

const PAYER: PlanPoint = [5.75, 2.75];
const BRO: PlanPoint = [2.7, 3.45];
const CAPTAIN: PlanPoint = [5.75, 3.75];

export const BILLS_NIGHT = shot(
  'bills',
  {
    light: 'evening',
    voices: [
      { id: 'F1-24', who: 'billpayer', at: ASKS },
      { id: 'F1-25', who: 'gymbro', at: GAINS },
      { id: 'F1-26', who: 'nightowl', at: STORIES },
      { id: 'F1-27', who: 'freeloader', at: ATTENTION },
      { id: 'F1-28', who: 'boss', at: SHARES },
    ],
    scene: {
      seconds: END,
      hour: 21.5,
      struck: [
        'tv',
        'tv-stand',
        'coffee-table',
        'books-coffee',
        'mug-coffee',
        'bowl-coffee',
        'pouf-blue-living',
        'dumbbell-living',
        'slippers-living',
        'chair-1',
        'chair-3',
      ],
      cast: [
        {
          id: 'billpayer',
          blocking: [
            {
              from: 0,
              to: ASKS + 3.9,
              at: PAYER,
              look: [4.9, 0.9],
              clip: 'talk',
              held: 'log',
              expression: 'deadpan',
            },
            {
              from: ASKS + 3.9,
              to: 60,
              at: PAYER,
              look: [4.4, 1.6],
              clip: 'listen',
              held: 'log',
              expression: 'suspicious',
            },
          ],
        },
        stands('gymbro', BRO, [3.1, 1], [GAINS, STORIES], 'pose-flex', 'proud'),
        sits('nightowl', 1, US, STORIES, 'cheeky'),
        sits('freeloader', 0, [3.9, 0.9], ATTENTION, 'side-eye'),
        stands('boss', CAPTAIN, [4.9, 1], [SHARES, END], 'talk', 'wink'),
      ],
      camera: [
        { t: 0, target: [4.3, 0.72, 3.4], azimuth: 184, pitch: 13, distance: 3, fov: 42 },
        {
          t: ASKS + 1.4,
          target: [4.4, 0.74, 3.3],
          azimuth: 184,
          pitch: 13,
          distance: 2.85,
          fov: 42,
        },
        {
          t: ASKS + 1.45,
          target: [PAYER[0], 0.95, PAYER[1]],
          azimuth: 202,
          pitch: 7,
          distance: 1.6,
          fov: 38,
          cut: true,
        },
        {
          t: GAINS - 0.1,
          target: [PAYER[0], 0.97, PAYER[1]],
          azimuth: 204,
          pitch: 7,
          distance: 1.4,
          fov: 38,
        },
        {
          t: GAINS - 0.05,
          target: [BRO[0], 0.9, BRO[1]],
          azimuth: 170,
          pitch: 6,
          distance: 1.8,
          fov: 38,
          cut: true,
        },
        {
          t: STORIES - 0.1,
          target: [BRO[0], 0.9, BRO[1]],
          azimuth: 170,
          pitch: 6,
          distance: 1.7,
          fov: 38,
        },
        /* The two on the sofa together: her stories, then his attention. */
        {
          t: STORIES - 0.05,
          target: [4.2, 0.78, 3.7],
          azimuth: 180,
          pitch: 9,
          distance: 1.85,
          fov: 38,
          cut: true,
        },
        {
          t: SHARES - 0.1,
          target: [4.0, 0.8, 3.7],
          azimuth: 180,
          pitch: 9,
          distance: 1.45,
          fov: 38,
        },
        {
          t: SHARES - 0.05,
          target: [CAPTAIN[0], 0.95, CAPTAIN[1]],
          azimuth: 196,
          pitch: 7,
          distance: 1.35,
          fov: 38,
          cut: true,
        },
        {
          t: END,
          target: [CAPTAIN[0], 0.97, CAPTAIN[1]],
          azimuth: 198,
          pitch: 6,
          distance: 1.15,
          fov: 38,
        },
      ],
    },
  },
  [
    line('billpayer', ASKS, 4.2, 'Bills. Power, water, internet. Who is paying?'),
    line('gymbro', GAINS, 1.4, 'I pay in gains.'),
    line('nightowl', STORIES, 2.6, 'I pay in stories. Very good stories.'),
    line('freeloader', ATTENTION, 2.1, 'I pay attention. Sometimes.'),
    line('boss', SHARES, 2.6, 'Equal shares. Starting tomorrow.'),
  ],
);

/** The Boss settles it. On his own: from here the lens stands where the Bill-Payer stood. */
export const EQUAL_SHARES = shot(
  'shares',
  {
    light: 'evening',
    voices: [{ id: 'F1-28', who: 'boss', at: L + 0.1 }],
    scene: {
      seconds: L + 3.2,
      hour: 21.5,
      struck: ['chair-1', 'chair-3', 'slippers-living'],
      cast: [
        {
          id: 'boss',
          blocking: [
            { from: 0, to: 60, at: CAPTAIN, look: [4.9, 1], clip: 'talk', expression: 'wink' },
          ],
        },
        sits('nightowl', 1, US, 0, 'cheeky'),
        sits('freeloader', 0, [3.9, 0.9], 0, 'side-eye'),
      ],
      camera: [
        {
          t: 0,
          target: [CAPTAIN[0], 0.95, CAPTAIN[1]],
          azimuth: 196,
          pitch: 7,
          distance: 1.6,
          fov: 38,
        },
        {
          t: L + 3.2,
          target: [CAPTAIN[0], 0.97, CAPTAIN[1]],
          azimuth: 198,
          pitch: 6,
          distance: 1.3,
          fov: 38,
        },
      ],
    },
  },
  [line('boss', L + 0.1, 2.6, 'Equal shares. Starting tomorrow.')],
);
