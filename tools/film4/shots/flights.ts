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
/** The same glass from in the room: its middle, and the room beyond it is +Z. */
const GLASS = { x: 5.5, y: 1.45 } as const;

/** High over the west end, the long avenue ahead: held, then down it to his house. */
const HIGH = { pos: [-236, 94, 24], look: [40, 18, 4], fov: 48 } as const;

const DOWN: readonly Waypoint[] = [
  { t: 0, ...HIGH },
  { t: 3.4, pos: [-226, 90, 24], look: [40, 18, 4], fov: 48 },
  { t: 6.6, pos: [-160, 60, 24.5], look: [20, 12, 10], fov: 50 },
  { t: 9.4, pos: [-92, 29, 25], look: [-4, 9, 15], fov: 52 },
  { t: 11.6, pos: [-48, 15.5, 25.6], look: [-12, 9.6, 16], fov: 52 },
  { t: 13.3, pos: [-23.4, 11.3, 23.4], look: [-17.6, 10.8, 14], fov: 50 },
  { t: 14.6, pos: [WINDOW.x, WINDOW.y, WINDOW.z + 1.1], look: [WINDOW.x, WINDOW.y, 8], fov: 46 },
];

const UP: readonly Waypoint[] = [
  { t: 0, pos: [WINDOW.x, WINDOW.y, WINDOW.z + 1.1], look: [WINDOW.x, WINDOW.y, 8], fov: 46 },
  { t: 1.7, pos: [-22.6, 11.5, 23.4], look: [-17.8, 10.8, 14], fov: 50 },
  { t: 3.8, pos: [-52, 17, 25.6], look: [-12, 9.6, 16], fov: 52 },
  { t: 6.4, pos: [-112, 40, 25], look: [6, 11, 13], fov: 52 },
  { t: 9, pos: [-196, 77, 24.2], look: [32, 16, 7], fov: 50 },
  { t: 11.5, ...HIGH },
];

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

export const FLIGHTS: readonly ActedShot[] = [
  {
    id: 'descent',
    stage: 'acted',
    page: 'index.html',
    query: STREET(9),
    seconds: 14.6,
    at: (t) => ({ outdoor: true, cam: flight(DOWN, t), cast: [] }),
  },
  {
    /* In through the glass at the pace it was reached with, and round to the table. */
    id: 'flat-in',
    stage: 'acted',
    page: 'stills.html',
    query: `set=flat&hour=9&${FLAT}`,
    seconds: 8.4,
    at: (t) => ({
      light: { fill: 1 },
      food: BREAKFAST,
      cam: flight(
        [
          { t: 0, pos: [GLASS.x, GLASS.y, 0.16], look: [GLASS.x, GLASS.y, 8], fov: 46 },
          { t: 2.4, pos: [5.55, 1.5, 0.8], look: [6.4, 1.1, 6], fov: 48 },
          { t: 5, pos: [5.5, 1.5, 1.2], look: [7.4, 0.95, 4.2], fov: 48 },
          { t: 8.4, pos: [5.75, 1.42, 1.55], look: [7.8, 0.95, 4.2], fov: 44 },
        ],
        t,
      ),
      cast: [
        { ...seated('bosslady', 'chair-1', 0), face: 'frustrated', look: [7.6, 0.6, 3.95] },
        { ...seated('billpayer', 'chair-2', 0), face: 'deadpan', look: [7.6, 0.6, 3.95] },
        { ...seated('gymbro', 'chair-3', 180), face: 'hungry', look: [6.5, 0.8, 3.4] },
        {
          id: 'boss',
          x: 8.5,
          z: 4.3,
          facing: -105,
          clip: 'hands-hips',
          face: t < 5 ? 'suspicious' : 'frustrated',
          look: t < 5 ? [7.6, 0.3, 3.95] : [5.9, 1.3, 1.6],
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
    seconds: 4.4,
    at: (t) => {
      const u = ease(t, -1.4, 4.4);
      const { actor, chair } = sitting(
        { x: 7.66, y: 0, z: 4.07, turn: 152 },
        { id: 'freeloader', clip: 'seated-doze', face: 'asleep' },
      );
      return {
        light: { fill: 1 },
        food: BREAKFAST,
        cam: {
          pos: [mix(6.1, GLASS.x, u), mix(1.45, GLASS.y, u), mix(2, 0.16, u)],
          look: [mix(7.6, GLASS.x, u), mix(0.9, GLASS.y, u), mix(4.2, 8, u)],
          fov: 46,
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
