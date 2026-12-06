/**
 * Market Row, described rather than modelled.
 *
 * Four kilobytes of data that grow into a street of a hundred-odd buildings,
 * identically on every device. The palette is the flat's own
 * (`packages/content/src/palette.ts`) pushed outdoors: the same warm neutrals
 * and greens, so walking out of the front door does not look like walking
 * into another game. Reference 04 for the material language, global 07 for
 * the density only — never for its art, and never for a real place.
 */

import { PALETTE, PROPS } from '../palette.js';
import { HOME_BUILDING, MARKET_BUILDING, MARKET_ROW_ANCHORS, SEED_DISTRICT } from './places.js';

/**
 * Facades: enough variety that a run of buildings never reads as one block.
 *
 * Half of these are the flat's own warm neutrals, so the street belongs to
 * the same game as the room; the other half are the saturated-but-matte
 * colours the founder's neighbourhood references get their life from. No
 * gloss, no gradient: every one is a flat Lambert colour, like the props.
 */
const FACADES = [
  '#d9cdbc',
  '#c9b9a4',
  '#e2d6c2',
  '#bfc9b4',
  '#d6c0a8',
  '#cfd6cc',
  '#c4a98f',
  '#e4dccb',
  '#c86f52',
  '#e0a53f',
  '#6f9f8c',
  '#8aa8c4',
  '#b8577f',
  '#7f9a5a',
] as const;

const ROOFS = [
  '#7d6a58',
  '#6f7a68',
  '#8c6b52',
  '#5f6b63',
  '#9a7f62',
  '#4e6470',
  '#a1553f',
] as const;

const AWNINGS = [PALETTE.fabric, PALETTE.accent, '#5d8f6e', '#c47d3a', '#7f9bb5'] as const;

export const MARKET_ROW = {
  id: SEED_DISTRICT,
  name: 'Market Row',
  kind: 'market' as const,
  /** Change this string and the whole district changes, the same way for all. */
  seed: 'market-row-01',
  grid: {
    blocksX: 4,
    blocksZ: 3,
    blockWidth: 44,
    blockDepth: 34,
    streetWidth: 12,
    pavement: 2.4,
  },
  lots: { minWidth: 7, maxWidth: 13, depth: 11 },
  mix: [
    { archetype: 'shophouse' as const, weight: 42 },
    { archetype: 'tenement' as const, weight: 30 },
    { archetype: 'kiosk' as const, weight: 10 },
    { archetype: 'tower' as const, weight: 8 },
    { archetype: 'hall' as const, weight: 5 },
    { archetype: 'yard' as const, weight: 5 },
  ],
  palette: {
    ground: PALETTE.floorPale,
    road: '#9a9a93',
    pavement: PROPS.steel,
    facades: FACADES,
    roofs: ROOFS,
    trim: PALETTE.trimWhite,
    glass: PROPS.glass,
    awnings: AWNINGS,
    foliage: [PROPS.leaf, PROPS.leafDeep, '#6aa85f'],
  },
  landmarks: [
    {
      id: 'number-14',
      name: 'Number 14',
      archetype: 'tenement' as const,
      anchor: MARKET_ROW_ANCHORS.home,
      floors: 6,
      facade: '#c8b7a0',
      roof: '#6f5a49',
      place: HOME_BUILDING,
      minWidth: 16,
    },
    {
      id: 'market-hall',
      name: 'Market hall',
      archetype: 'hall' as const,
      anchor: MARKET_ROW_ANCHORS.market,
      floors: 1,
      facade: '#e0d3bb',
      roof: '#8c6b52',
      place: MARKET_BUILDING,
      venue: { kind: 'market', ref: 'market-row-market' },
      minWidth: 24,
    },
  ],
  /** Per 100 m of pavement. Tuned by looking at the street, not by theory. */
  dressing: { trees: 5, lamps: 4, benches: 2, bins: 2, cars: 5, planters: 2 },
  pedestrians: 40,
} as const;
