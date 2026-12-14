/**
 * Two kinds of slot a building module carries: planters and lights.
 *
 * W-03: in every architecture reference the planting is part of the
 * building. A facade module declares where a planter is (a balcony trough, a
 * slab-edge planter, a roof bed, a podium bed) and how big; the planting lane
 * fills it by climate band. Neither lane edits the other's files — the same
 * bargain as the shopfront slot (R-31).
 *
 * W-05: a module declares where its lights are (soffit downlight, step
 * light, wall washer, pool light, tree uplight). Each is drawn as a glowing
 * point and a card of light on the surface it lights; only the few nearest
 * the camera become real lights, and only on the high tier.
 *
 * Adoption notes: `docs/design/recs/W-03.md`, `docs/design/recs/W-05.md`.
 */

import type { LotLights, LotPlanting } from './lots.js';
import type { RecsSurfaceId } from './surfaces.js';

export type PlanterSlotKind = 'balcony-trough' | 'slab-edge' | 'roof-bed' | 'podium-bed';

export interface PlanterSlot {
  readonly kind: PlanterSlotKind;
  /** Centre of the soil's top surface, metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly length: number;
  readonly width: number;
  readonly rotY: number;
}

export type RecsClimateBand = 'temperate' | 'tropical' | 'pine';

export type PlantKind =
  | 'box-shrub'
  | 'grass-tuft'
  | 'trailing'
  | 'fern'
  | 'broadleaf'
  | 'dwarf-palm'
  | 'flowering'
  | 'dwarf-pine'
  | 'small-tree';

export interface PlanterFill {
  /** Plants repeated along the slot, in this order. */
  readonly plants: readonly PlantKind[];
  /** Metres between plants. */
  readonly spacing: number;
}

/** The trough itself: wall thickness and how far the soil sits below the rim. */
export const PLANTER_BOX = { wall: 0.06, depth: 0.45, soilDrop: 0.05 } as const;

/** What grows in each kind of slot, in each climate band. Every pair is filled. */
export const PLANTER_FILLS: Readonly<
  Record<RecsClimateBand, Record<PlanterSlotKind, PlanterFill>>
> = {
  temperate: {
    'balcony-trough': { plants: ['trailing', 'flowering', 'grass-tuft'], spacing: 0.55 },
    'slab-edge': { plants: ['box-shrub', 'grass-tuft', 'trailing'], spacing: 0.7 },
    'roof-bed': { plants: ['grass-tuft', 'flowering', 'box-shrub', 'small-tree'], spacing: 1.1 },
    'podium-bed': { plants: ['small-tree', 'box-shrub', 'flowering', 'grass-tuft'], spacing: 1.4 },
  },
  tropical: {
    'balcony-trough': { plants: ['fern', 'trailing', 'broadleaf'], spacing: 0.55 },
    'slab-edge': { plants: ['broadleaf', 'fern', 'trailing'], spacing: 0.7 },
    'roof-bed': { plants: ['dwarf-palm', 'broadleaf', 'fern', 'flowering'], spacing: 1.1 },
    'podium-bed': { plants: ['dwarf-palm', 'broadleaf', 'fern', 'broadleaf'], spacing: 1.3 },
  },
  pine: {
    'balcony-trough': { plants: ['grass-tuft', 'dwarf-pine', 'fern'], spacing: 0.6 },
    'slab-edge': { plants: ['dwarf-pine', 'grass-tuft', 'fern'], spacing: 0.75 },
    'roof-bed': { plants: ['dwarf-pine', 'grass-tuft', 'fern', 'small-tree'], spacing: 1.1 },
    'podium-bed': { plants: ['small-tree', 'dwarf-pine', 'grass-tuft', 'fern'], spacing: 1.4 },
  },
};

/** The climate band a lot's planting set belongs to. */
export const PLANTING_BAND: Readonly<Record<LotPlanting, RecsClimateBand>> = {
  'temperate-lawn': 'temperate',
  'cottage-mixed': 'temperate',
  'podium-trough': 'temperate',
  'palm-formal': 'tropical',
  'tropical-broadleaf': 'tropical',
  'pine-natural': 'pine',
};

export type LightSlotKind =
  'soffit-downlight' | 'step-light' | 'wall-washer' | 'pool-light' | 'tree-uplight' | 'lamp-head';

export interface LightSlot {
  readonly kind: LightSlotKind;
  /** The fixture, metres. */
  readonly x: number;
  readonly y: number;
  readonly z: number;
  /** Height of the surface the light falls on (the ground, a deck, the water). */
  readonly floor: number;
}

export interface LightSlotDef {
  /** The glowing fixture. */
  readonly glow: RecsSurfaceId;
  readonly fixture: number;
  /** The card of light on the floor, and how wide it is. */
  readonly card: 'cardWarm' | 'cardCool' | 'cardPool';
  readonly cardDiameter: number;
  /** The real light it becomes when it is one of the nearest, on the high tier. */
  readonly colour: string;
  readonly intensity: number;
  readonly reach: number;
}

export const LIGHT_SLOTS: Readonly<Record<LightSlotKind, LightSlotDef>> = {
  'soffit-downlight': {
    glow: 'glowWarm',
    fixture: 0.14,
    card: 'cardWarm',
    cardDiameter: 2.6,
    colour: '#ffb466',
    intensity: 9,
    reach: 7,
  },
  'step-light': {
    glow: 'glowWarm',
    fixture: 0.1,
    card: 'cardWarm',
    cardDiameter: 1.3,
    colour: '#ffb466',
    intensity: 3,
    reach: 3,
  },
  'wall-washer': {
    glow: 'glowLamp',
    fixture: 0.12,
    card: 'cardWarm',
    cardDiameter: 2.2,
    colour: '#ffd9a0',
    intensity: 6,
    reach: 5,
  },
  'pool-light': {
    glow: 'glowPool',
    fixture: 0.22,
    card: 'cardPool',
    cardDiameter: 4.2,
    colour: '#7ff0ee',
    intensity: 8,
    reach: 7,
  },
  'tree-uplight': {
    glow: 'glowLamp',
    fixture: 0.14,
    card: 'cardWarm',
    cardDiameter: 1.8,
    colour: '#ffd9a0',
    intensity: 6,
    reach: 6,
  },
  'lamp-head': {
    glow: 'glowLamp',
    fixture: 0.3,
    card: 'cardWarm',
    cardDiameter: 7,
    colour: '#ffd9a0',
    intensity: 14,
    reach: 12,
  },
};

/** Which fixtures a lot's light set is made of. */
export const LOT_LIGHT_SETS: Readonly<Record<LotLights, readonly LightSlotKind[]>> = {
  'porch-path': ['soffit-downlight', 'step-light'],
  'soffit-downlights': ['soffit-downlight'],
  'step-and-wash': ['step-light', 'wall-washer'],
  'garden-uplights': ['tree-uplight', 'wall-washer'],
  'lobby-glow': ['soffit-downlight', 'wall-washer'],
  'lantern-warm': ['lamp-head', 'step-light'],
};

export type LightTier = 'low' | 'mid' | 'high';

/**
 * How many slots become real lights, by tier. Cards and glowing fixtures are
 * drawn on every tier and cost no light at all.
 */
export const LIGHT_TIER_REAL: Readonly<Record<LightTier, number>> = { low: 0, mid: 0, high: 6 };

/**
 * The blue hour. Sunset, then about twenty sim minutes in which the sky is
 * deep blue, the horizon still glows and every lamp is on, before full night.
 */
export const BLUE_HOUR = {
  /** The hour the sun is gone and the blue hour starts. */
  sunsetHour: 19,
  /** Sim minutes from sunset to full night. */
  minutes: 20,
  /** Sim minutes before sunset over which the lamps come up. */
  lampLeadMinutes: 12,
  /** The sky at the middle of the blue hour: zenith, mid-sky, horizon glow. */
  zenith: '#1d2c5a',
  sky: '#3b5a9a',
  horizon: '#f0a070',
  /** The cool fill that keeps walls readable when the sun is gone. */
  fill: '#9aa9cc',
  fillStrength: 1.3,
  /** Ground bounce under the blue sky. */
  ground: '#5a5a68',
  /** The last of the sun, low and warm, fading through the hour. */
  ember: '#ff9c5e',
  emberStrength: 0.55,
  /** How far lit windows and lamps are turned up at the middle of the hour, 0 to 1. */
  glow: 1,
} as const;
