/**
 * The world palette, sampled from the green apartment references.
 * Mirrors docs/VISUAL_TARGET.md and the tokens in the client's stylesheet.
 * Tuning values live here, never inside system or component code.
 */

export const PALETTE = {
  wallGreen: '#7ba169',
  wallUpper: '#e8ead9',
  floorWood: '#c49a6e',
  floorPale: '#ddc9a8',
  trimWhite: '#f4f2e9',
  woodWarm: '#8a5a3b',
  fabric: '#cf5a44',
  plant: '#4f9a4a',
  accent: '#f0a92b',
  shadow: '#46503f',
  /**
   * Behind the flat. Distinct from `wallUpper`, or the cream top half of
   * every wall dissolves into the backdrop and the room loses its edges.
   */
  backdrop: '#b9cfd6',
} as const;

export type PaletteKey = keyof typeof PALETTE;

/**
 * Prop colours, sampled from apartment references 03 to 06. Everything in the
 * flat is matte: the references have no gloss, no metal and no reflections,
 * so these feed `meshLambertMaterial` and nothing reads as plastic.
 */
export const PROPS = {
  /** Fridge, cooker and the table and chairs: warm off-white, never pure white. */
  applianceWhite: '#f6f4ec',
  applianceShade: '#e2ddcd',
  /** Hob, screen and other dark details. */
  charcoal: '#3b3f3a',
  steel: '#b9bcb4',
  /** Worktop and shelf wood, lighter than the warm furniture wood. */
  woodPale: '#d8b183',
  /** Terracotta pots. */
  pot: '#c2614a',
  potDark: '#a04e3b',
  /** Two greens so a row of plants does not read as one blob. */
  leaf: '#4f9a4a',
  leafDeep: '#3d7a3a',
  /** Rug and soft furnishings. */
  rug: '#d9c7a3',
  rugStripe: '#8fb57f',
  cushion: '#cf5a44',
  /** Daylight through the window. */
  sky: '#cfe4ef',
  lampShade: '#f2e2b8',
  /** Warm light the lamps, the TV and the open fridge paint on the room. */
  glowWarm: '#ffd79a',
  glowCool: '#bfe2f2',
  /** The dark screen of the television, before it is lit. */
  screen: '#23262a',
  /** Bedding and towels, from the blue check bed in reference 25. */
  linen: '#eae4d4',
  linenBlue: '#7f97c4',
  linenDeep: '#5d6fa0',
  /**
   * Bathroom porcelain. Deliberately the same hex as `applianceWhite`: the
   * flat shares one material per colour, so a near-duplicate costs a draw
   * call and buys nothing the eye can see.
   */
  porcelain: '#f6f4ec',
  tilePale: '#dfe3dc',
  water: '#9ec9d8',
  /** Cork pinboard and the card pinned to it. */
  cork: '#c69a63',
  paper: '#f0e8d5',
  /**
   * Bunting and book spines. Both reuse hexes already in the palette, for
   * the same reason porcelain does: four flags and three spines that each
   * invented a colour would be seven more draw calls.
   */
  buntingA: '#cf5a44',
  buntingB: '#f0a92b',
  buntingC: '#4f9a4a',
  buntingD: '#7f97c4',
  bookA: '#c2614a',
  bookB: '#5d6fa0',
  bookC: '#f0a92b',
  /** Curtains either side of a window, from references 04 and 25. */
  curtain: '#e5e0cc',
  curtainBand: '#8fb57f',
  /** Balcony railing and the drying rack. */
  rail: '#6f7a6b',
  /** The gold of the wall sign, from the brand board. */
  gold: '#f5b427',
} as const;

/** Light rig, from docs/VISUAL_TARGET.md. One directional and one hemisphere. */
export const LIGHTING = {
  hemisphere: { sky: '#eef1e4', ground: '#8d8c76', intensity: 1.1 },
  sun: {
    colour: '#fff6e2',
    intensity: 1.6,
    /** Position in metres, over the flat, from the south-east. */
    position: [14, 12, 10] as const,
  },
  contactShadow: { colour: '#46503f', opacity: 0.42, blur: 2.6 },
} as const;

/**
 * How a floor is laid, in metres. Boards run east to west in the living
 * areas; the wet rooms are tiled on a square grid, as references 03 and 05
 * and the in-game board show. The joint is a painted line, never a texture.
 */
export const FLOOR = {
  /** Thickness of the floor slab, seen as an edge under the cut-away walls. */
  slab: 0.18,
  boardWidth: 0.34,
  /** How long a board runs before the next staggered end joint. */
  boardRun: 1.9,
  tile: 0.5,
  jointWidth: 0.018,
  /** Joint colours, barely darker than the floor so it reads as one surface. */
  boardJoint: '#b2865f',
  tileJoint: '#c6c4b2',
  /** The side of the slab and the dark line along its top edge. */
  slabSide: '#9a7450',
  slabEdge: '#6c5138',
} as const;

/**
 * Wall mouldings. A skirting at the floor and a cornice band at the top are
 * the cheapest thing that turns a box into a room, as refs 20 to 25 show.
 */
export const WALL_TRIM = {
  skirting: 0.1,
  cornice: 0.09,
  /** Vertical panel groove on the wainscot, from docs/VISUAL_TARGET.md. */
  grooveSpacing: 0.5,
  grooveWidth: 0.02,
  grooveDepth: 0.012,
  grooveColour: '#6b8c5b',
} as const;

/** Camera, from BUILD_SPEC "Apartment world spec". */
export const CAMERA = {
  fov: 35,
  /**
   * Degrees below the horizon. Reference 04, the main visual target, looks
   * into the room from a little above standing height rather than straight
   * down, so a wide window uses the shallow angle. A phone in portrait sees
   * a tall slice of the world: at that angle most of the screen is the void
   * above the walls, so it looks further down into the room instead.
   * BUILD_SPEC first set a flat 50, which read as a plan view at every size.
   */
  pitchLandscape: 33,
  pitchPortrait: 58,
  /** Aspect ratios those two apply at; between them the pitch is blended. */
  portraitAspect: 0.55,
  landscapeAspect: 1.3,
  /**
   * Compass bearing of the camera's offset from the point it watches, with
   * 0 towards +Z and turning the same way as a raccoon's facing. 45 puts the
   * camera to the south-east looking north-west, so the two full-height
   * exterior walls (north and west) sit behind the room and the low south and
   * east walls are the ones it looks over.
   */
  yaw: 45,
  /**
   * How much of the room to keep in frame, side to side, in metres. The
   * camera distance is worked out from this and the viewport, so a phone in
   * portrait pulls back rather than showing a single corner, and a wide
   * desktop window does not end up staring at the far wall.
   */
  framedWidth: 8,
  /**
   * Bounds on that distance, so neither extreme viewport looks silly. The
   * near bound is what a wide window gets: the founder's in-game board has
   * the whole flat on screen at once, so a desktop pulls back rather than
   * closing in on one corner.
   */
  distanceNear: 17,
  distanceMid: 16,
  smoothingMs: 150,
} as const;

/** Movement, from BUILD_SPEC "Player controller, camera and input". */
export const MOVEMENT = {
  sneakSpeed: 1.0,
  walkSpeed: 2.2,
  runSpeed: 3.6,
  /** Collision circle radius in metres. */
  radius: 0.3,
  acceleration: 18,
  deceleration: 22,
  turnRateDegPerSec: 720,
  /** Joystick tilt above this runs. */
  runTilt: 0.9,
  /** Crossfade between idle, walk and run, in milliseconds. */
  blendMs: 150,
  /**
   * Speeds the walk and run clips were authored at, in metres a second. The
   * rig scales playback by the raccoon's real speed over these, so the feet
   * keep up with the floor instead of skating.
   */
  walkClipSpeed: 1.4,
  runClipSpeed: 3.2,
  /** Bounds on that scaling, so a crawl or a sprint still reads. */
  clipRateRange: [0.6, 1.8] as const,
} as const;

/**
 * The day, as the light sees it. Agent A3 owns the clock; this is what the
 * light does with the hour it reports. Values are read off the warm interior
 * of the in-game board and the soft daylight of references 04 and 25: the
 * inside always stays warmer than the sky behind the balcony.
 *
 * `bearing` is a compass angle for the sun, 0 towards +Z, turning the same
 * way as a raccoon's facing; `elevation` is degrees above the horizon.
 */
export interface SkyKey {
  readonly hour: number;
  readonly sun: string;
  readonly sunIntensity: number;
  readonly bearing: number;
  readonly elevation: number;
  readonly skyColour: string;
  readonly groundColour: string;
  readonly hemisphere: number;
  readonly backdrop: string;
}

export const TIME_OF_DAY: readonly SkyKey[] = [
  {
    hour: 0,
    sun: '#8fa6d8',
    sunIntensity: 0.3,
    bearing: 20,
    elevation: 60,
    skyColour: '#6f7c9a',
    groundColour: '#434a4f',
    hemisphere: 0.55,
    backdrop: '#2f3a52',
  },
  {
    hour: 7,
    sun: '#ffd1a0',
    sunIntensity: 1.1,
    bearing: 95,
    elevation: 22,
    skyColour: '#f0e2d6',
    groundColour: '#8d8c76',
    hemisphere: 0.95,
    backdrop: '#a8bcc4',
  },
  {
    hour: 12,
    sun: '#fff6e2',
    sunIntensity: 1.6,
    bearing: 45,
    elevation: 48,
    skyColour: '#eef1e4',
    groundColour: '#8d8c76',
    hemisphere: 1.1,
    backdrop: '#b9cfd6',
  },
  {
    hour: 18,
    sun: '#ffbe76',
    sunIntensity: 1.25,
    bearing: 2,
    elevation: 18,
    skyColour: '#f3dfc8',
    groundColour: '#7e7560',
    hemisphere: 0.9,
    backdrop: '#d2a98a',
  },
  {
    hour: 21,
    sun: '#9fb0e0',
    sunIntensity: 0.45,
    bearing: 10,
    elevation: 45,
    skyColour: '#7d88a6',
    groundColour: '#4b5157',
    hemisphere: 0.6,
    backdrop: '#44506b',
  },
] as const;

/** The hour the flat is lit at before a clock says otherwise: late morning. */
export const DEFAULT_HOUR = 10.5;

/** Idle motion, the small life in a still room. Seconds and metres. */
export const IDLE = {
  /** How far a leaf tip or a curtain hem drifts, in metres. */
  swayAmplitude: 0.035,
  swaySpeed: 0.55,
  /** The television's quiet flicker. */
  flickerSpeed: 2.3,
  flickerDepth: 0.16,
  /** Steam off a hot mug. */
  steamRise: 0.34,
  steamSeconds: 3.4,
  /** Dust in the window light. */
  motes: 40,
  moteDrift: 0.22,
  /** The whole scene breathes: a very slow swell on the fill light. */
  breathSeconds: 11,
  breathDepth: 0.035,
} as const;
