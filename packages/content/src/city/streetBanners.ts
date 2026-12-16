/**
 * The city's banners and advertising (16 December, the founder: "banners in
 * street big banners skyscraper banners lighting outside shop banners with
 * light in it clean texts marketing its business ... some placed on the
 * outside top of shops some on skyscraper buildings some in road side").
 *
 * Two kinds of art. Event and district banners are drawn from their own
 * words and colours here. Brand advertising is drawn from the brand bible
 * (`brands/`): the business's own mark, name, palette and tagline, so an
 * advert on a lamp post names a shop a player can actually walk into.
 *
 * Where each kind goes is tuned below: vertical pairs on lamp columns in
 * district sequences (never every column), one shopping street with
 * overhead banners strung across it, tall lit banners down selected
 * facades, lit signs standing on the roofs of lower buildings, and a few
 * roadside billboards and screens. Every word is plain English, spelled
 * out here once and checked by `streetBanners.test.ts`. All names are
 * fictional and global.
 */

import { TOWER_TENANTS, type TenantArt } from './towerTenants.js';

export type BannerMotif =
  | 'star'
  | 'leaf'
  | 'wave'
  | 'lantern'
  | 'snowflake'
  | 'note'
  | 'spark'
  | 'keyhole'
  | 'arch'
  | 'diamond'
  | 'cloud'
  | 'ring';

/** A banner drawn from its own words: a district, an event, a city notice. */
export interface EventArt {
  readonly kind: 'event';
  readonly id: string;
  /** The small line on top, upper case. */
  readonly kicker: string;
  /** The big words: two short lines at most, split on a space where needed. */
  readonly headline: string;
  /** The line underneath, sentence case, six words or fewer. */
  readonly sub: string;
  readonly ground: string;
  readonly ink: string;
  readonly accent: string;
  readonly motif: BannerMotif;
}

/** An advert for a business in the brand bible: its mark, name and a line. */
export interface BrandArt {
  readonly kind: 'brand';
  readonly id: string;
  readonly brandId: string;
  /** The advert's line; the brand's own tagline when left out. Twelve words or fewer. */
  readonly line?: string;
}

export type BannerArt = EventArt | BrandArt | TenantArt;

export const BANNER_ART: readonly BannerArt[] = [
  /* District identity. */
  {
    kind: 'event',
    id: 'market-row',
    kicker: 'Welcome to',
    headline: 'Market Row',
    sub: 'Open every day',
    ground: '#9c3d2a',
    ink: '#fff3e0',
    accent: '#f2b84b',
    motif: 'star',
  },
  {
    kind: 'event',
    id: 'winter-market',
    kicker: 'Market Row',
    headline: 'Winter Market',
    sub: 'Fridays until late',
    ground: '#1d3557',
    ink: '#f6efe0',
    accent: '#e9c46a',
    motif: 'snowflake',
  },
  {
    kind: 'event',
    id: 'lampside',
    kicker: 'Lampside',
    headline: 'Lantern Walk',
    sub: 'Every Saturday at dusk',
    ground: '#e3a13b',
    ink: '#2b1a12',
    accent: '#7a2e1f',
    motif: 'lantern',
  },
  {
    kind: 'event',
    id: 'the-green',
    kicker: 'The Green',
    headline: 'Parks and Paths',
    sub: 'Breathe in, roommate',
    ground: '#2f5d3a',
    ink: '#f6f1d1',
    accent: '#b5c99a',
    motif: 'leaf',
  },
  {
    kind: 'event',
    id: 'saltmere',
    kicker: 'Saltmere',
    headline: 'Harbour Days',
    sub: 'Ferries every hour',
    ground: '#1f6f78',
    ink: '#ffffff',
    accent: '#9fe3e0',
    motif: 'wave',
  },
  /* City events. */
  {
    kind: 'event',
    id: 'ice-rink',
    kicker: 'Fairlight Square',
    headline: 'Ice Rink',
    sub: 'Skate, wobble, repeat',
    ground: '#d7ecf5',
    ink: '#0b3954',
    accent: '#3a86c8',
    motif: 'snowflake',
  },
  {
    kind: 'event',
    id: 'night-run',
    kicker: 'City Night Run',
    headline: 'Five K',
    sub: 'Snacks at the finish',
    ground: '#e4572e',
    ink: '#ffffff',
    accent: '#ffd23f',
    motif: 'spark',
  },
  {
    kind: 'event',
    id: 'jazz',
    kicker: 'The Long Room',
    headline: 'Jazz Nights',
    sub: 'Thursdays from eight',
    ground: '#3d0c45',
    ink: '#ffe6ff',
    accent: '#ff70a6',
    motif: 'note',
  },
  {
    kind: 'event',
    id: 'rent-day',
    kicker: 'City notice',
    headline: 'Rent Is Due',
    sub: 'Smile anyway',
    ground: '#f4ede1',
    ink: '#2b2d42',
    accent: '#c1121f',
    motif: 'star',
  },
  /* Advertising, from the brand bible. */
  { kind: 'brand', id: 'ad-grindshift', brandId: 'grindshift' },
  { kind: 'brand', id: 'ad-lint-trap', brandId: 'lint-trap' },
  { kind: 'brand', id: 'ad-proof-hour', brandId: 'proof-hour' },
  { kind: 'brand', id: 'ad-sweat-equity', brandId: 'sweat-equity' },
  { kind: 'brand', id: 'ad-fullbar', brandId: 'fullbar' },
  { kind: 'brand', id: 'ad-quiet-please', brandId: 'quiet-please' },
  { kind: 'brand', id: 'ad-deep-end', brandId: 'deep-end' },
  { kind: 'brand', id: 'ad-drip-theory', brandId: 'drip-theory' },
  { kind: 'brand', id: 'ad-aisle-nine', brandId: 'aisle-nine' },
  { kind: 'brand', id: 'ad-laceway', brandId: 'laceway' },
  { kind: 'brand', id: 'ad-mirror-test', brandId: 'mirror-test' },
  { kind: 'brand', id: 'ad-nestwell', brandId: 'nestwell' },
  { kind: 'brand', id: 'ad-copperhold', brandId: 'copperhold' },
  { kind: 'brand', id: 'ad-thin-air', brandId: 'thin-air' },
  { kind: 'brand', id: 'ad-velvet-hour', brandId: 'velvet-hour' },
  { kind: 'brand', id: 'ad-long-pull', brandId: 'long-pull' },
  { kind: 'brand', id: 'ad-dog-ear', brandId: 'dog-ear-books' },
];

/** A street's own run of lamp-column banners: which art, in what order. */
export interface LampBannerStreet {
  /** Matched against the road segment's id, e.g. `-e2-` for the Row. */
  readonly match: string;
  readonly sequence: readonly string[];
}

export const STREET_BANNERS = {
  /**
   * Fabric banners on lamp columns, a pair either side of the column, their
   * faces looking along the street. Only on the streets listed (most of
   * the city's columns carry none), and on every `every`-th column along
   * them: the columns already stand 24 m apart, so one in one reads as a
   * rhythm down the street, not a forest of flags.
   */
  lamp: {
    streets: [
      {
        match: '-e2-',
        sequence: ['market-row', 'winter-market', 'market-row', 'ad-proof-hour', 'jazz'],
      },
      { match: '-n2-', sequence: ['winter-market', 'ice-rink', 'night-run', 'market-row'] },
      { match: '-e1-', sequence: ['jazz', 'ad-deep-end', 'night-run', 'ad-quiet-please'] },
      { match: '-n0-', sequence: ['ice-rink', 'the-green', 'ice-rink', 'lampside'] },
    ] as readonly LampBannerStreet[],
    every: 1,
    width: 0.62,
    height: 1.75,
    /** The banner's top edge, metres up the column. */
    top: 6.2,
    /** Its edge nearest the column, and the arm's reach past the far edge. */
    gap: 0.08,
    arm: 0.08,
    /** How far the free edge swings in the wind, metres. */
    sway: 0.05,
  },
  /**
   * Banners strung across one shopping street on wires from front to
   * front, the reference's "street of banners": a few spans, each with a
   * row of hanging panels that leads the eye down the street.
   */
  overhead: {
    /** The Row's centre line, z: the spans cross it between the fronts either side. */
    streetZ: 26,
    /**
     * Spans across the street, between these x positions (district metres):
     * the Row's block east of the avenue, so four spans line up down it.
     */
    fromX: 12,
    toX: 50,
    spans: 4,
    /** The wire's height at its ends, and its sag in the middle. */
    height: 9.6,
    sag: 0.3,
    /**
     * Panels per span: big enough to frame the street from the pavement
     * (the reference's street of banners), their feet well over a bus.
     */
    perSpan: 3,
    width: 3.4,
    tall: 4,
    drop: 0.12,
    /** The share of the span, front to front, the panels spread across. */
    spread: 0.8,
    sway: 0.07,
    sequence: [
      'winter-market',
      'ad-grindshift',
      'market-row',
      'ad-lint-trap',
      'ice-rink',
      'ad-drip-theory',
      'jazz',
      'ad-fullbar',
    ],
  },
  /**
   * Tall banners hung down the faces of the bigger buildings on the main
   * streets, edge-lit at night like the reference: one per chosen front,
   * on the pier at one end so the shop windows and the fascia stay clear.
   */
  facade: {
    /** Only buildings this tall or taller carry one. */
    minTop: 28,
    /** Every so many eligible fronts along a street carries one. */
    every: 2,
    width: 1.7,
    /** Its foot above the podium, and the tallest it grows. */
    above: 2.4,
    tallest: 17,
    proud: 0.32,
    /** The lit edge strips either side, metres wide. */
    edge: 0.07,
    sequence: [
      'ad-mirror-test',
      'ad-sweat-equity',
      'ad-velvet-hour',
      'ad-laceway',
      'ad-copperhold',
      'ad-thin-air',
      'ad-nestwell',
      'ad-quiet-please',
    ],
  },
  /**
   * Lit name signs standing on the roofs of the lower buildings, on a steel
   * frame: what reads over the street from a block away.
   */
  rooftop: {
    /** Buildings no taller than this carry one; every `every`-th of them. */
    maxTop: 34,
    every: 3,
    width: 7.2,
    tall: 2.1,
    /** Clearance between the roof and the sign's foot. */
    lift: 0.9,
    sequence: [
      'ad-long-pull',
      'ad-aisle-nine',
      'ad-dog-ear',
      'ad-grindshift',
      'ad-drip-theory',
      'ad-lint-trap',
    ],
  },
  /**
   * Roadside billboards: a few, each where it makes sense (facing a long
   * approach, at a junction corner, over the square). Hand-placed; x and z
   * district metres, `facing` radians about y (0 faces +z).
   */
  billboards: [
    { art: 'ad-fullbar', x: -135, z: 52, facing: Math.PI / 2, width: 9, tall: 3.2, post: 6.4 },
    {
      art: 'ad-quiet-please',
      x: 135,
      z: -52,
      facing: -Math.PI / 2,
      width: 9,
      tall: 3.2,
      post: 6.4,
    },
    { art: 'ad-grindshift', x: -88, z: -95, facing: 0, width: 8, tall: 2.8, post: 5.6 },
  ],
  /** Day and night light of each finish, as a share of the art's own colour. */
  light: {
    fabricDay: 0.06,
    fabricNight: 0.5,
    litDay: 0.92,
    litNight: 1.2,
  },
  /** The metal: columns' brackets, wires, frames and billboard posts. */
  metal: '#2b2e33',
  /** The lit edge strips on facade banners. */
  edgeLight: '#e8f4ff',
} as const;

/** The art with this id. */
export function bannerArt(id: string): BannerArt | undefined {
  return BANNER_ART.find((art) => art.id === id) ?? TOWER_TENANTS.find((art) => art.id === id);
}
