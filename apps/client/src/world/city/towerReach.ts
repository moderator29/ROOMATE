/**
 * Which towers are only ever skyline: further from every building of the
 * district than a tier draws relief to (`GRAPHICS_TIERS.towerReliefM`).
 */

import type { DistrictLayout, TowerBox } from '@roomate/world';

/** Decided from where a player can be, not where they are, so no tower changes as they walk. */
export function beyondReach(
  layout: Pick<DistrictLayout, 'buildings'>,
  metres: number,
): (box: TowerBox) => boolean {
  const xs = layout.buildings.map((b) => b.x);
  const zs = layout.buildings.map((b) => b.z);
  const [minX, maxX] = [Math.min(...xs), Math.max(...xs)];
  const [minZ, maxZ] = [Math.min(...zs), Math.max(...zs)];
  return (box) => {
    /* From the box's nearest wall, so a wide tower counts from its near side. */
    const x = Math.max(minX - box.maxX, 0, box.minX - maxX);
    const z = Math.max(minZ - box.maxZ, 0, box.minZ - maxZ);
    return Math.hypot(x, z) > metres;
  };
}
