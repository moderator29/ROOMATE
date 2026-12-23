/** What hangs from the ceiling of each public room, and how high that is (`interior/dress.ts`). */

import { rows, type RoomDressDef } from '../interior/dress.js';
import { MARKET_HALL_CEILING } from './marketHall.js';
import { GREEN_CRATE } from './grocer.js';
import { THE_MEND } from './hospital.js';
import { INTERIOR_KIT } from '../interior/kit.js';
import { THE_LONG_NIGHT } from './social-venue.js';
import { OVERNIGHT_LOBBY_INTERIOR } from '../leisure/overnight.js';
import { FORKYARD } from '../commerce/forkyard.js';
import { KEYTURN_SHOWROOM, SHORT_LEASE_SHOWROOM } from '../commerce/dealerships.js';

const high = ({ ceiling }: { readonly ceiling?: number }): number =>
  ceiling ?? INTERIOR_KIT.ceiling;

const WARM = '#ffd9a0';
const WHITE = '#fff3dc';

export const ROOM_DRESS = {
  /* An iron market roof: trusses, daylight between them, produce-crate greens hung over the walk. */
  'market-hall': {
    ceiling: MARKET_HALL_CEILING,
    beams: { along: 'x', every: 3.4, wide: 0.16, deep: 0.6, colour: '#33463f', truss: true },
    skylights: [
      { x: 7, z: 7.2, width: 7, depth: 1.5 },
      { x: 17, z: 7.2, width: 7, depth: 1.5 },
      { x: 7, z: 3.6, width: 7, depth: 1.5 },
      { x: 17, z: 3.6, width: 7, depth: 1.5 },
    ],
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
      {
        x: 10.6,
        z: 8.4,
        top: 4.1,
        width: 0.8,
        drop: 1.15,
        facing: 45,
        colour: '#b8452f',
        stripe: '#f3e6c8',
      },
      {
        x: 3.2,
        z: 7.2,
        top: 4.1,
        width: 0.8,
        drop: 1.15,
        facing: 45,
        colour: '#2f5f38',
        stripe: '#f3e6c8',
      },
    ],
    mats: [
      { x: 10.3, z: 7.4, width: 0.12, depth: 9.4, edge: '#e8dcc0', field: '#e8dcc0' },
      { x: 13.7, z: 7.4, width: 0.12, depth: 9.4, edge: '#e8dcc0', field: '#e8dcc0' },

      {
        x: 13.4,
        z: 14.6,
        width: 5.4,
        depth: 3.4,
        edge: '#c9a24a',
        field: '#3d4a44',
        stripe: '#55645c',
      },
    ],
    tubs: [
      { kind: 'crates', x: 12.9, z: 14.4, colour: '#a9784a' },
      { kind: 'baskets', x: 13.8, z: 14.9, colour: '#8a5f38' },
    ],
  },
  /* A barn of a shop: timber, enamel shades low over the shelves, herbs drying. */
  'green-crate': {
    ceiling: high(GREEN_CRATE),
    beams: { along: 'z', every: 2, wide: 0.2, deep: 0.26, colour: '#8a6442' },
    lamps: [
      {
        shape: 'dome',
        y: 2.35,
        radius: 0.3,
        shade: '#2f5f38',
        light: WARM,
        at: rows([3.4, 6.6], [2.6, 6.8]),
      },
    ],
    plants: [
      { x: 1.4, z: 6.4, y: 2.5, long: 1.7, along: 'z' },
      { x: 1.4, z: 3, y: 2.5, long: 1.7, along: 'z' },
      { x: 4, z: 1, y: 2.5, long: 1.7, along: 'x' },
    ],
    mats: [
      {
        x: 6.6,
        z: 10.7,
        width: 5,
        depth: 3.2,
        edge: '#4b5a42',
        field: '#8d9c6b',
        stripe: '#7b8a5b',
      },
    ],
    tubs: [{ kind: 'crates', x: 6.2, z: 10.5, colour: '#a9784a' }],
  },
  /* Low and dark, with small lamps over the tables. */
  'the-long-night': {
    ceiling: high(THE_LONG_NIGHT),
    beams: { along: 'x', every: 1.7, wide: 0.22, deep: 0.22, colour: '#3a2a26' },
    pipes: [{ along: 'z', at: 0.5, y: 2.5, radius: 0.09, colour: '#a98a52' }],
    lamps: [
      {
        shape: 'cone',
        y: 2.05,
        radius: 0.2,
        shade: '#a98a52',
        light: '#ffc27a',
        at: [
          [1.6, 9.4],
          [3.4, 9.2],
          [1.4, 5.4],
          [4.4, 7.2],
          [2.2, 1.9],
          [4.2, 1.9],
        ],
      },
    ],
    mats: [
      {
        x: 5.4,
        z: 12.5,
        width: 4.6,
        depth: 3,
        edge: '#a98a52',
        field: '#6b2f38',
        stripe: '#7d3b44',
      },
    ],
    tubs: [{ kind: 'planter', x: 5.1, z: 12.4, colour: '#2c2427' }],
  },
  /* Coffered timber and globes, as an old hotel has. */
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
    plants: [{ x: 0.9, z: 9.6, y: 2.7, long: 1.6, along: 'z' }],
    mats: [
      {
        x: 8.6,
        z: 14.2,
        width: 5,
        depth: 2.4,
        edge: '#a98a52',
        field: '#35504e',
        stripe: '#41605d',
      },
    ],
    tubs: [{ kind: 'planter', x: 8, z: 13.5, colour: '#a98a52' }],
  },
  /* A gallery for cars: white lines of light on black rails. */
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
    mats: [
      { x: 12, z: 8, width: 0.12, depth: 15.4, edge: '#f4c542', field: '#f4c542' },
      { x: 19.6, z: 11, width: 0.12, depth: 9.4, edge: '#f4c542', field: '#f4c542' },

      {
        x: 14.6,
        z: 16.6,
        width: 5.4,
        depth: 3.2,
        edge: '#f4c542',
        field: '#1f2429',
        stripe: '#2b3138',
      },
    ],
    tubs: [{ kind: 'planter', x: 13.9, z: 16.6, colour: '#14171b' }],
  },
  /* A garage: ducts, trusses and bright shades. */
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
      ...[2.6, 3.5, 4.4, 5.3, 6.2].map((z) => ({
        x: 12.9,
        z: z + 5,
        width: 1.8,
        depth: 0.45,
        edge: '#f4efe2',
        field: '#f4efe2',
      })),

      {
        x: 14.6,
        z: 16.6,
        width: 5.4,
        depth: 3.2,
        edge: '#d9662b',
        field: '#f0c94f',
        stripe: '#2a2c2f',
      },
    ],
    tubs: [{ kind: 'cones', x: 13.9, z: 16.5, colour: '#d9662b' }],
  },
  /* The food court's deck: ducts over the tables, bunting colours to steer by. */
  forkyard: {
    ceiling: high(FORKYARD),
    beams: { along: 'z', every: 5, wide: 0.22, deep: 0.4, colour: '#46525a' },
    pipes: [
      { along: 'x', at: 14.8, y: 3.7, radius: 0.32, colour: '#c9793b' },
      { along: 'x', at: 9.6, y: 3.7, radius: 0.32, colour: '#c9793b' },
    ],
    plants: [
      { x: 14.6, z: 20.4, y: 3.1, long: 2.2, along: 'x' },
      { x: 9.8, z: 15.6, y: 3.1, long: 2.2, along: 'x' },
    ],
    mats: [
      {
        x: 21.6,
        z: 28.6,
        width: 5,
        depth: 3,
        edge: '#c9793b',
        field: '#3b474e',
        stripe: '#46525a',
      },
    ],
    tubs: [{ kind: 'planter', x: 21, z: 28.2, colour: '#c9793b' }],
  },
  /* A clinic that has been cheered up: lines of light, planters, a blue way to follow. */
  'the-mend': {
    ceiling: high(THE_MEND),
    beams: { along: 'x', every: 3, wide: 0.1, deep: 0.1, colour: '#4f9c94' },
    lamps: [
      {
        shape: 'tube',
        y: 2.5,
        radius: 0.8,
        shade: '#dfe7e5',
        light: WHITE,
        at: rows([2.4, 5.6], [2.2, 5, 7.8]),
      },
    ],
    plants: [{ x: 1, z: 5.6, y: 2.2, long: 1.4, along: 'z' }],
    mats: [
      { x: 6, z: 12.5, width: 4.6, depth: 3, edge: '#e8c15a', field: '#2f7f78', stripe: '#3b908a' },
      { x: 3.95, z: 7, width: 0.16, depth: 9, edge: '#3b7fb8', field: '#3b7fb8' },
      { x: 4.25, z: 7, width: 0.16, depth: 9, edge: '#e8c15a', field: '#e8c15a' },
    ],
    tubs: [{ kind: 'planter', x: 5.5, z: 12.3, colour: '#e8c15a' }],
  },
  /* Open to its own glass roof: only what stands and lies by the way in. */
  'glasswharf-plaza': {
    ceiling: 9,
    mats: [
      {
        x: 25.6,
        z: 32.6,
        width: 6,
        depth: 4,
        edge: '#c9a24a',
        field: '#34505e',
        stripe: '#3f5f6e',
      },
      { x: 20.6, z: 26, width: 0.3, depth: 9, edge: '#7fa6b5', field: '#7fa6b5' },
      { x: 16, z: 21.4, width: 9.4, depth: 0.3, edge: '#7fa6b5', field: '#7fa6b5' },
    ],
    tubs: [{ kind: 'planter', x: 24.9, z: 32.2, colour: '#34505e' }],
  },
} as const satisfies Readonly<Record<string, RoomDressDef>>;
