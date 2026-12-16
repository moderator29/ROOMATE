/**
 * What grows where: a weighted species list per climate band and setting,
 * the wind each weather brings, and the spacing numbers the placement rules
 * use. `docs/design/LANDSCAPE.md` §3 to §5 explain the choices.
 */

import type { WeatherId } from '../city/crowd.js';
import type { ClimateBand, PlantingSetting, SpeciesId } from './species.js';

export interface WeightedSpecies {
  readonly species: SpeciesId;
  readonly weight: number;
}

type Palette = Readonly<Partial<Record<PlantingSetting, readonly WeightedSpecies[]>>>;

const w = (species: SpeciesId, weight: number): WeightedSpecies => ({ species, weight });

/**
 * The planting palette of each band. A setting that a band does not list
 * falls back to the temperate one (see `plantingPalette`).
 */
export const PLANTING_PALETTES: Readonly<Record<ClimateBand, Palette>> = {
  temperate: {
    street: [w('street-plane', 6), w('field-maple', 3), w('scots-pine', 1)],
    residential: [w('field-maple', 4), w('young-birch', 3), w('flowering-cherry', 2)],
    median: [w('street-plane', 4), w('feather-grass', 3), w('lavender', 2)],
    verge: [w('feather-grass', 4), w('lavender', 3), w('hydrangea', 2), w('round-box', 2)],
    'front-garden': [
      w('young-birch', 4),
      w('field-maple', 3),
      w('flowering-cherry', 2),
      w('snow-spruce', 1),
    ],
    estate: [
      w('field-maple', 3),
      w('young-birch', 3),
      w('scots-pine', 2),
      w('flowering-cherry', 2),
    ],
    park: [w('street-plane', 3), w('field-maple', 3), w('scots-pine', 3), w('flowering-cherry', 1)],
    forest: [w('scots-pine', 5), w('snow-spruce', 3), w('young-birch', 2), w('field-maple', 2)],
    pool: [w('paddle-plant', 3), w('windmill-palm', 2), w('fountain-grass', 2), w('round-box', 1)],
    plaza: [w('windmill-palm', 2), w('street-plane', 2), w('round-box', 2), w('lavender', 1)],
    'roof-terrace': [
      w('young-birch', 2),
      w('feather-grass', 3),
      w('round-box', 2),
      w('paddle-plant', 1),
      w('lavender', 2),
    ],
    balcony: [w('round-box', 3), w('lavender', 3), w('fountain-grass', 2), w('bed-flowers', 2)],
  },
  'warm-coast': {
    street: [w('date-palm', 6), w('street-plane', 2)],
    residential: [w('date-palm', 3), w('windmill-palm', 3), w('flowering-cherry', 1)],
    median: [w('date-palm', 5), w('fountain-grass', 3), w('lavender', 2)],
    verge: [w('fountain-grass', 4), w('lavender', 3), w('round-box', 2), w('paddle-plant', 1)],
    'front-garden': [
      w('windmill-palm', 3),
      w('flowering-cherry', 2),
      w('date-palm', 2),
      w('paddle-plant', 2),
    ],
    estate: [w('date-palm', 4), w('windmill-palm', 3), w('flowering-cherry', 1)],
    park: [w('date-palm', 3), w('street-plane', 3), w('windmill-palm', 2)],
    forest: [w('street-plane', 3), w('windmill-palm', 2), w('date-palm', 2)],
    pool: [w('paddle-plant', 4), w('date-palm', 2), w('windmill-palm', 2), w('fountain-grass', 2)],
    plaza: [w('date-palm', 3), w('windmill-palm', 2), w('round-box', 1)],
    'roof-terrace': [w('paddle-plant', 3), w('windmill-palm', 2), w('fountain-grass', 2)],
    balcony: [w('paddle-plant', 2), w('fountain-grass', 3), w('round-box', 2), w('bed-flowers', 1)],
  },
  'snowy-north': {
    street: [w('field-maple', 3), w('scots-pine', 3), w('snow-spruce', 2)],
    residential: [w('young-birch', 4), w('field-maple', 2), w('snow-spruce', 2)],
    median: [w('snow-spruce', 3), w('feather-grass', 2)],
    verge: [w('feather-grass', 4), w('round-box', 2)],
    'front-garden': [w('snow-spruce', 4), w('young-birch', 3), w('field-maple', 2)],
    estate: [w('snow-spruce', 4), w('scots-pine', 3), w('young-birch', 3)],
    park: [w('snow-spruce', 4), w('scots-pine', 4), w('young-birch', 2)],
    forest: [w('snow-spruce', 6), w('scots-pine', 4), w('young-birch', 2)],
    pool: [w('round-box', 3), w('feather-grass', 2)],
    plaza: [w('snow-spruce', 2), w('round-box', 3)],
    'roof-terrace': [w('feather-grass', 3), w('round-box', 3), w('young-birch', 1)],
    balcony: [w('round-box', 3), w('feather-grass', 2)],
  },
};

/** The hedge each band clips by default, low and tall. */
export const HEDGE_SPECIES: Readonly<
  Record<ClimateBand, { readonly low: SpeciesId; readonly tall: SpeciesId }>
> = {
  temperate: { low: 'box-hedge', tall: 'laurel-hedge' },
  'warm-coast': { low: 'box-hedge', tall: 'laurel-hedge' },
  'snowy-north': { low: 'box-hedge', tall: 'box-hedge' },
};

/** Each region's band. Riverside's districts share one. */
export const REGION_CLIMATE: Readonly<Record<string, ClimateBand>> = {
  riverside: 'temperate',
  saltmere: 'warm-coast',
  whitepine: 'snowy-north',
};

/** The palette for a band and setting, falling back to temperate. */
export function plantingPalette(
  band: ClimateBand,
  setting: PlantingSetting,
): readonly WeightedSpecies[] {
  return PLANTING_PALETTES[band][setting] ?? PLANTING_PALETTES.temperate[setting] ?? [];
}

/**
 * How hard the wind blows, 0 to 1, in each of today's weathers. The wider
 * eleven weathers of `docs/design/WEATHER.md` map onto these until Lane 2
 * exports a wind speed; `windFromSpeed` is ready for that day.
 */
export const WIND_BY_WEATHER: Readonly<Record<WeatherId, number>> = {
  bright: 0.3,
  overcast: 0.55,
  rain: 0.85,
  sleet: 0.75,
};

/** A gale, in metres per second: wind 1. */
export const GALE_MPS = 17;

export function windFromSpeed(metresPerSecond: number): number {
  return Math.max(0, Math.min(1, metresPerSecond / GALE_MPS));
}

/** Spacing and placement numbers the rules read. All metres. */
export const PLANTING_RULES = {
  /** Street trees: centre to centre along a kerb, and its jitter. */
  streetTreeSpacing: 9,
  streetTreeJitter: 0.8,
  /** Nothing stands this close to a junction's corner. */
  cornerClear: 4,
  /** A door's clear circle, beyond its own clearance. */
  doorClear: 2.2,
  /** A driveway or gate opening is kept this much wider than itself. */
  openingMargin: 0.3,
  /** Hedges are drawn in modules about this long. */
  hedgeModule: 1.2,
  /** Verge and bed planting: plants per square metre, and the gap between. */
  bedDensity: 1.4,
  bedMinGap: 0.55,
  /** Garden and park trees: the gap between two crowns' trunks. */
  treeMinGap: 3.2,
  /** How far the size of one plant may move off the mean, either way. */
  sizeVariation: 0.18,
  /** How far a tree may lean off upright, in radians. */
  lean: 0.07,
} as const;

/**
 * The street's tub planter, before the city's ruler scales it: the kit
 * draws the tub and the planting library grows what is in it, so both read
 * the one size.
 */
export const STREET_PLANTER = { width: 0.72, height: 0.38 } as const;
