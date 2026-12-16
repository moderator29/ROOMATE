/**
 * The signs that climb a shopping street's walls (16 December, the
 * founder's street recordings: a lit name on every floor, blade signs
 * standing off the wall, upstairs trades in the windows).
 *
 * The fascia over each shop already carries a brand from the bible. Above
 * it, the floors are plain trades with a level number, the way a real
 * street reads: a dentist on level 2, a dance studio on 3. Brands are used
 * sparingly; numbers and trades do the wayfinding. Every word is global
 * and plain, and never names a real business.
 */

/** A trade that hangs a sign upstairs or on a blade, and the colours it wears. */
export interface FacadeTrade {
  /** Upper case, short enough for a vertical blade: eight letters or fewer. */
  readonly word: string;
  /** Panel colour. */
  readonly ground: string;
  /** Lettering colour. */
  readonly ink: string;
  /** The thin border inside the panel's edge. */
  readonly rule: string;
}

export const FACADE_TRADES: readonly FacadeTrade[] = [
  { word: 'NOODLES', ground: '#b3322c', ink: '#fff4dc', rule: '#f3c568' },
  { word: 'DENTAL', ground: '#f4f6f4', ink: '#1f6f8b', rule: '#1f6f8b' },
  { word: 'KARAOKE', ground: '#3b1f5c', ink: '#ffd36b', rule: '#ff7aa8' },
  { word: 'PHARMACY', ground: '#1f7a52', ink: '#ffffff', rule: '#bdf0c9' },
  { word: 'BOOKS', ground: '#24364f', ink: '#f6e7c8', rule: '#d9a441' },
  { word: 'HAIR', ground: '#151515', ink: '#f4d27a', rule: '#f4d27a' },
  { word: 'CAFE', ground: '#efe2c9', ink: '#5a3522', rule: '#5a3522' },
  { word: 'GYM', ground: '#e05a1f', ink: '#ffffff', rule: '#2a2a2a' },
  { word: 'BAKERY', ground: '#f7d77c', ink: '#6b3a1d', rule: '#6b3a1d' },
  { word: 'DANCE', ground: '#d8336e', ink: '#ffffff', rule: '#ffd0e0' },
  { word: 'NAILS', ground: '#f6d3dc', ink: '#8a2747', rule: '#8a2747' },
  { word: 'HOSTEL', ground: '#2c5e8f', ink: '#ffffff', rule: '#9fd0ff' },
  { word: 'GAMES', ground: '#1b1d3a', ink: '#5ef0d2', rule: '#5ef0d2' },
  { word: 'TAILOR', ground: '#5b4636', ink: '#f2e6d0', rule: '#c9a56a' },
  { word: 'OPTICIAN', ground: '#ffffff', ink: '#222a33', rule: '#d33b3b' },
  { word: 'GRILL', ground: '#2b1a12', ink: '#ff9d3b', rule: '#ff9d3b' },
];

/**
 * Sizes, metres, and the share of shops that put each sign up. A blade
 * stands off the wall at one end of the shop, above the canopy; the
 * upstairs signs sit across the floors above, one or two per shop.
 */
export const FACADE_SIGNS = {
  blade: {
    share: 0.92,
    /** A front this wide or wider hangs a second blade at its other end. */
    pairFrom: 11,
    /** Out from the wall, edge nearest it. */
    gap: 0.22,
    /** How far it reaches out, and its thickness. */
    reach: 0.78,
    thick: 0.12,
    /** Tall, by a roll between these. */
    minTall: 2.8,
    maxTall: 4.4,
    /** Its foot, above the podium top. */
    lift: 0.5,
    /** Kept this far in from the end of the front. */
    inset: 0.55,
  },
  upstairs: {
    /** Share of shops with a sign on the floor above, and on the one above that. */
    first: 0.9,
    second: 0.65,
    /** Panel height and the widest it grows. */
    tall: 0.72,
    wide: 3.4,
    /** Proud of the wall. */
    proud: 0.09,
    /** Up from the floor's slab. */
    lift: 2.05,
    /** A front this wide or wider has two trades on a floor. */
    pairFrom: 12,
  },
  /** Fabric awnings over part of the shop glass, under the glass canopy. */
  awning: {
    share: 0.6,
    /** Its top edge at the wall, metres up. */
    top: 3.92,
    /** How far it reaches out and drops to its front edge. */
    reach: 1.15,
    drop: 0.62,
    /** The valance hanging from the front edge. */
    valance: 0.24,
    widest: 6.5,
  },
  /** The shop's own fascia over its glass, proud of the band, metres. */
  fascia: { widest: 5.4, tallest: 0.95, proud: 0.14 },
  /** Edges and the arms a blade hangs from. */
  edge: '#26282c',
  /** How much brighter the panels burn at full night than by day. */
  nightGain: 1.8,
} as const;
