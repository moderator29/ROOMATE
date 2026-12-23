/**
 * The frontage pass (`docs/SMALL-DETAILS.md` §7 to §9 and §16, the founder's
 * "many many more things, little things … city glow", 15 December): what
 * stands against the shops and in the gutters of the streets the films walk.
 *
 * The road kit owns the furniture line along the kerb (lamps, trees,
 * benches, bins, hoops, bollards: `world/road/furnish.ts`), placed by rule
 * and kept "organized neat". This is the other edge of the pavement: the
 * shop's own strip in front of its glass, where a café puts its tables, a
 * shop its board, a grocer its crates and a block its parcel lockers. And
 * the gutter: the kerb's snow ridge, the wet patches under the lamps, the
 * steam off a drain.
 *
 * Every size is a real one scaled to the city's people, the way
 * `street-furniture.ts` does it: a townsperson stands 1.31 m in world metres
 * where a real adult stands 1.70, so a real café chair is drawn at
 * `FRONTAGE_SCALE` of its catalogue size.
 *
 * Nothing carries a word, a logo or a brand.
 */

import { MATERIAL_LIBRARY } from '../materials/library.js';

/** Real metres to the city's metres: 1.31 m townsperson over a 1.70 m adult. */
export const FRONTAGE_SCALE = 1.31 / 1.7;

/** A rectangle of district metres. */
export interface FrontageArea {
  readonly id: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/**
 * The streets the films walk, where the frontage pass is laid. Elsewhere on
 * the Row the street stays as the road kit leaves it, so the cost is paid
 * where the camera is.
 */
export const FRONTAGE_AREAS: readonly FrontageArea[] = [
  /* Number 14 and its neighbours, both sides of the street. */
  { id: 'hero-corner', minX: -62, maxX: 22, minZ: -8, maxZ: 40 },
  /* Market Row's middle: the market hall, the Short Lease, the Long Room. */
  { id: 'market-row', minX: -8, maxX: 64, minZ: -44, maxZ: 40 },
  /* Fairlight Square and the street across from it, with the Deep End's door. */
  { id: 'fairlight-square', minX: -128, maxX: -60, minZ: -48, maxZ: 26 },
];

export const FRONTAGE = {
  /** Pavement top: the district's slab. */
  surfaceY: 0.14,
  /** From the glass to the middle of what a shop puts by its door, metres. */
  stripM: 0.38,
  /** Kept clear either side of a door, metres along the front. */
  doorClearM: 1.1,
  /** And either side of a counter, with whoever serves, is served and waits. */
  counterClearM: 3,
  /** One in this many shopfronts puts out a café terrace; the rest a board or crates. */
  terraceEvery: 3,
  terrace: {
    /** Tables along the front, and how far apart. */
    tables: 2,
    pitchM: 2.1,
    /** Out from the glass: tucked against it, so the clear lane goes by outside (`PAVEMENT_ROOM`). */
    outM: 0.5,
    /** The parasol: pole height and canopy radius, city metres. */
    parasolH: 1.9,
    parasolR: 1.05,
    /** The patio heater beside the terrace, and its glow. */
    heaterH: 1.75,
    heaterGlow: '#ff9a4a',
    heaterIntensity: 2.2,
    parasol: ['#e9e2d2', '#3d5a52', '#8b4a3c'],
  },
  board: {
    /** The A-board stands this far out and beside the door. */
    outM: 0.4,
    sideM: 1.5,
  },
  crates: {
    /** A stack of produce or delivery crates by the door: how many, how big. */
    sizeM: 0.42,
    heightM: 0.26,
    colours: ['#7a5a3c', '#5e7a8c', '#3f4d44'],
    fruit: ['#d9562f', '#f0a92b', '#8bb04a', '#c7362f', '#e8c34a'],
  },
  lockers: {
    /** A bank of parcel lockers on a blank stretch of wall. */
    columns: 3,
    rows: 4,
    cellM: 0.42,
    depthM: 0.42,
    body: '#3b4148',
    door: '#5b636c',
    screen: '#9fd8e8',
  },
  /** What stands along Number 14's own wall, metres from its door toward the Late Shelf. */
  home: { potsM: 2.6, lockersM: -7.6 },
  bikes: {
    /** Bikes leant on the road kit's hoops: one or two each, some with snow on the saddle. */
    perHoop: 2,
    wheelR: 0.27,
    frame: ['#2f3a40', '#8b3b32', '#4b6a5a', '#c8c2b4', '#23262b'],
  },
  planters: {
    /** A pair of clipped evergreens in pots either side of some doors. */
    potH: 0.5,
    potR: 0.26,
    shrubR: 0.34,
    pot: '#3c3f42',
    leaf: '#2f5a3c',
  },
} as const;

/** How far over the pavement the light a lit window throws is laid, metres: under anybody's paw. */
export const WINDOW_LIGHT_LIFT_M = 0.012;

/**
 * What lies in the snow outside Number 14 (`world/winter/snowRelief.ts`):
 * the drift against the wall, the path swept from the door to the heap two
 * neighbours keep brushing at each other (`SNOW_CREW.feud`), and the track of
 * a sledge. District metres.
 */
export const SNOW_RELIEF = {
  /** Off the pavement, so it never fights with it. */
  liftM: 0.004,
  drift: {
    stepM: 0.3,
    /** From the middle of the door: clear of the step, and as far as the front goes. */
    doorM: 1.3,
    reachM: 6.6,
    heightM: [0.07, 0.3],
    widthM: 0.5,
    heapM: 1.7,
  },
  path: {
    stepM: 0.22,
    widthM: 0.72,
    bermM: 0.05,
    line: [
      [-18.3, 17.1],
      [-18.7, 17.6],
      [-20.2, 17.75],
      [-22.2, 17.55],
      [-23.8, 17.3],
    ],
  },
  sledge: {
    stepM: 0.6,
    apartM: 0.4,
    lipM: 0.022,
    line: [
      [-11.5, 18.95],
      [-16, 18.6],
      [-20, 18.82],
      [-25, 18.55],
      [-31, 18.75],
    ],
  },
} as const;

/** The gutter in winter: the ridge of ploughed snow, and the slush beside it. */
export const KERB_SNOW = {
  /**
   * The ploughed bank along each kerb (16 December, the founder circled the
   * smooth ridge: "Is that snow?"). One continuous skin per kerb whose
   * height and width wander along it, so it reads as heaps and dips that a
   * plough and shovels left, never a pipe. Metres.
   */
  bank: {
    /** Sample spacing along the kerb, and rings across the bank. */
    stepM: 0.24,
    rings: 8,
    /** Typical crest height and how far it reaches into the road. */
    heightM: 0.31,
    widthM: 0.8,
    /** Noise wavelengths along the kerb: the heaps, and the lumps on them. */
    heapM: 1.9,
    lumpM: 0.6,
    /** Share of the crest the heaps and lumps add or take away. */
    heapAmount: 0.95,
    lumpAmount: 0.3,
    /** Knobbles on the surface, metres, and their size. */
    knobM: 0.11,
    knobScale: 3.1,
    /** Finer crumbling over the knobbles, metres, and its size. */
    crumbM: 0.04,
    crumbScale: 8.5,
    /** Clods the plough threw: how many a metre, and how big across, metres. */
    clodsPerM: 4,
    clodM: [0.05, 0.24],
    /** The lowest a dip goes, as a share of the crest: banks part, then rejoin. */
    floor: 0.06,
    /** How far it climbs over the kerb top towards the footway. */
    overKerbM: 0.32,
    /** Its ends taper over this length, at a crossing or a driveway. */
    taperM: 2.2,
    /** The steepest it rises along the kerb, metres up per metre along: loose snow slumps past this. */
    steepest: 1.15,
  },
  /**
   * Dug through, besides the dropped kerbs: opposite every street door, and
   * beside every parked car, wide enough to step out of it and onto the
   * pavement. Metres clear, how far off the kerb can be, how steeply the
   * snow falls to a gap, and how many of the player's own places are kept.
   */
  /**
   * Beside parking the plough cuts the bank back to a steep edge: a parked
   * car stands this far off the kerb, and the snow stays between the two.
   */
  bay: { carOffKerbM: 0.35 },
  gap: { doorM: 1.5, doorReachM: 9, carM: 2.8, carReachM: 3, taperM: 1.2, ownCars: 3 },
  /** The wet slush on the road in front of the bank: dark, glossy, ragged. */
  slush: {
    widthM: 0.55,
    colour: '#7d8288',
    roughness: 0.32,
    opacity: 0.7,
  },
  colour: '#eef2f6',
  dirty: '#7f868d',
  /** The cold blue-grey that sits in the hollows of the snow. */
  hollow: '#aebccd',
  /**
   * The skin up close: a fine noise bump (metres of wavelength, strength)
   * so it reads as packed crystals, not plaster, and the sparkle of the odd
   * crystal catching the light: the share of crystals that do, how bright,
   * how far apart crystals lie and how big one is, metres. A glint is a
   * point of light, so it fades out before the lens is close enough to show
   * it has a size (`clearM` gone, `fullM` all there).
   */
  grain: {
    scale: 0.045,
    bump: 0.16,
    sparkle: 0.04,
    glint: 1.2,
    everyM: 0.018,
    radiusM: 0.0035,
    clearM: 1.5,
    fullM: 4,
  },
  /** How high the tyre-grey foot reaches, metres. */
  dirtyToM: 0.12,
  /** A bank's light of its own, so it reads white in the shade and at dusk. */
  glow: '#1c2028',
} as const;

/**
 * The wet pavement: dark glossy patches that catch the lamps and the shop
 * glow, under each lamp and in front of each lit shop.
 */
export const WET_PAVEMENT = {
  /** Patches per lamp, and their size range, metres. */
  perLamp: 2,
  minM: 0.8,
  maxM: 2.1,
  roughness: 0.06,
  colour: '#22262b',
  opacity: 0.55,
} as const;

/** Steam off the drains and the café vents: soft rising puffs. */
export const STREET_STEAM = {
  /** Every this many metres of kerb in a film area, one drain breathes. */
  everyM: 26,
  puffs: 6,
  riseM: 1.6,
  lifeS: 3.2,
  sizeM: 0.9,
  opacity: 0.16,
} as const;

/**
 * String lights over Fairlight Square: warm bulbs on catenaries between the
 * square's lamp posts and the building fronts, lit from dusk.
 */
export const SQUARE_STRINGS = {
  /** Spans as fractions of the square's rectangle, corner to corner and across. */
  spans: [
    { from: [0.08, 0.1], to: [0.92, 0.9] },
    { from: [0.08, 0.9], to: [0.92, 0.1] },
    { from: [0.5, 0.04], to: [0.5, 0.96] },
    { from: [0.2, 0.5], to: [0.8, 0.5] },
  ],
  /** Height at the ends and the sag in the middle, metres. */
  heightM: 4.6,
  sagM: 0.9,
  bulbEveryM: 0.75,
  bulbR: 0.055,
  colour: '#ffd59a',
  /** Lit from this hour to this hour (wrapping midnight). */
  onHour: 16.5,
  offHour: 1.5,
} as const;

/**
 * The Deep End's front on the street across from the square
 * (`docs/SMALL-DETAILS.md` §16 rows 20 to 24, §9 rows 20 to 22): the
 * canopy, the blade sign with the three-steps mark, the rope on brass
 * posts, the two on the door and the queue along the wall.
 */
export const DEEP_END_FRONT = {
  /**
   * The old baths' front (15 December, the coordinator's direction: a 1900s
   * civic bathhouse turned club): a tall stone screen, a big arched entrance
   * up three steps, arched windows of smoked glass either side, tiled
   * pilasters that echo the pool, a carved band with invented wording, and
   * the club's neon wave big across the top. Metres.
   */
  facade: {
    heightM: 9.6,
    outM: 0.32,
    /** Warm limestone, laid in ashlar courses; the trim a shade paler, the plinth darker. */
    stone: '#c8ad84',
    stoneLight: '#dccaa6',
    plinth: '#8e7a5c',
    ashlar: { courseM: 0.45, blockM: 0.9 },
    tile: '#4fa9b8',
    tileWhite: '#e9ece8',
    /** Smoked glass, the club's light faint behind it. */
    glass: '#170b22',
    door: '#2a1c16',
    fanlight: '#ffbf73',
    arch: { halfWidthM: 1.5, springM: 3.0 },
    /** Each step is this much narrower than the one under it. */
    steps: { count: 3, riseM: 0.12, treadM: 0.36, widthM: 4.4, narrowerM: 0.2 },
    windows: { offsetM: 3.1, halfWidthM: 0.6, sillM: 1.5, tallM: 2.3 },
    band: { yM: 6.15, heightM: 0.72, words: 'PUBLIC BATHS  ·  MCMIV' },
    wave: { yM: 8.35, widthM: 6.4, ampM: 0.42, waves: 2.5, thickM: 0.14 },
  },
  /** The pool the neon throws on the wet pavement in front, metres. */
  spill: { widthM: 12, depthM: 7 },
  /** Two real lights, so the stone and the queue catch the club: warm under the canopy, cyan off the wave. */
  lights: {
    warm: { colour: '#ffb066', intensity: 30, distanceM: 9, yM: 4.4, outM: 1.6 },
    wash: { colour: '#41e0e8', intensity: 32, distanceM: 10, yM: 8.2, outM: 2.4 },
  },
  canopy: {
    /** As wide as the arch, and no deeper than it must be, so the cut band above still reads from the pavement. */
    widthM: 3.9,
    depthM: 1.6,
    heightM: 5.15,
    bulbs: 12,
    colour: '#141a24',
    /** The underside, lit warm. */
    under: '#b06a34',
  },
  /** The blade sign at the corner, high, with the three-steps mark. */
  blade: { heightM: 6.5, widthM: 0.9, tallM: 2.4, out: 0.45 },
  neon: '#41e0e8',
  neonWarm: '#ff5aa8',
  /** The name under the wave, in pink tube. */
  name: { words: 'THE DEEP END', yM: 7.0, tallM: 0.56, plate: '#11151d' },
  rope: {
    posts: 6,
    pitchM: 0.9,
    heightM: 0.78,
    outM: 1.95,
    /** Along the wall from the door, metres: the rope runs off to one side of the steps. */
    fromM: 2.35,
    colour: '#7a1a2a',
    brass: MATERIAL_LIBRARY.brass.colour,
  },
  /**
   * The two on the door at the foot of the steps, and the queue along the
   * wall inside the rope, everyone facing the door or each other. Front-local
   * metres: x along the wall, z out from it; 0 degrees faces the street.
   */
  people: [
    {
      id: 'door-1',
      model: 'caretaker',
      x: -1.35,
      z: 1.85,
      facingDeg: 10,
      clip: 'pose-arms-folded',
    },
    { id: 'door-2', model: 'nurse', x: 1.6, z: 1.75, facingDeg: 50, clip: 'hands-hips' },
    { id: 'q-1', model: 'influencer', x: 2.75, z: 1.1, facingDeg: 270, clip: 'phone-type' },
    { id: 'q-2', model: 'student', x: 3.5, z: 1.15, facingDeg: 265, clip: 'shiver' },
    { id: 'q-3', model: 'techbro', x: 4.25, z: 1.05, facingDeg: 300, clip: 'talk' },
    { id: 'q-4', model: 'cryptodegen', x: 4.9, z: 1.25, facingDeg: 120, clip: 'laugh' },
    { id: 'q-5', model: 'rider', x: 5.7, z: 1.1, facingDeg: 270, clip: 'look-around' },
    { id: 'q-6', model: 'banker', x: 6.45, z: 1.15, facingDeg: 255, clip: 'listen' },
  ],
  /** Open from this hour; the queue stands from then until closing. */
  openHour: 21,
  closeHour: 4,
} as const;

/** One string of bulbs: from and to on the ground, how high each end is tied, and how far it hangs, metres. */
export interface FestoonRun {
  readonly from: readonly [number, number];
  readonly to: readonly [number, number];
  readonly high?: readonly [number, number];
  readonly sag?: number;
}

/**
 * Festoon lights strung across the street (16 December, follow-up 6: "the
 * city is dry"; strings of bulbs over a few streets and cafes). Each run
 * hangs from one side of the street to the other at `height`, sagging
 * `sag` metres in the middle, with a bulb every `spacing` metres. They burn
 * softly by day and come up with the lamps. District metres.
 */
export const FESTOONS = {
  runs: [
    /* Across the middle avenue, through the hero corner. */
    { from: [-9.5, 4] as const, to: [9.5, 7] as const },
    { from: [-9.5, 12] as const, to: [9.5, 9] as const },
    /* Zig-zag over the Row west of the avenue. */
    { from: [-14, 17.5] as const, to: [-20, 34.5] as const },
    { from: [-20, 34.5] as const, to: [-27, 17.5] as const },
    { from: [-27, 17.5] as const, to: [-34, 34.5] as const },
    { from: [-34, 34.5] as const, to: [-41, 17.5] as const },
  ],
  height: 6.2,
  sag: 0.9,
  spacing: 0.75,
  bulbM: 0.11,
  bulb: '#ffd08a',
  wire: '#2a2622',
  /** Light of a bulb by day and at full night (bloom catches above about one). */
  byDay: 0.6,
  atNight: 3.2,
} as const;
