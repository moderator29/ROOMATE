/**
 * The road classes: what a carriageway is made of, kerb to kerb.
 *
 * Widths are real ones. A running lane on a city street is 3.0 to 3.65 m, a
 * parking lane 2.0 to 2.5 m, a cycle lane 1.5 to 2.0 m; a residential
 * pavement is about 2 m and a busy one 3.5 to 4.5 m. The classes are the six
 * road kinds of `docs/design/STREETS.md` §6 (the cul-de-sac is a residential
 * segment ending in a turning head), sized to those numbers rather than to
 * the old district's single 18 m street.
 *
 * **Which side the traffic keeps to: the right** (Lane 12, 14 December;
 * `docs/DECISIONS.md`). The traffic on the Row keeps right
 * (`apps/client/src/world/transit/lanes.ts`), the vehicles are built with
 * the driver on the left (`vehicle/shape.ts`, Lane 19's designs) and bus
 * doors on the right, at the kerb. The classes below are written keeping
 * left, band 0 at the left kerb; `sided` mirrors them for `DRIVE_SIDE`, so
 * looking along a segment, the bands on the kept side carry traffic along it.
 */

import type { CrossBand, RoadClass, RoadClassId } from './types.js';

/** The side of the road traffic keeps to. Lane 12's to change, with the traffic. */
export const DRIVE_SIDE: 'left' | 'right' = 'right';

/** A cross-section written keeping left, turned to the side traffic keeps to. */
function sided(bands: readonly CrossBand[]): readonly CrossBand[] {
  return DRIVE_SIDE === 'left' ? bands : [...bands].reverse();
}

const ALONG = 1 as const;
const AGAINST = -1 as const;
const NONE = 0 as const;

export const ROAD_CLASSES: Readonly<Record<RoadClassId, RoadClass>> = {
  /**
   * The Ring Road: two lanes each way, a planted central reservation and a
   * cycle lane on each side. 19.6 m kerb to kerb, 4 m pavements.
   */
  main: {
    id: 'main',
    bands: sided([
      { kind: 'cycle', width: 1.6, flow: ALONG },
      { kind: 'running', width: 3.5, flow: ALONG },
      { kind: 'running', width: 3.5, flow: ALONG },
      { kind: 'median', width: 2.4, flow: NONE },
      { kind: 'running', width: 3.5, flow: AGAINST },
      { kind: 'running', width: 3.5, flow: AGAINST },
      { kind: 'cycle', width: 1.6, flow: AGAINST },
    ]),
    pavement: 4.0,
    verge: 0,
    cornerRadius: 8,
    centreLine: 'none',
    wear: 0.2,
    speedKmh: 50,
    markedBays: false,
  },
  /** Market Row's kind: one lane each way, parking both sides, a dashed centre. */
  commercial: {
    id: 'commercial',
    bands: sided([
      { kind: 'parking', width: 2.4, flow: NONE },
      { kind: 'running', width: 3.4, flow: ALONG },
      { kind: 'running', width: 3.4, flow: AGAINST },
      { kind: 'parking', width: 2.4, flow: NONE },
    ]),
    pavement: 3.6,
    verge: 0,
    cornerRadius: 5,
    centreLine: 'dashed',
    wear: 0.55,
    speedKmh: 30,
    markedBays: true,
  },
  /**
   * Market Row's own section (Lane 2's 18 m street, kerb where its old kerb
   * was): bus-width running lanes, wide parking and loading both sides,
   * 2.1 m footways. A per-district section, as W-18 asks: data, nothing else.
   */
  /*
   * Cycle lanes since 16 December (the founder's "raccoons on bicycle
   * driving around", ref `intersection-cycle-lanes.png`): kerb, the parked
   * cars' bay (a car stands 1.2 m off the kerb, so its flank is inside
   * 2.3 m), a 1.3 m cycle lane, then a 3.0 m running lane each way. The
   * same 13.2 m kerb to kerb. Sided like every other class, so the arrows
   * and the traffic keep the same side.
   */
  market: {
    id: 'market',
    bands: sided([
      { kind: 'parking', width: 2.3, flow: NONE },
      { kind: 'cycle', width: 1.3, flow: ALONG },
      { kind: 'running', width: 3.0, flow: ALONG },
      { kind: 'running', width: 3.0, flow: AGAINST },
      { kind: 'cycle', width: 1.3, flow: AGAINST },
      { kind: 'parking', width: 2.3, flow: NONE },
    ]),
    pavement: 2.1,
    verge: 0,
    cornerRadius: 4,
    centreLine: 'dashed',
    wear: 0.5,
    speedKmh: 30,
    markedBays: true,
  },
  /**
   * Larkhill's street (`ref-modern-duplex-street.jpg`): no paint down the
   * middle, parking both sides, a grass verge between kerb and footway.
   */
  residential: {
    id: 'residential',
    bands: sided([
      { kind: 'parking', width: 2.1, flow: NONE },
      { kind: 'running', width: 3.0, flow: ALONG },
      { kind: 'running', width: 3.0, flow: AGAINST },
      { kind: 'parking', width: 2.1, flow: NONE },
    ]),
    pavement: 2.0,
    verge: 1.2,
    cornerRadius: 6,
    centreLine: 'none',
    wear: 0.25,
    speedKmh: 30,
    markedBays: false,
  },
  /** The Old Lanes: one-way, parking on one side, narrow footways. */
  side: {
    id: 'side',
    bands: sided([
      { kind: 'running', width: 3.6, flow: ALONG },
      { kind: 'parking', width: 2.1, flow: NONE },
    ]),
    pavement: 1.8,
    verge: 0,
    cornerRadius: 4,
    centreLine: 'none',
    wear: 0.8,
    speedKmh: 20,
    markedBays: false,
  },
  /** Hillcrest's loop: no parking, wide verges, almost new. */
  gated: {
    id: 'gated',
    bands: sided([
      { kind: 'running', width: 3.0, flow: ALONG },
      { kind: 'running', width: 3.0, flow: AGAINST },
    ]),
    pavement: 1.6,
    verge: 2.0,
    cornerRadius: 7,
    centreLine: 'none',
    wear: 0.05,
    speedKmh: 20,
    markedBays: false,
  },
};

/** Kerb to kerb, in metres. */
export function carriagewayWidth(id: RoadClassId): number {
  return ROAD_CLASSES[id].bands.reduce((sum, band) => sum + band.width, 0);
}

/**
 * Which street section a generated district's grid streets are drawn with
 * (ROADS.md §12). Keyed by the district's kind; each section's kerb-to-kerb
 * plus footways must fit the district's own `grid.streetWidth`, which
 * `districtNetwork.test.ts` holds for every district that is wired.
 */
export const ROAD_SECTION_OF_DISTRICT: Readonly<
  Record<
    | 'residential'
    | 'commercial'
    | 'market'
    | 'entertainment'
    | 'business'
    | 'transport'
    | 'recreation',
    RoadClassId
  >
> = {
  residential: 'residential',
  commercial: 'market',
  market: 'market',
  entertainment: 'market',
  business: 'market',
  transport: 'market',
  recreation: 'side',
};
