/**
 * The first and the last flight: from high over the whole city down the Row
 * and through the flat's own window, and back out of it at the end.
 */

import type { StillActor } from '../../../apps/client/src/stills/stillStage.ts';
import type { CharacterId } from '../../../packages/content/src/index.ts';
import { ease, flight, mix, sitting, type ActedShot, type Waypoint } from '../shot.ts';
import { bowlAt, mugAt } from '../table.ts';

/** The middle window of Number 14's third floor, seen from the street. */
const WINDOW = { x: -18.32, y: 10.95, z: 16.65 } as const;
/** The same glass from in the room, over the kitchen's worktop: the room beyond it is +Z. */
const GLASS = { x: 11.3, y: 1.5 } as const;

/** High over the west end, the long avenue ahead: held, then down it to his house. */
const HIGH = { pos: [-214, 72, 24], look: [40, 15, -4], fov: 48 } as const;

/** Rolled before the film cuts in: far lots are bare until the lens has been under way for three seconds. */
const ROLL = 3.6;

const DOWN: readonly Waypoint[] = [
  { t: 0, pos: [-223, 75.5, 24], look: [40, 15, -4], fov: 48 },
  { t: 3.6, ...HIGH },
  { t: 7, pos: [-206, 69, 24], look: [40, 15, -4], fov: 48 },
  { t: 10.2, pos: [-152, 50, 24.5], look: [20, 12, 6], fov: 50 },
  { t: 13, pos: [-90, 27, 25], look: [-4, 9, 15], fov: 52 },
  { t: 15.2, pos: [-48, 15.5, 25.6], look: [-12, 9.6, 16], fov: 52 },
  { t: 16.9, pos: [-23.4, 11.3, 23.4], look: [-17.6, 10.8, 14], fov: 50 },
  { t: 18.2, pos: [WINDOW.x, WINDOW.y, WINDOW.z + 1.1], look: [WINDOW.x, WINDOW.y, 8], fov: 46 },
];

const UP: readonly Waypoint[] = [
  { t: 0, pos: [WINDOW.x, WINDOW.y, WINDOW.z + 1.1], look: [WINDOW.x, WINDOW.y, 8], fov: 46 },
  { t: 1.7, pos: [-22.6, 11.5, 23.4], look: [-17.8, 10.8, 14], fov: 50 },
  { t: 3.8, pos: [-52, 17, 25.6], look: [-12, 9.6, 16], fov: 52 },
  { t: 6.4, pos: [-112, 40, 25], look: [6, 11, 13], fov: 52 },
  { t: 9, pos: [-180, 63, 24.2], look: [32, 14, 1], fov: 50 },
  { t: 11.5, ...HIGH },
];

/** At noon, up out of the Row for the next chapter. */
const OUT: readonly Waypoint[] = [
  { t: 0, pos: [-44, 9, 25.6], look: [-12, 6, 17], fov: 50 },
  { t: 2, pos: [-82, 25, 25], look: [0, 9, 13], fov: 52 },
  { t: 4, pos: [-150, 52, 24.4], look: [26, 13, 4], fov: 50 },
];

/** The street's winter air is milky by day: real darks, and its colours back. */
export const DAY = { curve: '0/0 0.2/0.1 0.5/0.5 0.8/0.86 1/1', saturation: 1.25 } as const;

const DAWN = { ...DAY, saturation: 1.28 } as const;

const STREET = (hour: number): string =>
  `play&at=home-kerb&debug=1&hour=${String(hour)}&weather=bright`;
const FLAT =
  'outside=winter&clear=chair-4,laptop-table,fan-standing,plant-tv,mirror-dining' as const;

const seated = (id: CharacterId, chair: string, facing: number): StillActor => ({
  id,
  x: 0,
  z: 0,
  facing,
  on: { home: 'flat', thing: chair, seat: 0 },
});

const BREAKFAST = [
  bowlAt(6.45, 2.95, 'left-1'),
  bowlAt(7.5, 2.95, 'left-2'),
  bowlAt(6.5, 3.45, 'left-3'),
  mugAt(6.75, 2.92, 'mug-1'),
  mugAt(7.22, 3.0, 'mug-2'),
] as const;

/**
 * Where the flight is near enough for snow to lie on every far lot, and
 * where the film takes it up at its own pace. In between it is played as
 * `descent-hold`, eased up from nearly still.
 */
const SNOW_LIES = 152 / 24;
export const AT_PACE = 215 / 24;
const HOLD_S = 110 / 24;

export const FLIGHTS: readonly ActedShot[] = [
  {
    /* The city held, then let go: made from the flight's own frames, the slow ones by motion between them. */
    id: 'descent-hold',
    stage: 'acted',
    page: 'index.html',
    query: STREET(7.4),
    seconds: HOLD_S,
    grade: DAWN,
    at: (t) => ({
      outdoor: true,
      cam: flight(DOWN, SNOW_LIES + 0.15 * t + (0.85 * t * t) / (2 * HOLD_S)),
      cast: [],
    }),
  },
  {
    id: 'descent',
    stage: 'acted',
    page: 'index.html',
    query: STREET(7.4),
    seconds: 14.6 + ROLL,
    grade: DAWN,
    at: (t) => ({ outdoor: true, cam: flight(DOWN, t), cast: [] }),
  },
  {
    /* Down the cycle lane ahead of whoever is riding home, at his own pace. */
    id: 'bikes',
    stage: 'acted',
    page: 'index.html',
    query: STREET(16.8),
    seconds: 5.4,
    cut: [1, 5.4],
    meet: { x: [-4, 4], z: [21.9, 22.9] },
    at: (t) => {
      const x = -2.5 - 4.17 * t;
      return {
        outdoor: true,
        cam: { pos: [x - 10, 2, 22.7], look: [x + 3, 1, 22.5], fov: 32 },
        cast: [],
      };
    },
  },
  {
    /* In a car's place at the lights, and up at the glass. */
    id: 'towers',
    stage: 'acted',
    page: 'index.html',
    query: STREET(15),
    seconds: 5,
    lead: 4,
    grade: DAY,
    at: (t) => {
      const u = ease(t, -1, 6);
      return {
        outdoor: true,
        cam: {
          pos: [mix(-147, -136, u), mix(2.2, 3.4, u), 26.6],
          look: [mix(-95, -84, u), mix(11, 20, u), mix(20, 17, u)],
          fov: 54,
        },
        cast: [],
      };
    },
  },
  {
    id: 'up-row',
    stage: 'acted',
    page: 'index.html',
    query: STREET(13),
    seconds: 4,
    grade: DAY,
    at: (t) => ({ outdoor: true, cam: flight(OUT, t), cast: [] }),
  },
  {
    /* In through the glass at the pace it was reached with, and round to the table. */
    id: 'flat-in',
    stage: 'acted',
    page: 'stills.html',
    query: `set=flat&hour=7.6&${FLAT}`,
    seconds: 8.4,
    at: (t) => ({
      light: { fill: 1 },
      food: BREAKFAST,
      cam: flight(
        [
          { t: 0, pos: [GLASS.x, GLASS.y, 0.16], look: [10.9, 0.86, 5], fov: 42 },
          { t: 2.6, pos: [10.7, 1.45, 0.9], look: [7.9, 0.72, 3.5], fov: 42 },
          { t: 5.2, pos: [10, 1.4, 1.75], look: [7.4, 0.7, 3.5], fov: 42 },
          { t: 8.4, pos: [9.75, 1.36, 2], look: [7.45, 0.8, 3.7], fov: 40 },
        ],
        t,
      ),
      cast: [
        { ...seated('bosslady', 'chair-1', 0), face: 'frustrated', look: [7.6, 0.6, 3.95] },
        { ...seated('billpayer', 'chair-2', 0), face: 'deadpan', look: [7.6, 0.6, 3.95] },
        { ...seated('gymbro', 'chair-3', 180), face: 'hungry', look: [7.5, 0.7, 3.2] },
        {
          id: 'boss',
          x: 7.75,
          z: 4.45,
          facing: 150,
          clip: 'hands-hips',
          face: t < 5 ? 'suspicious' : 'frustrated',
          look: t < 5 ? [7.5, 0.4, 3.7] : [9.8, 1.3, 2],
        },
      ],
    }),
  },
  {
    /* Away from the table and back out of the same window. */
    id: 'flat-out',
    stage: 'acted',
    page: 'stills.html',
    query: `set=flat&hour=0.2&${FLAT}`,
    seconds: 6.4,
    /* On his face: caught by the question, and then the only answer he has. Then out. */
    at: (t) => {
      const u = ease(t, 3, 6.4);
      const { actor, chair } = sitting(
        { x: 7.66, y: 0, z: 4.07, turn: 152 },
        {
          id: 'freeloader',
          clip: 'seated-listen',
          face: t < 0.5 ? 'happy' : t < 2.5 ? 'nervous' : 'cheeky',
          look: t < 0.5 ? [7, 0.8, 3.2] : [9.3, 1.45, 2.3],
        },
      );
      return {
        light: { fill: 1 },
        food: BREAKFAST,
        cam: {
          pos: [mix(9.3, GLASS.x, u), mix(1.25, GLASS.y, u), mix(2.3, 0.16, u)],
          look: [mix(7.6, 10.9, u), mix(0.72, 0.86, u), mix(3.9, 5, u)],
          fov: 42,
        },
        chair: { ...chair, lit: { power: 22, color: '#ffd9a0', height: 3.6 } },
        cast: [
          actor,
          { ...seated('bosslady', 'chair-1', 0), clip: 'seated-doze', face: 'asleep' },
          { ...seated('billpayer', 'chair-2', 0), clip: 'seated-doze', face: 'asleep' },
          { ...seated('gymbro', 'chair-3', 180), clip: 'seated-doze', face: 'asleep' },
        ],
      };
    },
  },
  {
    id: 'ascent',
    stage: 'acted',
    page: 'index.html',
    query: STREET(0.3),
    seconds: 11.5,
    at: (t) => ({ outdoor: true, cam: flight(UP, t), cast: [] }),
  },
];
