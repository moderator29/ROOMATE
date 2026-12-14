/**
 * The maker identity kit, as data (Lane 19).
 *
 * What turns any model that meets `docs/design/VEHICLE-CONTRACT.md` into a
 * Solenne, a Torvane or an Ostler: how its paint is lacquered by the
 * maker's tier, how its badge is finished, what its plates and cabin are
 * made of. The maker's own choices (mark, light signature, grille, wheel,
 * paints, cabin colours) are on `VehicleMaker` in `makers.ts`; these are
 * the shared tables those choices are read through. The client applies
 * them with `dressVehicle` (`apps/client/src/world/vehicle/design/identity/`).
 */

import type { MakerTier, PaintFinish } from './makers.js';

/** How each paint finish answers the light: the base coat. */
export const PAINT_FINISHES: Readonly<
  Record<PaintFinish, { metalness: number; roughness: number }>
> = {
  solid: { metalness: 0.0, roughness: 0.24 },
  metallic: { metalness: 0.62, roughness: 0.3 },
  pearl: { metalness: 0.38, roughness: 0.26 },
  matte: { metalness: 0.25, roughness: 0.62 },
};

/**
 * The lacquer over the base coat, by the maker's tier. The founder's brief:
 * "PBR paint with a clearcoat look on mid and high tiers". An entry maker's
 * paint is one plain coat, never glossier than `roughnessFloor`.
 */
export const PAINT_COAT: Readonly<
  Record<MakerTier, { clearcoat: number; clearcoatRoughness: number; roughnessFloor: number }>
> = {
  entry: { clearcoat: 0, clearcoatRoughness: 0, roughnessFloor: 0.34 },
  mid: { clearcoat: 0.8, clearcoatRoughness: 0.09, roughnessFloor: 0.24 },
  high: { clearcoat: 1, clearcoatRoughness: 0.035, roughnessFloor: 0.2 },
};

/** How a maker's badge is made. */
export type BadgeFinish = 'chrome' | 'dark' | 'lit';

/** Plates carry a fleet number and nothing else. Colours are ours, never a real country's. */
export type PlateStyleId = 'private' | 'fleet' | 'service' | 'square';

export interface PlateStyle {
  readonly field: string;
  readonly ink: string;
  readonly border: string;
  readonly widthM: number;
  readonly heightM: number;
}

export const PLATE_STYLES: Readonly<Record<PlateStyleId, PlateStyle>> = {
  private: { field: '#ecece6', ink: '#1e2024', border: '#22242a', widthM: 0.52, heightM: 0.115 },
  fleet: { field: '#dfe6ea', ink: '#1b2a3a', border: '#1b2a3a', widthM: 0.52, heightM: 0.115 },
  service: { field: '#e4ece2', ink: '#1d3324', border: '#1d3324', widthM: 0.52, heightM: 0.115 },
  square: { field: '#ecece6', ink: '#1e2024', border: '#22242a', widthM: 0.24, heightM: 0.17 },
};

/** What the seats are covered in. */
export type Upholstery = 'leather' | 'suede' | 'cloth' | 'vinyl';

export const UPHOLSTERY: Readonly<Record<Upholstery, { roughness: number; sheen: number }>> = {
  leather: { roughness: 0.48, sheen: 0 },
  suede: { roughness: 0.9, sheen: 0.4 },
  cloth: { roughness: 0.85, sheen: 0.2 },
  vinyl: { roughness: 0.35, sheen: 0 },
};
