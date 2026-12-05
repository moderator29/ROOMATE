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
 * How high wall-hung objects sit, in metres to the centre of the object.
 * The apartment data gives each object its own size, not its mounting height,
 * so these two live here with the rest of the tuning numbers.
 */
export const WALL_MOUNT = {
  /** Sill at about 0.95 m, as in references 04 and 05. */
  windowSill: 0.95,
  pictureCentre: 1.6,
} as const;

/** Camera, from BUILD_SPEC "Apartment world spec". */
export const CAMERA = {
  fov: 35,
  /**
   * Degrees below the horizon. Reference 04, the main visual target, looks
   * into the room from a little above standing height rather than straight
   * down: the back walls stand up at nearly full height and you read the
   * window and the pictures on them. 50 degrees, as BUILD_SPEC first set it,
   * gave a steep plan view where the walls read as stripes on the floor.
   */
  pitch: 33,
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
  /** Bounds on that distance, so neither extreme viewport looks silly. */
  distanceNear: 10,
  distanceMid: 18,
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
