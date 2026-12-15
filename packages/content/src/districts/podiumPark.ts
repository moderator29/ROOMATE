/**
 * Terrace Gardens, the podium park (ref 03): a pool deck raised a storey
 * on a podium, a broad stair of timber seats falling from it to the park,
 * sinuous paths through deep planting, fire-pit circles with chairs, and
 * office towers standing round it all. It is judged from above first.
 * Metres; y up from the park.
 */

export const PODIUM_PARK = {
  podium: { x0: -20, x1: 20, z0: -26, z1: 8, height: 6, corner: 7 },
  pool: { x: -2, z: -10, width: 15, depth: 9, deep: 1.6 },
  /** The stair of seats from the podium's edge down to the park. */
  steps: { x0: -14, x1: 8, count: 12, rise: 0.5, tread: 1.35, stairX0: 8, stairX1: 11 },
  /** The sunbed rows on the deck. */
  sunbeds: [
    { x: -16, zFrom: -23, zTo: 4, every: 1.6, turn: 1 },
    { x: 14.5, zFrom: -23, zTo: -2, every: 1.6, turn: -1 },
    { z: -23.5, xFrom: -12, xTo: 10, every: 1.6 },
  ],
  /** Fire-pit circles in the park: centre and radius. */
  circles: [
    { x: -30, z: 6, r: 6 },
    { x: 30, z: 40, r: 6.5 },
    { x: -34, z: 44, r: 5 },
  ],
  /** Towers round the park: footprint and storeys. */
  towers: [
    { x0: -95, x1: -45, z0: -110, z1: -50, storeys: 14 },
    { x0: -30, x1: 40, z0: -120, z1: -60, storeys: 11 },
    { x0: 55, x1: 105, z0: -100, z1: -30, storeys: 16 },
    { x0: 70, x1: 115, z0: 0, z1: 60, storeys: 9 },
    { x0: -110, x1: -65, z0: -20, z1: 40, storeys: 12 },
  ],
  storey: 3.8,
  fog: { near: 250, far: 2400 },
} as const;
