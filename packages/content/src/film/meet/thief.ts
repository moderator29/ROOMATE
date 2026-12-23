/** Exhibit A. Nineteen minutes past three, the fridge, and whose food it was. */

import type { DirectedLine, PlanPoint } from '../../comedy/directed.js';
import type { CharacterId } from '../../characters.js';
import { LEAD_S, shot } from './shot.js';

const L = LEAD_S;
/** The Bill-Payer reads the exhibit out; then the light goes on. */
const CAUGHT = L + 3.3;
const TESTING = CAUGHT + 2.6;
const AT_THREE = TESTING + 3.15;
const HOURS = AT_THREE + 1.5;
const SAUCE = HOURS + 2.75;
const END = SAUCE + 2.9;

const THIEF: PlanPoint = [8.95, 1.85];
const OWNER: PlanPoint = [10.05, 1.9];
/** At each other, less the third of a turn that gives us both faces. */
const THIEF_CHEATS: PlanPoint = [9.7, 3.0];
const OWNER_CHEATS: PlanPoint = [9.3, 3.0];

const line = (who: CharacterId, from: number, seconds: number, text: string): DirectedLine => ({
  who,
  from,
  to: from + seconds,
  text,
  tone: 'say',
});

export const EXHIBIT_A = shot(
  'thief',
  {
    light: 'thief',
    voices: [
      { id: 'A02', who: 'gymbro', at: CAUGHT },
      { id: 'A03', who: 'freeloader', at: TESTING },
      { id: 'A04', who: 'gymbro', at: AT_THREE },
      { id: 'A05', who: 'freeloader', at: HOURS },
      { id: 'A06', who: 'gymbro', at: SAUCE },
    ],
    pricks: { who: 'freeloader', at: [CAUGHT - 0.5, AT_THREE] },
    scene: {
      seconds: END,
      hour: 3.3,
      struck: [
        'island',
        'bowl-island',
        'mug-island',
        'stool-island-1',
        'stool-island-2',
        'plant-corner',
        'plant-tv',
      ],
      fridge: ['milk', 'eggs', 'leftover-pizza'],
      doors: [{ objectId: 'fridge', opens: 0, shuts: 99 }],
      cast: [
        {
          id: 'freeloader',
          blocking: [
            {
              from: 0,
              to: CAUGHT - 0.35,
              at: THIEF,
              look: [9.1, 3.4],
              chews: true,
              crumbs: 1,
              sauce: 0.35,
              expression: 'happy',
            },
            {
              from: CAUGHT - 0.35,
              to: TESTING - 0.15,
              at: THIEF,
              look: THIEF_CHEATS,
              clip: 'caught-freeze',
              crumbs: 1,
              sauce: 0.35,
              expression: 'guilty',
            },
            {
              from: TESTING - 0.15,
              to: AT_THREE,
              at: THIEF,
              look: THIEF_CHEATS,
              clip: 'talk',
              crumbs: 1,
              sauce: 0.35,
              expression: 'neutral',
            },
            {
              from: AT_THREE,
              to: SAUCE,
              at: THIEF,
              look: [9.2, 3.4],
              clip: 'shrug',
              crumbs: 1,
              sauce: 0.35,
              expression: 'side-eye',
            },
            {
              from: SAUCE,
              to: 60,
              at: THIEF,
              look: THIEF_CHEATS,
              crumbs: 1,
              sauce: 0.35,
              chews: true,
              expression: 'guilty',
            },
          ],
        },
        {
          id: 'gymbro',
          blocking: [
            /* Out of the picture until he is heard. */
            { from: 0, to: CAUGHT - 1.1, at: [11.0, 3.9], look: THIEF, expression: 'suspicious' },
            {
              from: CAUGHT - 1.1,
              to: CAUGHT - 0.1,
              path: [[11.0, 3.9], [10.7, 2.7], OWNER],
              expression: 'suspicious',
            },
            {
              from: CAUGHT - 0.1,
              to: SAUCE,
              at: OWNER,
              look: OWNER_CHEATS,
              clip: 'hands-hips',
              expression: 'suspicious',
            },
            {
              from: SAUCE,
              to: 60,
              at: OWNER,
              look: OWNER_CHEATS,
              clip: 'talk',
              expression: 'deadpan',
            },
          ],
        },
      ],
      camera: [
        { t: 0, target: [8.95, 0.78, 1.7], azimuth: 14, pitch: 9, distance: 2.5, fov: 38 },
        {
          t: CAUGHT - 0.4,
          target: [8.95, 0.9, 1.8],
          azimuth: 10,
          pitch: 7,
          distance: 1.45,
          fov: 38,
        },
        {
          t: CAUGHT - 0.35,
          target: [9.5, 0.84, 1.85],
          azimuth: 4,
          pitch: 9,
          distance: 2.45,
          fov: 38,
          cut: true,
        },
        {
          t: TESTING - 0.2,
          target: [9.5, 0.85, 1.85],
          azimuth: 3,
          pitch: 9,
          distance: 2.35,
          fov: 38,
        },
        {
          t: TESTING - 0.15,
          target: [8.95, 0.93, 1.85],
          azimuth: 14,
          pitch: 7,
          distance: 1.5,
          fov: 36,
          cut: true,
        },
        {
          t: AT_THREE - 0.1,
          target: [8.95, 0.94, 1.85],
          azimuth: 12,
          pitch: 7,
          distance: 1.35,
          fov: 36,
        },
        {
          t: AT_THREE - 0.05,
          target: [10.05, 0.94, 1.9],
          azimuth: -12,
          pitch: 6,
          distance: 1.5,
          fov: 36,
          cut: true,
        },
        {
          t: HOURS - 0.1,
          target: [10.05, 0.95, 1.9],
          azimuth: -12,
          pitch: 6,
          distance: 1.35,
          fov: 36,
        },
        {
          t: HOURS - 0.05,
          target: [8.95, 0.94, 1.85],
          azimuth: 12,
          pitch: 7,
          distance: 1.45,
          fov: 36,
          cut: true,
        },
        {
          t: SAUCE - 0.1,
          target: [8.95, 0.95, 1.85],
          azimuth: 10,
          pitch: 7,
          distance: 1.25,
          fov: 36,
        },
        {
          t: SAUCE - 0.05,
          target: [9.5, 0.84, 1.85],
          azimuth: 2,
          pitch: 9,
          distance: 2.4,
          fov: 38,
          cut: true,
        },
        { t: END, target: [9.35, 0.88, 1.85], azimuth: 4, pitch: 8, distance: 1.95, fov: 38 },
      ],
    },
  },
  [
    line('gymbro', CAUGHT, 2.4, 'That was mine. It had my name on it.'),
    line('freeloader', TESTING, 3, 'I am only testing your food. Safety first.'),
    line('gymbro', AT_THREE, 1.4, 'At 3am?'),
    line('freeloader', HOURS, 2.6, "Food poisoning doesn't respect office hours."),
    line('gymbro', SAUCE, 2.1, 'You have sauce all over your face.'),
  ],
);
