/**
 * The maker's enamel colour, read from its brand-bible mark: the palette
 * colour of the mark's second fill. It tints the car's accent trims. The mark
 * itself is never drawn on a car: no vehicle wears an emblem. (Road traffic in
 * `world/vehicle/fleet.ts` now wears its maker's badge: DECISIONS.md, 16 Dec 2026.)
 */

import type { VehicleMaker } from '@roomate/content';

/** The enamel's colour: the maker's palette colour for the mark's second fill. */
export function inlayColour(maker: VehicleMaker): string {
  const metal = maker.badge.shapes[0]?.fill;
  const fill = maker.badge.shapes.find((s) => s.fill !== metal)?.fill ?? 'accent';
  return maker.palette[fill];
}
