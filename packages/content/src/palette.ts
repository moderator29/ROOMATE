/**
 * The world palette, sampled from the green apartment references.
 * Mirrors docs/VISUAL_TARGET.md and the tokens in the client's stylesheet.
 * Tuning values live here, never inside system or component code.
 */

/*
 * Measured against reference 04, not eyeballed. Sampling the lit areas of
 * that image gives a floor at hue 19-25 and 15% saturation, a wainscot at
 * hue 104 and 62% lightness, and an upper wall at hue 113 and 9-13%
 * saturation. The first pass of this palette had the floor at 42%
 * saturation and the upper wall at hue 67 — an orange floor under cream
 * walls, where the reference has a near-neutral warm floor under a pale
 * grey-green one. These are the reference's own numbers, warmed by a few
 * points so the flat is ROOMATE's and not a copy.
 */
export const PALETTE = {
  wallGreen: '#90b082',
  wallUpper: '#d5ded4',
  floorWood: '#b3a498',
  floorPale: '#cdc5bc',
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
  /* Tone on tone, oatmeal wool: no green outline (VISUAL-REBOOT §2.4). */
  rug: '#d8cfc0',
  rugStripe: '#c6baa6',
  cushion: '#cf5a44',
  /**
   * The shaded red of a sofa's frame, under and behind the cushions. The one
   * near-duplicate in the palette worth a draw call: with a single red the
   * sofa read as a solid block at phone size in the first screenshot pass.
   */
  cushionShade: '#b4442f',
  /** Daylight through the window. */
  sky: '#cfe4ef',
  /**
   * The glass itself, deeper than the frame around it. Reuses the backdrop
   * hex: a pane is the sky seen through a hole, and against the pale `sky`
   * the whole window read as one white rectangle at phone size.
   */
  glass: '#b9cfd6',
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
   * Bathroom porcelain, a breath off `applianceWhite`. They were one hex to
   * save a draw call, but an interior's material swap is keyed on colour,
   * and a home that re-tiles its bathroom must not repaint its fridge.
   */
  porcelain: '#f4f2ea',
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
  buntingA: '#d15c46',
  buntingB: '#f0a92b',
  buntingC: '#529d4d',
  buntingD: '#8199c6',
  bookA: '#c4634c',
  bookB: '#5f71a2',
  bookC: '#f2ab2d',
  /** Curtains either side of a window, from references 04 and 25. */
  curtain: '#e5e0cc',
  curtainBand: '#9cbf8c',
  /** Balcony railing and the drying rack. */
  rail: '#6f7a6b',
  /** The gold of the wall sign, from the brand board. */
  gold: '#f5b427',
} as const;

/**
 * Light rig, from docs/VISUAL_TARGET.md. One directional and one hemisphere.
 *
 * The exposure was 1.08 and the room came out about a fifth darker than
 * both reference 04 — which §5 names as the main target — and its own
 * authored colours. That second half is the part that made it a bug rather
 * than a taste: `wallGreen` is `#90b082` (luma 161) and `floorWood` is
 * `#b3a498` (167), which sit within a few points of 04's own `#99b48b`-
 * `#a4bd95` and `#b8a499`. The room was painted to match the reference and
 * then rendered too dark to show it.
 *
 * Found by way of a false claim in docs/DECISIONS.md that these values
 * were mirrored in `tokens.css`. They are not — the CSS carries `#7ba169`
 * and `#c49a6e`, nothing in the scene reads a CSS token, and the earlier
 * reading that the palette itself was too dark came from measuring the
 * wrong file.
 *
 * Tuned by rendering the flat at 1.08, 1.25, 1.40 and 1.55 and measuring
 * modal colours on the same surfaces each time. At 1.40 the cap rail reads
 * 186 and the pale upper wall 166, inside the band 04 occupies; at 1.55 the
 * floor goes chalky and the greens lose their warmth. The sun, fill and
 * contact shadow are untouched: moving them lifted everything by 3.5 per
 * cent, which is not what a fifth of a stop looks like.
 */
export const LIGHTING = {
  hemisphere: { sky: '#eef1e4', ground: '#8d8c76', intensity: 1.1 },
  sun: {
    colour: '#fff6e2',
    intensity: 1.6,
    /** Position in metres, over the flat, from the south-east. */
    position: [14, 12, 10] as const,
  },
  contactShadow: { colour: '#46503f', opacity: 0.42, blur: 2.6 },
  /**
   * Tone-mapping exposure for the flat's renderer. §8 puts tuning numbers
   * here rather than in `HouseScene`, where this sat as a bare const with a
   * comment saying it belonged in this package.
   */
  exposure: 1.4,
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
  boardJoint: '#a4968a',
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
  /**
   * Turning back on himself he brakes, turns and drives off again instead of
   * wheeling round at full pace: past `from` degrees off the way he wants to
   * go his pace drops, down to `pace` of it by `full` degrees, and until it
   * has dropped he turns at only `turnShare` of his rate: he plants before he
   * comes round. About a tenth of a second is lost on a full reversal and
   * none on an ordinary corner.
   */
  pivot: { from: 75, full: 150, pace: 0.25, turnShare: 0.3 },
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
 * Game feel on the body itself: when a gait changes, how the standing stance
 * fades, how far he leans into a run and a turn, and how hard a raccoon the
 * simulation owns is pulled towards where the simulation has put him.
 *
 * These were constants inside `CharacterRig.tsx` and `Roommates.tsx`, which
 * CLAUDE.md §8 forbids and the comment above them admitted. Numbers live
 * here; the frame loop that reads them lives in `apps/client/src/scene`.
 *
 * Metres a second, radians, and reciprocal seconds.
 */
export const BODY_FEEL = {
  /**
   * The speed a standing raccoon starts to walk at, and the lower speed he
   * stops at. The gap is a dead band: a stick resting at the edge of the
   * deadzone otherwise flicked the idle clip on and off several times a
   * second.
   */
  gaitStart: 0.12,
  gaitStop: 0.06,
  /**
   * Dead band either side of the walk-to-run threshold, in metres a second.
   * It takes a little more speed to break into a run than it does to keep
   * one, so a stick held near the run tilt does not flicker between clips.
   */
  runHysteresis: 0.35,
  /** How fast the standing stance fades in and out, in reciprocal seconds. */
  stanceFade: 8,
  /** Radians of forward lean at full sprint. Starts, stops and turns are `GAIT_FEEL.weight`. */
  leanPitchAtRun: 0.1,
  /** How fast the lean itself follows, in reciprocal seconds. */
  leanDamping: 7,
  /**
   * How hard a simulated raccoon is pulled towards the position the sim
   * published, and towards the heading it published, in reciprocal seconds.
   * The sim ticks far slower than the screen refreshes, so he is eased there
   * rather than moved there: high enough never to lag visibly behind, low
   * enough that one slow tick is not a step.
   */
  followRate: 14,
  followTurnRate: 10,
  /**
   * How fast the speed a drawn raccoon is *shown* at follows the speed he is
   * really being drawn at, in reciprocal seconds. The gait comes off this,
   * so it has to be the ground he is covering and not the number the sim
   * wished for: fast enough to break into a walk on the first step, slow
   * enough that one noisy frame is not a gait change.
   */
  drawnSpeedRate: 12,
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
  /** The colour at the horizon, behind the building. */
  readonly backdrop: string;
  /** The colour overhead and the colour under the horizon line. */
  readonly backdropHigh: string;
  readonly backdropLow: string;
}

export const TIME_OF_DAY: readonly SkyKey[] = [
  /*
   * The night holds still: midnight, two and five are the same key, so at
   * 3am the light is midnight's and not halfway to dawn (wave 56), and the
   * moon keeps one bearing all night, so shadows never wheel across a floor.
   */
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
    backdropHigh: '#1d2438',
    backdropLow: '#3f4a63',
  },
  {
    hour: 2,
    sun: '#8fa6d8',
    sunIntensity: 0.3,
    bearing: 20,
    elevation: 60,
    skyColour: '#6f7c9a',
    groundColour: '#434a4f',
    hemisphere: 0.55,
    backdrop: '#2f3a52',
    backdropHigh: '#1d2438',
    backdropLow: '#3f4a63',
  },
  {
    hour: 5,
    sun: '#8fa6d8',
    sunIntensity: 0.3,
    bearing: 20,
    elevation: 60,
    skyColour: '#6f7c9a',
    groundColour: '#434a4f',
    hemisphere: 0.55,
    backdrop: '#2f3a52',
    backdropHigh: '#1d2438',
    backdropLow: '#3f4a63',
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
    backdropHigh: '#8ba7b8',
    backdropLow: '#d8c6ae',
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
    backdropHigh: '#9dbdcb',
    backdropLow: '#d4dcc9',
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
    backdropHigh: '#9f93ae',
    backdropLow: '#e8bf94',
  },
  /* Blue hour: the sun just down, the sky still lit, every colour cooled. */
  {
    hour: 18.75,
    sun: '#a9a8d6',
    sunIntensity: 0.7,
    bearing: 12,
    elevation: 30,
    skyColour: '#b4b4cc',
    groundColour: '#5d5f66',
    hemisphere: 0.72,
    backdrop: '#7d86a8',
    backdropHigh: '#4f5a82',
    backdropLow: '#a59bab',
  },
  {
    hour: 21,
    sun: '#9fb0e0',
    sunIntensity: 0.45,
    bearing: 20,
    elevation: 60,
    skyColour: '#7d88a6',
    groundColour: '#4b5157',
    hemisphere: 0.6,
    backdrop: '#44506b',
    backdropHigh: '#2c3550',
    backdropLow: '#5e6579',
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

/**
 * The sky behind the building. A flat band of colour reads as a screenshot
 * of a model; a soft vertical gradient with a gentle vignette reads as air.
 * The three stops of each key in `TIME_OF_DAY` are laid out by these: the
 * horizon colour sits at `horizon` up the viewport, the high colour above it
 * and the low colour below.
 */
export const BACKDROP = {
  /** Where the horizon stop sits, 0 at the bottom of the viewport, 1 at the top. */
  horizon: 0.46,
  /** How hard the corners darken. Low: it must never read as a vignette filter. */
  vignette: 0.22,
  /** How far out from the middle the vignette starts to bite. */
  vignetteSoftness: 0.65,
} as const;

/**
 * What stands above the walls when the camera is looking *into* a room.
 *
 * You are on the third floor of a block of flats and there was sky over the
 * top of a 2.6 m wall, in the flat and on every landing, with a city skyline
 * in it. `docs/SUGGESTIONS.md` #25 and the Block lane brief both call it:
 * indoors there is no sky, there is the rest of the building. The dollshouse
 * reference `docs/refs/city/04-dollshouse-block-many-floors.png` puts a plain
 * soft surround behind the cut box and lets the rooms carry the colour, so
 * that is what these three stops are — a neutral falloff, barely warm, dark
 * enough at the top that a pale wall reads against it and never so dark that
 * it looks like night.
 *
 * Three stops to match `TIME_OF_DAY`'s own layout: low under the horizon,
 * horizon, high above it.
 */
export const INDOOR_BACKDROP = {
  /*
   * Authored in the same space as `TIME_OF_DAY`'s own backdrop stops, which
   * the shader hands to the renderer untone-mapped: on screen each of these
   * lands a good deal darker than the hex reads, and they were picked by
   * looking at the result rather than at the swatch.
   */
  high: '#9aa1ab',
  horizon: '#b4b9c0',
  low: '#c9ccd1',
  /**
   * How far the hour is allowed to move it. The room's own light changes
   * through the day; the plaster behind the building barely does, so this
   * only darkens the surround a little at night.
   */
  nightDepth: 0.38,
} as const;

/**
 * The city the flat stands in, drawn inside the backdrop shader so it costs
 * no draw call. Two rows of flat roof silhouettes, the near row darker and
 * moving a little faster than the far one as the camera travels, and lit
 * windows that come up as the sun goes down. Same city as the shell's
 * `NightCity` behind the title screen: flat blocks, gold windows, our own
 * art and no image to download.
 *
 * Heights and widths are fractions of the viewport's height.
 */
export const SKYLINE = {
  far: {
    /** Width of one block's slot, and how much of it the block fills. */
    slot: 0.1,
    base: 0.035,
    spread: 0.075,
    /** How much darker than the sky behind it. */
    shade: 0.82,
    /** Screen widths moved per metre the camera travels sideways. */
    parallax: 0.004,
    litChance: 0.3,
  },
  near: {
    slot: 0.16,
    base: 0.05,
    spread: 0.1,
    shade: 0.62,
    parallax: 0.0075,
    litChance: 0.42,
  },
  /** How far the roofline sits below the gradient's horizon stop. */
  drop: 0.035,
} as const;

/**
 * How the built props take light (wave 57): physically, like the floors and
 * the raccoons, with the room's own environment in their sheen. Roughness
 * 0 to 1; `env` is how strongly the room shows in a surface.
 */
export const PROP_SURFACES = {
  matte: { roughness: 0.82, env: 0.35 },
  gloss: { roughness: 0.3, env: 0.85 },
  glass: { roughness: 0.06, env: 1.1, opacity: 0.32 },
  /*
   * A home's window pane: clear enough to see the street through. At the
   * shared glass's 0.32 a window read as a pale blue panel with nothing
   * behind it. Its own surface, so no other glass in the game changes.
   */
  pane: { roughness: 0.06, env: 0.7, opacity: 0.16 },
} as const;

/**
 * The painted pools of warm light under the lamps, the window and the
 * television. They are geometry, not lights, so the hour has to be told to
 * them: at noon a lamp pool is almost invisible, at night it is the only
 * warmth in the room. Multiplies each pool's own opacity.
 */
export const LIGHT_POOL = {
  byDay: 0.35,
  byNight: 1.6,
  /** Sun strength at which the pools are at their faintest. */
  fullDaySun: 1.6,
} as const;

/**
 * Tall furniture between the camera and the player is dissolved rather than
 * left to hide them: the camera is fixed to the south-east, so a wardrobe
 * will sooner or later stand in the way. A dither, not a fade, because the
 * flat shares one material per colour and a dither costs no draw call.
 */
/**
 * A raccoon between the camera and the room is thinned out rather than left
 * to stand over the view.
 *
 * The flat's furniture is already dissolved by `CUTAWAY` above, but a
 * character is not part of that mesh: a roommate who walked behind the
 * camera's shoulder filled the bottom of the screen with the back of his
 * head. These are the two distances from the camera, in metres, between
 * which he fades from gone to whole.
 *
 * The camera's closest stop is seven metres back from whoever it is
 * watching (`CAMERA.distanceLandscape`), so these numbers only ever catch a
 * raccoon standing well in front of the room: the player's own is never
 * inside the zone, and neither is anybody within two metres of him. The
 * roommate who put the back of his head across the bottom of the flat shots
 * stands 3.9 metres from the camera, which is three in front of the player
 * — read off `__roomatePerf.nearestRaccoonM` rather than guessed.
 *
 * The one case to watch: a roommate at the far edge of greeting range
 * (`INTERACT.greetMetres`, three metres) and directly between the player
 * and the camera lands around four metres, so he is drawn thinned rather
 * than whole. That is deliberate — at that distance he is a wall of fur
 * across the bottom of the screen — but it is the number to move if a
 * greeted roommate ever looks ghostly.
 */
export const NEAR_FADE = {
  /**
   * 14 December: the founder's photo of the Mend and his wardrobe shot
   * both showed the raccoons nearest the camera broken into heavy dots.
   * They were faded for being near the camera, through an alpha-hashed
   * screen of holes. Now a character fades only while it stands between
   * the camera and the player, and the fade is a clean blend, not dots.
   *
   * How close to the camera-to-player line a body has to be to be in the
   * way, in metres from its chest.
   */
  occludeRadius: 0.75,
  /** How much of a body in the way is still drawn: a ghost, not a hole. */
  occludedOpacity: 0.28,
  /**
   * Less than this share of the way from the lens to the player, and within
   * this many metres of the line between them, a body is not drawn at all:
   * there it is only a back across the bottom of the picture, and a ghost of
   * one is no better (22 December, the square at midday). Off to the side it
   * hides nothing and stays solid.
   */
  clearShare: 0.5,
  clearRadius: 1.3,
  /** Nearer the camera than this, a body is not drawn: the lens is inside it. */
  insideM: 0.9,
  /**
   * Under a director's camera nobody fades (16 December, the Film 2 ghosts):
   * a body is solid, or, with the lens this near his chest, inside him and
   * not drawn. Small, so a close-up on a face is never hidden.
   */
  directorInsideM: 0.22,
  /** Within this of the player's chest a body is beside him, not in front of him. */
  besidePlayerM: 0.7,
  /** How long the fade takes to follow, in milliseconds. */
  easeMs: 180,
  /**
   * The thumbs' corners (wave 53, UI-187). A roommate close to the camera
   * in the bottom-left or bottom-right of the frame stood behind the stick
   * or the action keys. Nearer than `cornerNearM` and past these screen
   * marks (normalised, -1 to 1, y up), a body fades to `cornerOpacity`.
   */
  cornerNearM: 4,
  cornerX: 0.5,
  cornerY: -0.3,
  cornerOpacity: 0.3,
} as const;

/**
 * A wall cut down for the camera, drawn as an architect's section. The lip
 * keeps the wall's own plaster and skirting, and the cut face on top is a
 * warm mid-tone a few steps under the plaster: seen from above it reads as
 * the wall cut through, never as a loose black plank (coordinator, 15 December).
 * A door leaf in a cut wall is cut on the same plane, so the line runs on.
 */
export const CUT_SECTION = {
  /** Height every cut wall and every leaf in one is cut down to, in metres. */
  height: 0.16,
  cap: '#8a8075',
  /** The cut face's thickness, standing on the lip. */
  capHeight: 0.014,
} as const;

export const CUTAWAY = {
  /** Radius of the cleared tube around the line from camera to player, in metres. */
  radius: 0.75,
  /** Nothing below this height dissolves, so the floor and the cut lips stay. */
  floorKeep: 0.45,
  /** How far short of the player the tube stops, so they are never dissolved. */
  clearance: 0.35,
  /** How much of a blocking surface is left standing: a ghost, not a hole. */
  keep: 0.18,
  /** Height up the raccoon the tube aims at: the chest, not the feet. */
  eye: 0.7,
  /** How long the tube takes to open and close, in milliseconds. */
  easeMs: 180,
  /**
   * How much wider the tube is at the camera than at the raccoon.
   *
   * A straight tube from the camera to the player's chest misses anything
   * that sits below the line of sight near the camera — which on a phone is
   * the kitchen counter, filling the bottom third of the screen and solid.
   * The tube is a cone instead: tight around the raccoon, where the room
   * must keep its furniture, and wide where it meets the camera, where
   * everything is foreground anyway.
   */
  nearFlare: 1.6,
  /**
   * Leaves and other thin, fiddly geometry leave the dither behind and go
   * all the way. A dissolving wardrobe reads as a deliberate cutaway; a
   * dithered leaf reads as a hole punched in the mesh by a broken renderer.
   * This is the fraction of the tube's radius inside which a leaf is gone
   * completely rather than stippled.
   */
  leafSolid: 0.9,
  /**
   * How far along the line from the camera to the raccoon a solid surface
   * starts to cut cleanly instead of breaking up, and where it cuts cleanly
   * all the way. A wardrobe right in front of the raccoon used to stay
   * standing as a ghost of dots drawn over him, and the founder read that,
   * rightly, as the raccoon standing inside the wardrobe (14 December,
   * docs/refs/founder-bugs/2026-12-14/inside-wardrobe.png). Past these
   * fractions nothing is left drawn across him: the furniture has a clean
   * hole, the raccoon is whole.
   */
  clearFrom: 0.58,
  clearBy: 0.76,
} as const;
