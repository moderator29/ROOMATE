/**
 * Where everything on the airport's landside stands, shared by the
 * buildings (`Landside.tsx`) and the traffic that moves among them.
 */

/** The plan of the landside, in metres: x east, z south. */
export const LANDSIDE = {
  /** The two wings of the head-house, either side of the hall. */
  wings: [
    { from: -72, to: -2 },
    { from: 52, to: 122 },
  ],
  wingZ: [30, 54] as const,
  wingEaves: 13,
  wingRise: 5,
  /** The kerb canopy over the doors, and the forecourt under it. */
  canopy: { from: -72, to: 122, z0: 37, z1: 46, y: 6.5 },
  forecourt: [34, 48] as const,
  /** The cab stand let into the kerb before the hall's doors, at the road's own height. */
  cabStand: { x0: 4, x1: 12.6, z0: 45.6, cab: { x: 8.4, z: 46.95 } },
  /** The road: kerb lanes, the planted median, the through lanes. */
  roadX: [-420, 520] as const,
  kerbRoad: [48, 60] as const,
  median: [60, 64] as const,
  throughRoad: [64, 76] as const,
  /** The monorail viaduct, its deck height, and the station on it. */
  monorailZ: 84,
  monorailDeck: 9.5,
  monorailX: [-420, 520] as const,
  station: { from: 2, to: 62 },
  /** The car parks: a multi-storey to the east, an open one to the west. */
  garage: { x0: 70, x1: 190, z0: 98, z1: 150, decks: 5, storey: 3.2 },
  openPark: { x0: -190, x1: -30, z0: 98, z1: 150 },
  /** The rail link: the track, and the platform beside it. */
  railZ: 172,
  railX: [-1400, 1400] as const,
  platform: { from: -70, to: 130, z0: 164, z1: 169 },
  /** The control tower, west of the open car park. */
  tower: { x: -250, z: 118, shaft: 54 },
} as const;
