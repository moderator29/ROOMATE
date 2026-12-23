/**
 * What makes a public room a place and not a plan: who is in it, and the
 * boards that hang over it. By interior, so a room gets both by being listed
 * here; the room's own scene draws them (`world/rooms/RoomLife.tsx`).
 */

import { MARKET_HALL_CEILING, MARKET_HALL_INTERIOR } from './marketHall.js';
import { MARKET_HALL_CROWD } from './marketHallPeople.js';
import { MARKET_STALLS, type MarketStall } from './marketHallDressing.js';
import type { PlaceCrowdDef } from './people.js';
import { GREEN_CRATE_CROWD, LONG_NIGHT_CROWD } from './roomPeople.js';
import { INTERIOR_KIT } from '../interior/kit.js';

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
}

export interface RoomLifeDef {
  readonly crowd: PlaceCrowdDef;
  readonly boards: readonly HangingBoard[];
  /** What the boards hang from, metres off the floor. */
  readonly ceiling: number;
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
    ceiling: INTERIOR_KIT.ceiling,
    boards: [
      {
        id: 'greens',
        title: 'Greens',
        line: 'Bought on Sunday. Found on Friday.',
        x: 2.3,
        z: 5,
        y: 2.44,
        width: 1.5,
        facing: 45,
        ground: '#2f5f38',
        ink: '#f3efe2',
      },
      {
        id: 'nearly-new',
        title: 'Nearly new',
        line: 'Half price. Do not ask which half.',
        x: 4.4,
        z: 2.6,
        y: 2.44,
        width: 1.5,
        facing: 45,
        ground: '#c98f2c',
        ink: '#2a2118',
      },
    ],
  },
  [LONG_NIGHT_CROWD.interior.id]: {
    crowd: LONG_NIGHT_CROWD,
    ceiling: INTERIOR_KIT.ceiling,
    boards: [
      {
        id: 'tonight',
        title: 'Tonight',
        line: 'Somebody sings. Nobody asked.',
        x: 2.2,
        z: 6.6,
        y: 2.44,
        width: 1.5,
        facing: 45,
        ground: '#26282b',
        ink: '#f4c542',
      },
    ],
  },
  [MARKET_HALL_INTERIOR.id]: {
    crowd: MARKET_HALL_CROWD,
    ceiling: MARKET_HALL_CEILING,
    boards: [
      ...MARKET_STALLS.flatMap(overStall),
      {
        id: 'counter',
        title: 'Pell’s counter',
        line: 'The price is the price. Bags cost extra.',
        x: 12,
        z: 2.2,
        y: 2.8,
        width: 2.6,
        facing: 0,
        ground: '#26282b',
        ink: '#f4c542',
      },
    ],
  },
};
