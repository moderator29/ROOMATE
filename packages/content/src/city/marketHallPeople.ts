/**
 * Who is in the market hall: a trader behind every stall, Pell at the hall's
 * own counter, somebody at most of the stalls, and shoppers in and out by
 * the street door all day (`bustle.ts`).
 */

import type { CharacterId } from '../characters.js';
import type { BustleSpot, PlaceBustleDef } from './bustle.js';
import { MARKET_HALL_INTERIOR } from './marketHall.js';
import { MARKET_STALLS, STALL, type MarketStall } from './marketHallDressing.js';
import type { PlaceCrowdDef, StanderDef, VisitorDef } from './people.js';

/** A trader's own look, by what they sell. */
const TRADERS: Readonly<Partial<Record<MarketStall['kind'], readonly CharacterId[]>>> = {
  'produce-stall': ['caretaker', 'server', 'rider'],
  'cheese-stall': ['cook', 'server'],
  'bread-stall': ['server', 'cook'],
  'fish-stall': ['meterreader', 'rider'],
  'flower-stall': ['influencer', 'student'],
  'spice-stall': ['musician', 'cook'],
};

/** Metres from a stall's edge to the middle of whoever stands at it. */
const BEHIND = STALL.keeperM / 2 - 0.02;
const BEFORE = 0.5;
/** A trader stands on a board: his chin is over his goods and not behind them. */
const DUCKBOARD_M = 0.22;

/** A point this far out from a stall's middle, towards its customers. */
const out = (stall: MarketStall, metres: number): number =>
  stall.z + (stall.facing === 0 ? metres : -metres);

const used = new Map<string, number>();
const keepers = MARKET_STALLS.map((stall, i): StanderDef => {
  const looks = TRADERS[stall.kind] ?? ['server'];
  const nth = used.get(stall.kind) ?? 0;
  used.set(stall.kind, nth + 1);
  /* Along the stall a little, and never two in an island back to back. */
  const along = (stall.facing === 0 ? 1 : -1) * stall.width * 0.22;
  return {
    id: `market-keeper-${stall.id}`,
    model: looks[nth % looks.length] ?? 'server',
    x: stall.x + along,
    z: out(stall, -(stall.depth / 2) - BEHIND),
    facing: stall.facing,
    busy: i % 2 === 0,
    floorY: DUCKBOARD_M,
  };
}).filter(({ z }) => z > 0.35);

/** Where a customer stands at a stall, a share of the way along it. */
const customer = (stall: MarketStall, share: number): { x: number; z: number; facing: number } => ({
  x: stall.x + stall.width * share,
  z: out(stall, stall.depth / 2 + BEFORE),
  facing: stall.facing === 0 ? 180 : 0,
});

const SHOPPERS: readonly CharacterId[] = ['student', 'banker', 'rider', 'techbro', 'influencer'];
const visitors = [
  'west-door-south',
  'west-back-south',
  'east-door-north',
  'bread',
  'east-back-south',
].flatMap((id, i): VisitorDef[] => {
  const stall = MARKET_STALLS.find((one) => one.id === id);
  if (stall === undefined) return [];
  return [
    {
      id: `market-shopper-${id}`,
      model: SHOPPERS[i] ?? 'student',
      seats: [],
      stand: customer(stall, -0.18),
      busy: i % 2 === 1,
    },
  ];
});

/** Two who have met with their bags full, near the way in and off the walk. */
const MET: readonly VisitorDef[] = [
  {
    id: 'market-met-a',
    model: 'banker',
    seats: [],
    stand: { x: 14.4, z: 12.75, facing: 70 },
  },
  {
    id: 'market-met-b',
    model: 'server',
    seats: [],
    stand: { x: 15.3, z: 13, facing: 255 },
    busy: true,
  },
];

/** Three tables of the café: some sit all morning over one cup. */
const SITTERS: readonly (readonly [string, CharacterId])[] = [
  ['market-cafe-1-a', 'musician'],
  ['market-cafe-1-b', 'banker'],
  ['market-cafe-2-b', 'techbro'],
  ['market-cafe-3-a', 'rider'],
];
const seated = SITTERS.map(([seat, model]): VisitorDef => ({
  id: `${seat}-guest`,
  model,
  seats: [seat],
}));

const spots = MARKET_STALLS.map((stall): BustleSpot => ({
  id: `at-${stall.id}`,
  ...customer(stall, 0.26),
  linger: { min: 6, max: 22 },
  spread: 0.2,
}));
const ANY = spots.map(({ id }) => id);

const MARKET_HALL_BUSTLE: PlaceBustleDef = {
  seed: 'market-hall',
  people: 12,
  busyByHour: [
    0.2, 0.2, 0.2, 0.2, 0.2, 0.3, 0.6, 0.9, 1, 1, 0.9, 1, 1, 0.9, 0.7, 0.6, 0.5, 0.4, 0.3, 0.3, 0.2,
    0.2, 0.2, 0.2,
  ],
  pace: { min: 0.7, max: 1.1 },
  doors: [{ id: 'street', x: 12, z: 13, inward: 180, outsideM: 1.4 }],
  spots,
  seats: [],
  trips: [
    {
      id: 'the-week',
      weight: 3,
      from: ['street'],
      steps: [{ at: ANY }, { at: ANY }, { at: ANY, chance: 0.6 }],
      to: ['street'],
      carry: { shopping: 0.7 },
    },
    {
      id: 'one-thing',
      weight: 1,
      from: ['street'],
      steps: [{ at: ANY }],
      to: ['street'],
      carry: { shopping: 0.4, phone: 0.3 },
    },
  ],
};

export const MARKET_HALL_CROWD: PlaceCrowdDef = {
  interior: MARKET_HALL_INTERIOR,
  posted: [
    ...keepers,
    {
      id: 'market-keeper-pell',
      model: 'shopkeeper',
      x: 12,
      z: 0.55,
      facing: 0,
      busy: true,
      floorY: DUCKBOARD_M,
    },
  ],
  walkers: [],
  visitors: [...visitors, ...MET, ...seated],
  bustle: MARKET_HALL_BUSTLE,
  together: true,
};
