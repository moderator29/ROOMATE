/**
 * Riverside, laid out: where every district sits, how big it is, what it is
 * for and who fills it.
 *
 * Lane 2 owns the layout (`docs/BUILD-FLOW.md`). Every other table that names
 * a district's place on the map reads it from here: `SEED_PLACES` takes each
 * district's position and size, and the Tailway's district centres
 * (`rail/network.ts`) are held to it by `riverside-layout.test.ts`. City
 * metres, origin at the middle of Market Row, +x east, +z south, the same
 * axes as the district generator.
 *
 * The plan, in one paragraph. Market Row is the middle. The Ring Road runs
 * round it, and Riverside Central sits where the ring meets the east side,
 * with the bus station beside it. East of the ring is Tower Quay, the towers,
 * on the river's quay; south-east is Lampside, the night; between them and
 * the ring, Silk Walk, the street with no cars. North, over the ring, are the
 * Old Lanes on the river, with The Green west of them and the Waterfront and
 * its harbour east. South-west is Larkhill, family houses; south, Hillcrest on
 * the rise, and past it Linden Gate, the walled villas. Airport Edge, the
 * terminal, is out east past the towers, at the end of the Glide.
 */

export type DistrictCharacter =
  | 'high-street'
  | 'transport-hub'
  | 'towers-and-plazas'
  | 'nightlife'
  | 'pedestrian-retail'
  | 'old-town'
  | 'park-and-lake'
  | 'waterfront'
  | 'family-homes'
  | 'hillside-homes'
  | 'gated-villas'
  | 'airport';

export interface DistrictPlot {
  /** The last part of its address: `mainland/riverside/<id>`. */
  readonly id: string;
  readonly name: string;
  /** Twelve words or fewer. Says what it is; never "coming soon". */
  readonly line: string;
  /** Centre, in city metres. */
  readonly centre: { readonly x: number; readonly z: number };
  readonly size: { readonly width: number; readonly depth: number };
  readonly character: DistrictCharacter;
  /** `open` is built and walked; `listed` is drawn and named, never offered. */
  readonly status: 'open' | 'listed';
  /** The lanes that build what stands in it, beyond Lane 2's ground and light. */
  readonly filledBy: readonly number[];
  /** The reference frames it is built to, under `docs/refs/benchmark/`. */
  readonly references: readonly string[];
}

/** The whole city, wide enough to hold the airport out east. */
export const RIVERSIDE_BOUNDS = { width: 3600, depth: 2400 } as const;

/**
 * Districts never touch: a gap of at least this many metres is left between
 * any two, for the roads, verges and planting that join them.
 */
export const DISTRICT_GAP_M = 10;

export const RIVERSIDE_DISTRICTS: readonly DistrictPlot[] = [
  {
    id: 'market-row',
    name: 'Market Row',
    line: 'Shops below, flats above, stalls at the end.',
    centre: { x: 0, z: 0 },
    size: { width: 236, depth: 150 },
    character: 'high-street',
    status: 'open',
    filledBy: [10, 11, 21],
    references: ['2026-12-14-quality-bar/ref-residential-street.jpg'],
  },
  {
    id: 'ring-road',
    name: 'The Ring Road',
    line: 'Riverside Central, the bus station, and traffic all night.',
    centre: { x: 190, z: 30 },
    size: { width: 110, depth: 160 },
    character: 'transport-hub',
    status: 'listed',
    filledBy: [10, 12, 14, 21],
    references: ['2026-12-14-quality-bar/ref-downtown-crossing.jpg'],
  },
  {
    id: 'tower-quay',
    name: 'Tower Quay',
    line: 'Glass towers, stone plazas and a quay on the river.',
    centre: { x: 450, z: 60 },
    size: { width: 260, depth: 200 },
    character: 'towers-and-plazas',
    status: 'listed',
    filledBy: [10, 11, 20, 21],
    references: [
      '2026-12-14-quality-bar/ref-skyline-boulevard.jpg',
      '2026-12-14-quality-bar/ref-plaza-signage.jpg',
    ],
  },
  {
    id: 'silk-walk',
    name: 'Silk Walk',
    line: 'A street with no cars: shops, cafes and benches.',
    centre: { x: 220, z: -125 },
    size: { width: 110, depth: 60 },
    character: 'pedestrian-retail',
    status: 'listed',
    filledBy: [10, 11],
    references: ['2026-12-14-next-gen/ref-pedestrian-retail-street-dusk.jpg'],
  },
  {
    id: 'lampside',
    name: 'Lampside',
    line: 'Clubs, bars, live music and late food. Being built.',
    centre: { x: 380, z: -260 },
    size: { width: 220, depth: 160 },
    character: 'nightlife',
    status: 'listed',
    filledBy: [10, 11, 13],
    references: [
      '2026-12-14-next-gen/ref-nightlife-boulevard-neon-facades.jpg',
      '2026-12-14-next-gen/ref-nightclub-district-signage.jpg',
    ],
  },
  {
    id: 'old-lanes',
    name: 'The Old Lanes',
    line: 'Brick lanes, old warehouses and a landing on the river.',
    centre: { x: -60, z: 330 },
    size: { width: 240, depth: 200 },
    character: 'old-town',
    status: 'listed',
    filledBy: [10, 11],
    references: ['2026-12-14-quality-bar/ref-night-corner-cafe.jpg'],
  },
  {
    id: 'the-green',
    name: 'The Green',
    line: 'Parks, water and benches. Opens after Lampside.',
    centre: { x: -420, z: 300 },
    size: { width: 300, depth: 200 },
    character: 'park-and-lake',
    status: 'listed',
    filledBy: [18, 28],
    references: ['2026-12-14-architecture-interiors/ref-community-clubhouse-pool-park.jpg'],
  },
  {
    id: 'waterfront',
    name: 'The Waterfront',
    line: 'The harbour, the ferry pier and a strip of beach.',
    centre: { x: 390, z: 440 },
    size: { width: 240, depth: 200 },
    character: 'waterfront',
    status: 'listed',
    filledBy: [14, 18],
    references: ['2026-12-14-architecture-interiors/ref-lake-resort-pool.jpg'],
  },
  {
    id: 'larkhill',
    name: 'Larkhill',
    line: 'Family houses, hedges and driveways, a short ride out.',
    centre: { x: -360, z: -160 },
    size: { width: 280, depth: 280 },
    character: 'family-homes',
    status: 'listed',
    filledBy: [10, 28],
    references: ['2026-12-14-high-gen/ref-modern-duplex-street.jpg'],
  },
  {
    id: 'hillcrest',
    name: 'Hillcrest',
    line: 'Stone, glass and very quiet neighbours on the rise.',
    centre: { x: 60, z: -440 },
    size: { width: 280, depth: 260 },
    character: 'hillside-homes',
    status: 'listed',
    filledBy: [10, 28],
    references: ['2026-12-14-architecture-interiors/ref-residential-tower-boulevard.jpg'],
  },
  {
    id: 'villa-estate',
    name: 'Linden Gate',
    line: 'Walled villas, roof terraces and a gatehouse that checks.',
    centre: { x: -80, z: -720 },
    size: { width: 300, depth: 260 },
    character: 'gated-villas',
    status: 'listed',
    filledBy: [10, 28],
    references: [
      '2026-12-14-next-gen/ref-gated-villa-estate-aerial.jpg',
      '2026-12-14-architecture-interiors/ref-walled-villa-compound.jpg',
    ],
  },
  /*
   * Lane 1's terminal district, built and open (`city/places.ts`
   * AIRPORT_DISTRICT), out east where the Glide's viaduct is built to
   * (ruled 14 December: the rail plan's site wins).
   */
  {
    id: 'airport-edge',
    name: 'Airport Edge',
    line: 'Runways, hangars and the long glass terminal.',
    centre: { x: 1400, z: 150 },
    size: { width: 320, depth: 220 },
    character: 'airport',
    status: 'open',
    filledBy: [1, 10, 14],
    references: ['2026-12-14-next-gen/ref-airport-tower-terminal-rail-carpark.jpg'],
  },
];

/**
 * The Ring Road: an ellipse round Market Row, in city metres. Riverside
 * Central stands on its east side, where it crosses the hub.
 */
export const RING_ROAD = {
  centre: { x: 0, z: 0 },
  radiusX: 185,
  radiusZ: 165,
  carriagewayM: 14,
} as const;

/**
 * The river, west to east, as its centre line in city metres. It runs under
 * The Green and the Old Lanes to the harbour, turns up between the Ring Road
 * and Tower Quay, bends round the quay's north side, where it is at its widest
 * and a player can stand at the rail (`QUAY_PLAN.river`), and leaves to the
 * north-east, clear of the airport. Until 22 December it passed south of
 * Tower Quay, where nobody could have seen it from the quay: built ground wins.
 */
export const RIVER = {
  widthM: 46,
  course: [
    { x: -1800, z: 450 },
    { x: -800, z: 468 },
    { x: -390, z: 412 },
    { x: -40, z: 452 },
    { x: 230, z: 452 },
    { x: 362, z: 408, widthM: 74 },
    { x: 338, z: 300 },
    { x: 282, z: 196, widthM: 42 },
    { x: 268, z: 78, widthM: 40 },
    { x: 296, z: -8, widthM: 56 },
    { x: 380, z: -29, widthM: 78 },
    { x: 610, z: -29, widthM: 78 },
    { x: 760, z: -84, widthM: 58 },
    { x: 880, z: -250 },
    { x: 1010, z: -430 },
    { x: 1800, z: -620 },
  ] as readonly { readonly x: number; readonly z: number; readonly widthM?: number }[],
} as const;

/** Riverside Central, the hall every line meets at, in city metres. */
export const RIVERSIDE_CENTRAL_SITE = { x: 180, z: 0 } as const;

export function districtPlot(id: string): DistrictPlot | undefined {
  return RIVERSIDE_DISTRICTS.find((plot) => plot.id === id);
}
