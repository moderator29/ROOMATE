/**
 * Gull Point's beach: the sand below the seawall, from the promenade down
 * to the surf, and everything on it. Read by `apps/client/src/world/coast/`
 * (the beach, its furniture, the bar, the lifeguard and the people on it).
 *
 * The town is the coastal tram town of the founder's references; the beach
 * is what a summer's day in it needs: rows of hired umbrellas and loungers
 * under the halt, towels on the open sand, a bar at the bottom of the
 * steps with somebody working it, a lifeguard on a tower, swimmers in the
 * shallows. Every number is in metres and the sea is towards -z.
 */

import { COAST_LAYOUT } from './rail.js';

export const COAST_BEACH = {
  /** The still waterline, z. The sand runs from here up to the seawall's foot. */
  waterlineZ: -43.4,
  /** Metres of sand landward of the waterline: up to the seawall face. */
  landward: 26,
  /** Metres of beach along the shore, centred on x = 0. */
  length: 640,
  /** The stretch under the halt that is furnished and busy, x. */
  busy: { fromX: -118, toX: 46 },
  /** Steps down from the promenade to the sand, x of each flight. */
  stepsX: [-74, -22, 30],
  /** Timber walkways laid over the sand from the foot of each flight, metres seaward. */
  walkwayLength: 11,
  walkwayWidth: 1.6,
  /** The rows of hired umbrellas, each with two loungers. */
  rentalRows: [
    { z: -22.4, from: -112, to: -32, every: 4.4 },
    { z: -26.6, from: -110, to: -34, every: 4.4 },
    { z: -22.4, from: -12, to: 22, every: 4.4 },
    { z: -26.6, from: -14, to: 20, every: 4.4 },
  ],
  /** The open sand nearer the sea, where towels go down, z band. */
  towels: { nearZ: -36.5, farZ: -30.2, count: 46 },
  /** The beach bar at the foot of the middle steps. */
  bar: { x: -22, z: -21.2, width: 7.2, depth: 3.4, height: 3.0 },
  /** The lifeguard's tower, on the open sand, facing the water. */
  lifeguard: { x: 8, z: -31.5, platformY: 2.1 },
  /** Kept clear for a scene: the towel row in front of the bar. */
  clearing: { x: -44, z: -33.5, radius: 5.5 },
  /** Fabric colours: the umbrellas, the loungers' cushions and the towels. */
  umbrellas: ['#2f8f9c', '#e0533f', '#f5b427', '#2f6f8f'],
  cushions: ['#f2f0eb', '#d9cfc0', '#2f8f9c'],
  towelColours: ['#e0533f', '#f5b427', '#2f8f9c', '#7ba169', '#f2a7b6', '#4f7a9a', '#f2f0eb'],
  /** The words on the bar and the tower: our own, no brands. */
  copy: {
    bar: 'The Salty Gull',
    tower: 'Lifeguard',
  },
  /**
   * The bar's menu, as pictures and no words (coordinator, 16 December): what
   * each board panel shows, drawn in `BeachBar.tsx`, and its price in the
   * game's own coin marks, one to three.
   */
  menu: [
    { item: 'lolly', price: 1 },
    { item: 'bottle', price: 1 },
    { item: 'chips', price: 2 },
    { item: 'coffee', price: 2 },
  ],
  /** The sand's grade and the sea at the shore. */
  sand: { dry: '#e6d2ac', wet: '#9a8262', film: '#6e6150' },
} as const;

/** People on the beach and in the water, by how many. */
export const COAST_BEACH_PEOPLE = {
  onLoungers: 0.55,
  onTowels: 0.8,
  /** Standing about on the sand, chatting. */
  standing: 22,
  /** Up to the waist in the shallows. */
  swimmers: 14,
  /** On the bar's stools and in its queue. */
  atBar: 7,
} as const;

/**
 * Where a flight's passengers come out at Gull Point: on the halt, toward its
 * west end and clear of the benches, looking west down the platform with the line
 * and the sea on his right (`apps/client/src/state/trip.ts`). Facing the sea
 * put the chase camera behind the halt's back rail and benches.
 */
export const COAST_ARRIVAL = {
  /* Ten metres west of the line map board, so it is never between him and the lens. */
  x: COAST_LAYOUT.haltCentreX - 10,
  z: COAST_LAYOUT.platform.edgeZ + 1.6,
  facing: -Math.PI / 2,
} as const;

/** How the halt's waiting people keep apart: clear of the arrival spot, and of each other. */
export const COAST_PEOPLE_SPACING = { arrivalClearM: 3, apartM: 1.1 } as const;

/** The words of the holiday: the landing, the arrival title and the way home. */
export const COAST_TRIP_COPY = {
  landing: { place: 'Gull Point', line: 'Wheels down. Sea air incoming.' },
  title: { place: 'Gull Point', line: '31°, sunny. No chores.' },
  flyHome: 'Fly home',
  flyHomeNote: 'Tram to the airport',
  home: { place: 'Number 14', line: 'Home. The sunburn stays.' },
} as const;

/**
 * Half the width of the sun's shadow box at Gull Point, metres: things
 * about this far from where the camera looks cast shadows, nothing past it
 * does (coordinator, 15 December: "about 40 m on high, none past that").
 */
export const COAST_SHADOW_REACH_M = 40;

/**
 * How far off the camera a strip of the town's blocks becomes far cards
 * (`blockCard.ts`), metres to the strip's nearest end (coordinator,
 * 15 December: "far hotel and town blocks become flat impostor cards past
 * about 120 m").
 */
export const COAST_CARD_FROM_M = 120;

/**
 * Gull Point's far-off people as the welded figure (`Crowd`'s `lite`):
 * from this far off the camera, metres, with vertices welded in cubes this
 * share of a figure's height (coordinator, 15 December: "a simpler far
 * crowd body … turn it on for the coast").
 */
export const COAST_CROWD_LITE = { fromMetres: 45, cell: 0.11 } as const;

/**
 * Home from Gull Point, he is sunburnt: his fur's colour is multiplied by this much of this red (past white in red,
 * so a brown coat turns tomato rather than only darker)
 * until the game is next opened (`state/trip.ts`). The film's "Bro. You are
 * a tomato." is this, in the game first.
 */
export const SUNBURN_TINT = { multiply: [1.7, 0.6, 0.5], amount: 1 } as const;

/** What Gull Point draws at each graphics tier: the phone budget (coordinator, 15 December). */
export interface CoastDetail {
  /** Share of the hills' tree crowns drawn, and their subdivision. */
  readonly crownShare: number;
  readonly crownDetail: 0 | 1;
  /** Metres between the hills' grid lines. */
  readonly hillStep: number;
  /** A coarser grid under the sand. */
  readonly coarseSand: boolean;
  /** Share of the beach's sunbathers, swimmers and talkers drawn (the queue and the ball game always are). */
  readonly peopleShare: number;
  /** Whether the apartment blocks leave off their frames, roof plant and air-con. */
  readonly leanBlocks: boolean;
  /** Whether the rail clips are drawn (near the halt only, at any tier). */
  readonly railClips: boolean;
  /** The sea's mesh tier. */
  readonly sea: 'low' | 'mid' | 'high';
  /** Whether the small things on the sand (buckets, spades, bottles) are drawn. */
  readonly smallThings: boolean;
  /**
   * Whether the hired umbrellas and loungers are drawn in their leaner
   * shapes. Every tier puts the same ones out, because they are solid: a
   * tier may change how a solid thing looks, never whether it is there.
   */
  readonly leanFurniture: boolean;
}

export const COAST_DETAIL: Readonly<Record<'low' | 'mid' | 'high', CoastDetail>> = {
  high: {
    crownShare: 0.2,
    crownDetail: 0,
    hillStep: 9,
    coarseSand: false,
    peopleShare: 0.4,
    leanBlocks: false,
    railClips: true,
    sea: 'mid',
    smallThings: true,
    leanFurniture: false,
  },
  mid: {
    crownShare: 0.15,
    crownDetail: 0,
    hillStep: 12,
    coarseSand: true,
    peopleShare: 0.25,
    leanBlocks: true,
    railClips: true,
    sea: 'low',
    smallThings: true,
    leanFurniture: true,
  },
  low: {
    crownShare: 0.05,
    crownDetail: 0,
    hillStep: 14,
    coarseSand: true,
    peopleShare: 0.07,
    leanBlocks: true,
    railClips: false,
    sea: 'low',
    smallThings: false,
    leanFurniture: true,
  },
};
