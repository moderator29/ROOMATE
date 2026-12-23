/**
 * What makes a public room a place and not a plan: who is in it, and the
 * boards that hang over it. By interior, so a room gets both by being listed
 * here; the room's own scene draws them (`world/rooms/RoomLife.tsx`).
 */

import { MARKET_HALL_INTERIOR } from './marketHall.js';
import { MARKET_HALL_CROWD } from './marketHallPeople.js';
import { MARKET_STALLS, type MarketStall } from './marketHallDressing.js';
import type { PlaceCrowdDef } from './people.js';
import type { RoomDressDef } from '../interior/dress.js';
import { ROOM_DRESS } from './roomDress.js';
import { GREEN_CRATE_CROWD, LONG_NIGHT_CROWD } from './roomPeople.js';

/** A painted board on two rods from the ceiling, the same on both faces. */
export interface HangingBoard {
  readonly id: string;
  /** What it says, large, and the line under it. */
  readonly title: string;
  readonly line: string;
  readonly x: number;
  readonly z: number;
  /** Its middle, metres off the floor. */
  readonly y: number;
  readonly width: number;
  /** Degrees: the way one face looks. */
  readonly facing: number;
  readonly ground: string;
  readonly ink: string;
  /** It lies on the floor: the word on a door mat. */
  readonly lies?: boolean;
  /** It is fixed to a wall, with no rods. */
  readonly onWall?: boolean;
}

export interface RoomLifeDef {
  /** Left out where the place draws its own people. */
  readonly crowd?: PlaceCrowdDef;
  readonly boards: readonly HangingBoard[];
  /** What hangs from its ceiling, and how high that is. */
  readonly dress: RoomDressDef;
}

/** Four times as wide as tall, like every sign in the city. */
export const BOARD_SHAPE = 4;

const TRADE: Readonly<
  Partial<Record<MarketStall['kind'], Pick<HangingBoard, 'title' | 'line' | 'ground' | 'ink'>>>
> = {
  'produce-stall': {
    title: 'Fruit and veg',
    line: 'Mostly round. Some of it on purpose.',
    ground: '#2f5f38',
    ink: '#f3efe2',
  },
  'cheese-stall': {
    title: 'Cheese',
    line: 'You smelled us first.',
    ground: '#c98f2c',
    ink: '#2a2118',
  },
  'bread-stall': {
    title: 'Bread',
    line: 'Yesterday’s loaf, today’s doorstop.',
    ground: '#8a4f2a',
    ink: '#f6ead2',
  },
  'fish-stall': {
    title: 'Fish',
    line: 'It is not looking at you.',
    ground: '#2d5d8a',
    ink: '#f2f4f4',
  },
  'flower-stall': {
    title: 'Flowers',
    line: 'For whatever you did.',
    ground: '#a3465c',
    ink: '#fbeef0',
  },
  'spice-stall': {
    title: 'Spice',
    line: 'Regret, by the spoon.',
    ground: '#a83b26',
    ink: '#fbe6bd',
  },
};

const overStall = (stall: MarketStall): readonly HangingBoard[] => {
  const trade = TRADE[stall.kind];
  if (trade === undefined) return [];
  return [
    {
      ...trade,
      id: stall.id,
      x: stall.x,
      z: stall.z + (stall.facing === 0 ? 1 : -1) * (stall.depth / 2 + 0.1),
      y: 2.92,
      width: 2,
      facing: stall.facing,
    },
  ];
};

export const ROOM_LIFE: Readonly<Record<string, RoomLifeDef>> = {
  [GREEN_CRATE_CROWD.interior.id]: {
    crowd: GREEN_CRATE_CROWD,
    dress: ROOM_DRESS['green-crate'],
    boards: [
      {
        id: 'on-the-way-out',
        title: 'Thank you',
        line: 'Squeeze the avocado, buy the avocado.',
        x: 5.2,
        z: 9.86,
        y: 2.6,
        width: 2,
        facing: 180,
        onWall: true,
        ground: '#2f5f38',
        ink: '#f3efe2',
      },
      {
        id: 'returns',
        title: 'Returns',
        line: 'Not the bananas. Never the bananas.',
        x: 11.86,
        z: 6.6,
        y: 1.9,
        width: 1.6,
        facing: 270,
        onWall: true,
        ground: '#c98f2c',
        ink: '#2a2118',
      },

      {
        id: 'greens',
        title: 'Greens',
        line: 'Bought on Sunday. Found on Friday.',
        x: 3.2,
        z: 6.6,
        y: 2.92,
        width: 1.5,
        facing: 45,
        ground: '#2f5f38',
        ink: '#f3efe2',
      },
    ],
  },
  [LONG_NIGHT_CROWD.interior.id]: {
    crowd: LONG_NIGHT_CROWD,
    dress: ROOM_DRESS['the-long-night'],
    boards: [
      {
        id: 'last-orders',
        title: 'Last orders',
        line: 'We mean it this time.',
        x: 4.2,
        z: 11.87,
        y: 2.55,
        width: 1.9,
        facing: 180,
        onWall: true,
        ground: '#26282b',
        ink: '#f4c542',
      },

      {
        id: 'tonight',
        title: 'Tonight',
        line: 'Somebody sings. Nobody asked.',
        x: 0.13,
        z: 8,
        y: 1.9,
        width: 1.5,
        facing: 90,
        ground: '#26282b',
        ink: '#f4c542',
        onWall: true,
      },
    ],
  },
  [MARKET_HALL_INTERIOR.id]: {
    crowd: MARKET_HALL_CROWD,
    dress: ROOM_DRESS['market-hall'],
    boards: [
      {
        id: 'exit-market',
        title: 'Come back hungry',
        line: 'Bring the bag back too.',
        x: 12,
        z: 13.85,
        y: 3.3,
        width: 2.8,
        facing: 180,
        onWall: true,
        ground: '#33463f',
        ink: '#f3e6c8',
      },
      ...MARKET_STALLS.flatMap(overStall),
      {
        id: 'mat',
        title: 'Wipe. We mean it.',
        line: 'All four of them.',
        x: 12,
        z: 12.7,
        y: 0.03,
        width: 2.2,
        facing: 0,
        lies: true,
        ground: '#7d6144',
        ink: '#f0dfc0',
      },
      {
        id: 'counter',
        title: 'Pell’s counter',
        line: 'The price is the price. Bags cost extra.',
        x: 12,
        z: 2.2,
        y: 2.96,
        width: 2.6,
        facing: 0,
        ground: '#26282b',
        ink: '#f4c542',
      },
    ],
  },
  /* These draw their own people (`commerce/`, `leisure/`, the Mend's visit). */
  'overnight-lobby': {
    dress: ROOM_DRESS['overnight-lobby'],
    boards: [
      {
        id: 'enjoy',
        title: 'Mind the city',
        line: 'It has not been tidied.',
        x: 7.2,
        z: 12.86,
        y: 2.75,
        width: 2.2,
        facing: 180,
        onWall: true,
        ground: '#5a4636',
        ink: '#f0dfc0',
      },

      {
        id: 'late-checkout',
        title: 'Late checkout',
        line: 'Noon. It was always noon.',
        x: 5.4,
        z: 7.8,
        y: 3,
        width: 1.9,
        facing: 0,
        ground: '#5a4636',
        ink: '#f0dfc0',
      },
    ],
  },
  'keyturn-showroom': {
    dress: ROOM_DRESS['keyturn-showroom'],
    boards: [
      {
        id: 'exit-one',
        title: 'Drive safely',
        line: 'Or at least drive away.',
        x: 13,
        z: 15.87,
        y: 3.4,
        width: 2.6,
        facing: 180,
        onWall: true,
        ground: '#1f2a3a',
        ink: '#f4c542',
      },

      {
        id: 'careful-owner',
        title: 'One careful owner',
        line: 'And three we do not discuss.',
        x: 8.6,
        z: 7.6,
        y: 3.3,
        width: 2.6,
        facing: 45,
        ground: '#1f2a3a',
        ink: '#f4c542',
      },
    ],
  },
  'short-lease-showroom': {
    dress: ROOM_DRESS['short-lease-showroom'],
    boards: [
      {
        id: 'exit-two',
        title: 'See you soon',
        line: 'On the date it says.',
        x: 13,
        z: 15.87,
        y: 3.4,
        width: 2.6,
        facing: 180,
        onWall: true,
        ground: '#d9662b',
        ink: '#fff4e2',
      },

      {
        id: 'bring-it-back',
        title: 'Bring it back',
        line: 'Same colour, if you can.',
        x: 8.6,
        z: 7.6,
        y: 3.2,
        width: 2.6,
        facing: 45,
        ground: '#d9662b',
        ink: '#fff4e2',
      },
    ],
  },
  'the-mend': {
    dress: ROOM_DRESS['the-mend'],
    boards: [
      {
        id: 'exit-three',
        title: 'Feel better',
        line: 'That is the whole plan.',
        x: 4.6,
        z: 11.87,
        y: 2.55,
        width: 1.7,
        facing: 180,
        onWall: true,
        ground: '#2f7f78',
        ink: '#f4fbf8',
      },

      {
        id: 'mat',
        title: 'Mind the rest',
        line: 'Paws first, then the problem.',
        x: 4.6,
        z: 10.9,
        y: 0.03,
        width: 2.2,
        facing: 0,
        lies: true,
        ground: '#3f8f88',
        ink: '#f4fbf8',
      },
      {
        id: 'please-wait',
        title: 'Please wait',
        line: 'It only gets better or worse.',
        x: 0.13,
        z: 2.2,
        y: 1.9,
        width: 1.4,
        facing: 90,
        ground: '#2f7f78',
        ink: '#f4fbf8',
        onWall: true,
      },
    ],
  },
  'glasswharf-plaza': {
    dress: ROOM_DRESS['glasswharf-plaza'],
    boards: [
      {
        /* Over the mall's doors, and the same words as the way up in Go. */
        id: 'forkyard-up',
        title: 'Forkyard, upstairs',
        line: 'Up the escalator. Follow the chips.',
        x: 28.5,
        z: 6.43,
        y: 4.1,
        width: 3.6,
        facing: 0,
        onWall: true,
        ground: '#2c3a33',
        ink: '#ffe2b8',
      },
      {
        id: 'kiosk',
        title: 'Half a Cup',
        line: 'The other half is the queue.',
        x: 17.13,
        z: 24.4,
        y: 2.42,
        width: 2.3,
        facing: 90,
        onWall: true,
        ground: '#a3465c',
        ink: '#fbeef0',
      },
    ],
  },
  forkyard: {
    dress: ROOM_DRESS.forkyard,
    boards: [
      {
        id: 'trays',
        title: 'Trays back, please',
        line: 'They miss each other.',
        x: 20,
        z: 27.85,
        y: 3.6,
        width: 3,
        facing: 180,
        onWall: true,
        ground: '#46525a',
        ink: '#ffe2b8',
      },
    ],
  },
};
