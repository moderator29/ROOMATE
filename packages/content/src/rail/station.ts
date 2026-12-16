/**
 * Riverside Central, measured: the hub every other station is built to
 * (`docs/design/TRAIN.md` §5.1).
 *
 * Metres, in the station's own frame: x runs along the platforms (east is
 * +x), z runs from the tracks (negative) to the street (positive), y is up.
 * The hall's street face is z = 0. The world draws what this says and never
 * keeps a second copy of a number.
 *
 * The look follows BUILD-FLOW ruling 1 (flat or gently curved roofs with
 * thin dark edges, timber-look soffits, a charcoal stone base, black
 * mullions, real glass with a visible inside) and the founder's reference
 * `ref-airport-terminal-monorail-viaduct.jpg` (a pale ribbed metal roof over
 * a glass hall).
 */

export const RIVERSIDE_CENTRAL = {
  hall: {
    length: 64,
    depth: 26,
    /** Eaves on the street side, and the crown of the curved roof. */
    eaves: 11,
    crown: 14,
    /** The roof oversails the street face as a canopy this far. */
    canopy: 7,
    plinth: 0.9,
    /** Curtain-wall bay and the transom height. */
    bay: 3,
    transom: 4.5,
    mullion: 0.12,
    columnSpacing: 12,
  },
  entrances: {
    /** Centre x of each pair of sliding doors on the street face. */
    at: [-18, 0, 18] as const,
    width: 4.2,
    height: 3.2,
  },
  forecourt: {
    depth: 26,
    width: 96,
    slab: 1.2,
    kerbHeight: 0.14,
    road: 16,
  },
  concourse: {
    /** The gate line, measured back from the street face. */
    gateLineZ: -19,
    gates: 8,
    gateSpacing: 1.1,
    machines: 4,
    benches: 4,
  },
  platforms: {
    length: 110,
    width: 8,
    height: 1.05,
    /** Track centres, two either side of each island. */
    tracks: [-31.4, -42.6, -51.4, -62.6] as const,
    /** Island centres: platforms 3 and 4 (Moss), then 1 and 2 (Copper). */
    islands: [-37, -57] as const,
    tactileWidth: 0.6,
    /** The white safety line, in from the edge. */
    safetyLine: 0.8,
    canopyHeight: 4.6,
    gauge: 1.435,
  },
  train: {
    carLength: 19.5,
    carWidth: 2.85,
    carHeight: 3.7,
    gap: 0.9,
    doorsPerSide: 3,
    doorWidth: 1.4,
    doorHeight: 2.0,
  },
  colours: {
    plinth: '#3a3b3d',
    stone: '#c9c5bc',
    paving: '#9e998f',
    roof: '#e6e8ea',
    soffit: '#a8774a',
    steel: '#f1f2f0',
    mullion: '#1d1f22',
    glass: '#9fb8c4',
    concrete: '#97948c',
    asphalt: '#45474a',
    tactile: '#ecc52b',
    safety: '#f4f4f0',
    ballast: '#6d6a64',
    rail: '#8b8d90',
    sleeper: '#7b7872',
    trainBody: '#f3f4f5',
    trainStripe: '#5f8a4c',
    trainWindow: '#2c3a44',
    boardBody: '#17191b',
    boardText: '#ffb12e',
    signBlue: '#1f3f66',
    interiorLight: '#fff2dc',
  },
} as const;

/**
 * How near a carriage must be for each band of its kit to be drawn, metres
 * from the eye to the car's own box (zero for a rider), by graphics tier.
 * The car's outside (bogies, roof pods, door surrounds) is always drawn;
 * `coarseM` is the inside seen through the glass from along a platform
 * (seats, lit ceiling, cards); `fineM` is what only a rider or someone at
 * the door sees (poles, rails, buttons, straps). Measured on the carriage
 * view at `/rail.html?view=interior`, 15 December: every car of four trains
 * drawn whole was 712k triangles.
 */
export const CARRIAGE_DETAIL = {
  low: { fineM: 8, coarseM: 30 },
  mid: { fineM: 12, coarseM: 45 },
  high: { fineM: 16, coarseM: 60 },
} as const satisfies Record<'low' | 'mid' | 'high', { fineM: number; coarseM: number }>;

/**
 * The city round the station, drawn with the street's own tower kit so the
 * station's blocks wear the same painted facades, copings, roof plant and
 * lit lobbies as the city's (founder's aerial note of 15 December: no
 * plain boxes with a grid of windows).
 */
export const STATION_CITY = {
  /** One storey, metres: the painted tile and every block's height step. */
  storey: 3.5,
  /** The mid-rise families round the station, picked by block. */
  facades: ['residential', 'stone', 'stoneglass', 'residential', 'fins'],
  /** What stands on each mid-rise roof, picked by block. */
  crowns: ['plant', 'band', 'plant', 'fins', 'mast', 'plant'],
  /** Multiplied over each family's colours, so neighbours differ. */
  tints: ['#ffffff', '#efe3d2', '#e8eef2', '#f3ebe0', '#dfe5e8'],
  /** The ground the station's blocks cover; the skyline ring stands past it. */
  bounds: { minX: -152, maxX: 152, minZ: -84, maxZ: 72 },
  /** The skyline's own seed, so it is not the street's skyline. */
  skylineSeed: 'riverside-central-skyline-01',
  /**
   * No skyline tower stands within this many metres (on the ground) of the
   * film's aerial eye, so the opening frame looks over the city, not into
   * the side of a tower under the lens.
   */
  clearOfAerialM: 75,
  /** The pavement round each block, metres out from its walls. */
  pavementM: 4,
  /**
   * The street lamps (16 December: the station should sit in a pool of
   * light): columns down both kerbs of the road and at every block's
   * corners, each with its warm pool on the ground.
   */
  lamps: {
    pitchM: 22,
    reachM: 132,
    poolM: 12,
    /** A tree's lit base in the forecourt and the square. */
    treePoolM: 5,
    pool: '#ffbd70',
    poolOpacity: 0.8,
    headGlow: 4.5,
    /** The warm lights over the forecourt: x positions, height, intensity, reach. */
    forecourt: { xs: [-26, 0, 26], yM: 6.5, intensity: 320, distanceM: 34, colour: '#ffc27a' },
  },
  /** Taxis waiting at the rank, metres along the road. */
  taxis: [21.5, 27.5, 33.5],
} as const;
