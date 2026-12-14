/**
 * Street sections, named and chosen by district (W-18 in `docs/IDEAS.md`).
 *
 * A section is the street cut across: the strips from one building line to
 * the other, each with a width, a surface and a level. The boulevard, the
 * estate road and the pedestrian street are different places because their
 * sections differ, not because their buildings do.
 *
 * Widths follow `docs/design/DISTRICT-KITS.md` (Market Row 18 m, Larkhill
 * 14 m, the Old Lanes 10 m, Hillcrest a 9 m loop road) and the board's
 * boulevard: pavement, cycle lane, verge, carriageway, median. The kerb is
 * 0.14 m with a 0.3 m edge stone everywhere (kit cards §1).
 *
 * Lane 21 owns the road kit and Lane 2 the layout. This file is a new module
 * for them to adopt: `docs/design/recs/W-18.md`.
 */

import type { RecsSurfaceId } from './surfaces.js';

export type StripKind =
  'pavement' | 'cycle' | 'verge' | 'parking' | 'carriageway' | 'median' | 'paved-band' | 'swale';

export interface SectionStrip {
  readonly kind: StripKind;
  /** Metres across. */
  readonly width: number;
  readonly surface: RecsSurfaceId;
  /** True for strips a raccoon walks on at pavement level, above the kerb. */
  readonly raised: boolean;
}

export type SectionLamp = 'column-tall' | 'column-warm' | 'bollard-light' | 'lantern-post' | 'none';
export type SectionTree = 'street-young' | 'plane-mature' | 'palm' | 'pine' | 'hedgerow' | 'none';
export type CentreLine = 'dashed' | 'solid' | 'none';

export interface SectionFurniture {
  readonly lamp: SectionLamp;
  /** Metres between lamps along the street. */
  readonly lampEvery: number;
  readonly tree: SectionTree;
  readonly treeEvery: number;
  /** Benches and bins per hundred metres. */
  readonly benchesPer100: number;
  readonly binsPer100: number;
  /** Bollards along the kerb, metres apart; 0 for none. */
  readonly bollardEvery: number;
  /** Cycle hoops per hundred metres. */
  readonly hoopsPer100: number;
}

export interface StreetSectionDef {
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  /** The strips from one building line to the other. */
  readonly strips: readonly SectionStrip[];
  readonly centreLine: CentreLine;
  /** Whether the street has zebra crossings with dropped kerbs and tactile paving. */
  readonly crossings: boolean;
  /** Whether vehicles use it at all. */
  readonly vehicles: boolean;
  /** An arrival loop with a planted island where the street ends. */
  readonly arrivalLoop: boolean;
  readonly furniture: SectionFurniture;
}

/** Shared by every section (kit cards §1). */
export const SECTION_KERB = {
  /** Metres the pavement stands above the carriageway. */
  height: 0.14,
  /** Width of the edge stone. */
  stone: 0.3,
  /** A gully in the gutter every this many metres. */
  drainEvery: 20,
  /** Lane line: metres of paint, then metres of gap. */
  dash: 3,
  dashGap: 6,
  /** Zebra stripe width and gap. */
  zebraStripe: 0.5,
  zebraGap: 0.5,
  /** Depth of the tactile strip at a crossing. */
  tactileDepth: 0.8,
  /** The narrowest a walked strip may be. */
  minFootway: 1.8,
} as const;

const strip = (
  kind: StripKind,
  width: number,
  surface: RecsSurfaceId,
  raised: boolean,
): SectionStrip => ({
  kind,
  width,
  surface,
  raised,
});

export const STREET_SECTIONS: readonly StreetSectionDef[] = [
  {
    id: 'boulevard',
    name: 'Boulevard',
    line: 'Two carriageways, a planted median, a red cycle lane each side.',
    strips: [
      strip('pavement', 4.5, 'pavingStone', true),
      strip('cycle', 2, 'cycleRed', true),
      strip('verge', 1.5, 'lawn', true),
      strip('carriageway', 7, 'asphaltDark', false),
      strip('median', 4, 'lawn', true),
      strip('carriageway', 7, 'asphaltDark', false),
      strip('verge', 1.5, 'lawn', true),
      strip('cycle', 2, 'cycleRed', true),
      strip('pavement', 4.5, 'pavingStone', true),
    ],
    centreLine: 'dashed',
    crossings: true,
    vehicles: true,
    arrivalLoop: false,
    furniture: {
      lamp: 'column-tall',
      lampEvery: 28,
      tree: 'plane-mature',
      treeEvery: 14,
      benchesPer100: 4,
      binsPer100: 3,
      bollardEvery: 0,
      hoopsPer100: 6,
    },
  },
  {
    id: 'high-street',
    name: 'High street',
    line: 'Shops both sides, parking one side, wide slabs to browse on.',
    strips: [
      strip('pavement', 4, 'paving', true),
      strip('parking', 2.4, 'asphaltOld', false),
      strip('carriageway', 7.2, 'asphalt', false),
      strip('pavement', 4.4, 'paving', true),
    ],
    centreLine: 'dashed',
    crossings: true,
    vehicles: true,
    arrivalLoop: false,
    furniture: {
      lamp: 'column-warm',
      lampEvery: 25,
      tree: 'street-young',
      treeEvery: 18,
      benchesPer100: 3,
      binsPer100: 4,
      bollardEvery: 0,
      hoopsPer100: 4,
    },
  },
  {
    id: 'residential-street',
    name: 'Residential street',
    line: 'A quiet road, grass verges, young trees and driveways.',
    strips: [
      strip('pavement', 2, 'concrete', true),
      strip('verge', 1.6, 'lawn', true),
      strip('carriageway', 6.8, 'asphalt', false),
      strip('verge', 1.6, 'lawn', true),
      strip('pavement', 2, 'concrete', true),
    ],
    centreLine: 'none',
    crossings: false,
    vehicles: true,
    arrivalLoop: false,
    furniture: {
      lamp: 'bollard-light',
      lampEvery: 16,
      tree: 'street-young',
      treeEvery: 16,
      benchesPer100: 0,
      binsPer100: 0,
      bollardEvery: 0,
      hoopsPer100: 0,
    },
  },
  {
    id: 'estate-road',
    name: 'Estate road',
    line: 'A dark private road, palms on the verge, an arrival loop.',
    strips: [
      strip('verge', 3, 'lawn', true),
      strip('pavement', 1.8, 'setts', true),
      strip('carriageway', 6, 'asphaltDark', false),
      strip('verge', 3.2, 'lawn', true),
    ],
    centreLine: 'none',
    crossings: false,
    vehicles: true,
    arrivalLoop: true,
    furniture: {
      lamp: 'bollard-light',
      lampEvery: 12,
      tree: 'palm',
      treeEvery: 10,
      benchesPer100: 0,
      binsPer100: 0,
      bollardEvery: 0,
      hoopsPer100: 0,
    },
  },
  {
    id: 'old-lane',
    name: 'Old lane',
    line: 'One way, patched, cobbled gutters and big old trees.',
    strips: [
      strip('pavement', 1.9, 'paving', true),
      strip('parking', 2, 'setts', false),
      strip('carriageway', 4.2, 'asphaltOld', false),
      strip('pavement', 1.9, 'paving', true),
    ],
    centreLine: 'none',
    crossings: false,
    vehicles: true,
    arrivalLoop: false,
    furniture: {
      lamp: 'lantern-post',
      lampEvery: 32,
      tree: 'plane-mature',
      treeEvery: 22,
      benchesPer100: 1,
      binsPer100: 1,
      bollardEvery: 0,
      hoopsPer100: 2,
    },
  },
  {
    id: 'pedestrian-street',
    name: 'Pedestrian street',
    line: 'No cars: long paved bands, trees in planters, places to sit.',
    strips: [
      strip('pavement', 4, 'pavingStone', true),
      strip('paved-band', 1, 'setts', true),
      strip('pavement', 6, 'pavers', true),
      strip('paved-band', 1, 'setts', true),
      strip('pavement', 4, 'pavingStone', true),
    ],
    centreLine: 'none',
    crossings: false,
    vehicles: false,
    arrivalLoop: false,
    furniture: {
      lamp: 'column-warm',
      lampEvery: 18,
      tree: 'street-young',
      treeEvery: 12,
      benchesPer100: 8,
      binsPer100: 4,
      bollardEvery: 2,
      hoopsPer100: 6,
    },
  },
  {
    id: 'country-lane',
    name: 'Country lane',
    line: 'No kerb, no paint: a narrow road between grass and hedgerow.',
    strips: [
      strip('verge', 3.5, 'lawn', false),
      strip('swale', 1, 'gravel', false),
      strip('carriageway', 4.6, 'asphaltOld', false),
      strip('pavement', 1.8, 'gravel', false),
      strip('verge', 3.1, 'lawn', false),
    ],
    centreLine: 'none',
    crossings: false,
    vehicles: true,
    arrivalLoop: false,
    furniture: {
      lamp: 'none',
      lampEvery: 0,
      tree: 'pine',
      treeEvery: 9,
      benchesPer100: 1,
      binsPer100: 0,
      bollardEvery: 0,
      hoopsPer100: 0,
    },
  },
];

/**
 * Which sections a district is built from: its main street and its side
 * street. Every district name in `docs/design/DISTRICT-KITS.md` is here.
 */
export const DISTRICT_SECTIONS: Readonly<
  Record<string, { readonly main: string; readonly side: string }>
> = {
  'market-row': { main: 'high-street', side: 'old-lane' },
  lampside: { main: 'high-street', side: 'pedestrian-street' },
  'the-green': { main: 'country-lane', side: 'pedestrian-street' },
  larkhill: { main: 'residential-street', side: 'residential-street' },
  'old-lanes': { main: 'old-lane', side: 'old-lane' },
  hillcrest: { main: 'estate-road', side: 'estate-road' },
  'tower-quay': { main: 'boulevard', side: 'pedestrian-street' },
  'ring-road': { main: 'boulevard', side: 'high-street' },
  saltmere: { main: 'high-street', side: 'pedestrian-street' },
};

export function streetSection(id: string): StreetSectionDef | undefined {
  return STREET_SECTIONS.find((section) => section.id === id);
}
