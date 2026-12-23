/**
 * What hangs from the ceiling of each public room and lies on its floor, and
 * how high that ceiling is (`interior/dress.ts`). The camera flies inside the
 * room, close behind him: away from the walls nothing hangs under
 * `HANGS_CLEAR_M` (`rooms.solid.test.ts`).
 */

import { rows, type RoomDressDef } from '../interior/dress.js';
import { INTERIOR_KIT } from '../interior/kit.js';
import { KEYTURN_SHOWROOM, SHORT_LEASE_SHOWROOM } from '../commerce/dealerships.js';
import { FORKYARD } from '../commerce/forkyard.js';
import { OVERNIGHT_LOBBY_INTERIOR } from '../leisure/overnight.js';
import { GREEN_CRATE } from './grocer.js';
import { THE_MEND } from './hospital.js';
import { MARKET_HALL_CEILING } from './marketHall.js';
import { THE_LONG_NIGHT } from './social-venue.js';

/** The underside of whatever hangs where the lens may go, metres off the floor. */
export const HANGS_CLEAR_M = 2.6;

const high = ({ ceiling }: { readonly ceiling?: number }): number =>
  ceiling ?? INTERIOR_KIT.ceiling;

const WARM = '#ffd9a0';
const WHITE = '#fff3dc';

/** A line painted on the floor. */
const line = (x: number, z: number, width: number, depth: number, colour: string) => ({
  x,
  z,
  width,
  depth,
  edge: colour,
  field: colour,
});

export const ROOM_DRESS = {
  /* An iron market roof: trusses, daylight between them, banners over the walk. */
  'market-hall': {
    ceiling: MARKET_HALL_CEILING,
    beams: { along: 'x', every: 3.4, wide: 0.16, deep: 0.6, colour: '#33463f', truss: true },
    skylights: rows([7, 17], [3.6, 7.2, 10.8]).map(([x, z]) => ({ x, z, width: 7, depth: 1.5 })),
    lamps: [
      {
        shape: 'dome',
        y: 3.15,
        radius: 0.3,
        shade: '#33463f',
        light: WARM,
        at: rows([4.4, 10.3, 13.7, 19.6], [3, 7.75, 12]),
      },
    ],
    banners: [
      { x: 10.6, z: 8.4, colour: '#b8452f' },
      { x: 3.2, z: 7.2, colour: '#2f5f38' },
      { x: 20.8, z: 7.2, colour: '#2d5d8a' },
    ].map((one) => ({ ...one, top: 4.1, width: 0.8, drop: 1.15, facing: 45, stripe: '#f3e6c8' })),
    mats: [
      line(10.3, 7.4, 0.12, 9.4, '#e8dcc0'),
      line(13.7, 7.4, 0.12, 9.4, '#e8dcc0'),
      { x: 12, z: 12.7, width: 2.6, depth: 1.3, edge: '#6b5038', field: '#7d6144' },
    ],
  },
  /* A barn of a shop: timber, enamel shades over the displays, ivy along the walls. */
  'green-crate': {
    ceiling: high(GREEN_CRATE),
    beams: { along: 'z', every: 2, wide: 0.2, deep: 0.26, colour: '#8a6442' },
    lamps: [
      {
        shape: 'dome',
        y: 2.66,
        radius: 0.28,
        shade: '#2f5f38',
        light: WARM,
        at: rows([7.6, 10], [2.6, 6.8]),
      },
    ],
    plants: [
      { x: 0.45, z: 6.4, y: 2.6, long: 1.7, along: 'z' },
      { x: 0.45, z: 3.4, y: 2.6, long: 1.7, along: 'z' },
      { x: 5.4, z: 0.45, y: 2.6, long: 1.7, along: 'x' },
    ],
  },
  /* Low and dark, with small lamps over the tables. */
  'the-long-night': {
    ceiling: high(THE_LONG_NIGHT),
    beams: { along: 'x', every: 1.7, wide: 0.22, deep: 0.22, colour: '#3a2a26' },
    pipes: [{ along: 'z', at: 0.4, y: 2.55, radius: 0.09, colour: '#a98a52' }],
    lamps: [
      {
        shape: 'cone',
        y: 2.61,
        radius: 0.16,
        shade: '#a98a52',
        light: '#ffc27a',
        at: [
          [1.6, 9.4],
          [3.4, 9.2],
          [1.4, 5.4],
          [4.4, 7.2],
          [2.2, 1.9],
          [4.2, 1.9],
          [12.3, 3],
          [12.3, 6.4],
        ],
      },
    ],
    mats: [{ x: 4.2, z: 10.6, width: 2, depth: 1.1, edge: '#a98a52', field: '#4c2a30' }],
  },
  /* Coffered timber and globes, as an old hotel has. The floor is enough by itself. */
  'overnight-lobby': {
    ceiling: high(OVERNIGHT_LOBBY_INTERIOR),
    beams: { along: 'x', every: 2.6, wide: 0.3, deep: 0.28, colour: '#6e4c33' },
    lamps: [
      {
        shape: 'globe',
        y: 2.75,
        radius: 0.17,
        shade: '#a98a52',
        light: WARM,
        at: rows([1.4, 3.6, 8.6, 10.8], [4.4, 7.2, 10]),
      },
    ],
    plants: [{ x: 0.4, z: 10.6, y: 2.7, long: 1.6, along: 'z' }],
  },
  /* A gallery for cars: white lines of light on black rails, a yellow line to walk by. */
  'keyturn-showroom': {
    ceiling: high(KEYTURN_SHOWROOM.interior),
    beams: { along: 'x', every: 5.3, wide: 0.12, deep: 0.18, colour: '#14171b' },
    lamps: [
      {
        shape: 'tube',
        y: 3.5,
        radius: 1.2,
        shade: '#14171b',
        light: WHITE,
        at: rows([3.6, 9, 14.4], [2.6, 5.4, 8.6, 11.6]),
      },
    ],
    mats: [line(12, 8, 0.12, 15.4, '#f4c542'), line(19.6, 11, 0.12, 9.4, '#f4c542')],
  },
  /* A garage: ducts, trusses, bright shades, and stripes that say mind your paws. */
  'short-lease-showroom': {
    ceiling: high(SHORT_LEASE_SHOWROOM.interior),
    beams: { along: 'z', every: 3.7, wide: 0.14, deep: 0.5, colour: '#3f5560', truss: true },
    pipes: [
      { along: 'x', at: 11.6, y: 3.55, radius: 0.24, colour: '#e0a53f' },
      { along: 'x', at: 1.2, y: 3.55, radius: 0.24, colour: '#e0a53f' },
    ],
    lamps: [
      {
        shape: 'dome',
        y: 2.75,
        radius: 0.42,
        shade: '#d9662b',
        light: WARM,
        at: rows([3.6, 8.8, 13.4], [5.6, 10.8]),
      },
    ],
    mats: [
      ...[7.6, 8.5, 9.4, 10.3, 11.2].map((z) => line(12.9, z, 1.8, 0.45, '#f4efe2')),
      {
        x: 13,
        z: 14.4,
        width: 3,
        depth: 1.7,
        edge: '#d9662b',
        field: '#f0c94f',
        stripe: '#2a2c2f',
      },
    ],
  },
  /* The food court's deck: ducts over the tables, plants between them. */
  forkyard: {
    ceiling: high(FORKYARD),
    beams: { along: 'z', every: 5, wide: 0.22, deep: 0.4, colour: '#46525a' },
    pipes: [
      { along: 'x', at: 14.8, y: 3.7, radius: 0.32, colour: '#c9793b' },
      { along: 'x', at: 9.6, y: 3.7, radius: 0.32, colour: '#c9793b' },
    ],
    /* Over the tables, a warm pool each. */
    lamps: [
      {
        shape: 'cone',
        y: 2.68,
        radius: 0.25,
        shade: '#2c3036',
        light: WARM,
        at: rows([11.5, 28.5, 34.2], [12.6, 17, 21.4]),
      },
    ],
    plants: [
      { x: 14.6, z: 20.4, y: 3.3, long: 2.2, along: 'x' },
      { x: 9.8, z: 15.6, y: 3.3, long: 2.2, along: 'x' },
      { x: 26, z: 18, y: 3.3, long: 2.2, along: 'x' },
    ],
  },
  /* A clinic that has been cheered up: lines of light, and two lines to follow. */
  'the-mend': {
    ceiling: high(THE_MEND),
    beams: { along: 'x', every: 3, wide: 0.1, deep: 0.1, colour: '#4f9c94' },
    lamps: [
      {
        shape: 'tube',
        y: 2.62,
        radius: 0.8,
        shade: '#dfe7e5',
        light: WHITE,
        at: rows([2.4, 5.6], [2.2, 5, 7.8]),
      },
    ],
    plants: [{ x: 0.35, z: 5.2, y: 2.35, long: 1.4, along: 'z' }],
    mats: [
      { x: 4.6, z: 10.9, width: 2.4, depth: 1.2, edge: '#2f7f78', field: '#3f8f88' },
      line(3.95, 6.6, 0.16, 7.2, '#3b7fb8'),
      line(4.25, 6.6, 0.16, 7.2, '#e8c15a'),
    ],
  },
  /* Open to its own glass roof: only what lies on the floor. */
  'glasswharf-plaza': {
    ceiling: 9,
    mats: [
      {
        x: 24,
        z: 30.6,
        width: 4,
        depth: 1.9,
        edge: '#c9a24a',
        field: '#34505e',
        stripe: '#3f5f6e',
      },
      line(20.6, 26, 0.3, 9, '#7fa6b5'),
      line(16, 21.4, 9.4, 0.3, '#7fa6b5'),
    ],
  },
} as const satisfies Readonly<Record<string, RoomDressDef>>;
