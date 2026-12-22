/**
 * The world palette, sampled from the green apartment references.
 * Mirrors docs/VISUAL_TARGET.md and the tokens in the client's stylesheet.
 * Tuning values live here, never inside system or component code.
 */

import { PERSON_HEIGHT_M } from './size.js';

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
   * 33 and 42 were the first correction and still sat too high; the pair
   * below is what shipped and what the screenshots were approved against.
   * They lived in `scene/CameraRig.tsx` for a pass, which meant these two
   * numbers were dead and anyone tuning them here saw nothing happen.
   */
  pitchLandscape: 27,
  pitchPortrait: 36,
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
   * How far back the camera sits at the close framing, in metres: the
   * distance a landscape window plays at, and the one a tall window pulls
   * back to. `distanceForAspect` blends between them on aspect, exactly the
   * way the two pitches above are blended, so both are live at every size.
   *
   * They used to be bounds on a distance worked out from a `framedWidth` —
   * "keep this many metres of room in frame, side to side". That number
   * never once took effect at a stop the ladder can reach, on any size this
   * game is played at: here it asked for 4.03 metres of camera on a
   * landscape phone and 18.88 upright, and both fell outside the 10-to-12
   * bracket, so the bracket decided every frame and the width decided none
   * of them. The same was true at the character and building stops below.
   * It had an effect at exactly two places — the neighbourhood and city
   * stops on a tablet or a desktop — and both of those are `needsWorld`,
   * which is to say nobody has ever seen them.
   *
   * So it was the third dead number in this file, and worse than dead: it
   * asked for 5.5 metres of room and the camera took 13.65, which is most
   * of a 12 by 9 metre flat. That is the founder's note of 9 December — "a
   * tiny figure lost inside an enormous environment" — written as
   * arithmetic, and `docs/screens/presence/before-*` is the picture of it.
   *
   * Seven metres is chosen from the raccoon rather than from the room: it
   * puts him at 22% of the height of a phone held sideways, against 15.5%
   * at the old ten, and frames 9.55 metres across — a room and a half of
   * the flat rather than the whole of it. Changing it means re-shooting
   * `tests/e2e/presence-shots.spec.ts` and looking, not editing this line.
   */
  distanceLandscape: 7,
  /**
   * Upright: a tall window sees a narrow slice of the room, so the ladder's
   * own framing stands further off. The view the game rests at on an upright
   * phone is `CAMERA_INDOOR.upright` and `CAMERA_STREET.upright` below.
   */
  distancePortrait: 12,
  smoothingMs: 150,
  /**
   * The dollhouse end of the zoom: the whole flat in frame at once, the way
   * the in-game board draws it. Arriving on the flat and reading what is
   * where wants this; playing wants the close values above, where a raccoon
   * is a character rather than a speck. The two framings are the same camera
   * at a different distance, so nothing else about the rig changes.
   *
   * Seventeen was questioned on 9 December and measured rather than
   * changed, because the street was resting here and the raccoon was 9.1%
   * of a phone screen on it. The arithmetic says this number cannot be the
   * answer to that. Flat 3B is 12 by 9 metres; seen along the camera's own
   * 45-degree bearing that is 14.85 metres across the frame, and the
   * narrowest window this game is played on — a tablet held sideways, 1.44
   * — needs 16.4 metres of standoff to hold it. A raccoon at a fifth of the
   * screen needs 7.77 metres or less. No single number is both, so the
   * distance stayed where the flat wants it, and out of doors the game
   * rests on its own street camera instead (`CAMERA_STREET`).
   */
  distanceLandscapeWide: 17,
  distancePortraitWide: 27,
  /** How long the ease between the two framings takes, in milliseconds. */
  zoomEaseMs: 520,
} as const;

/** The two framings the camera eases between. */
export type CameraZoom = 'close' | 'wide';

export interface ZoomTuning {
  /** How far back the camera sits on a window wider than it is tall. */
  readonly distanceLandscape: number;
  /** How far back it sits on a window taller than it is wide. */
  readonly distancePortrait: number;
}

/**
 * The tuning for each framing, so the rig reads one record instead of
 * choosing between fields. Everything else — field of view, pitch, yaw —
 * is shared, so the ease is a change of distance and nothing else.
 */
export const CAMERA_ZOOM: Record<CameraZoom, ZoomTuning> = {
  close: {
    distanceLandscape: CAMERA.distanceLandscape,
    distancePortrait: CAMERA.distancePortrait,
  },
  wide: {
    distanceLandscape: CAMERA.distanceLandscapeWide,
    distancePortrait: CAMERA.distancePortraitWide,
  },
};

/**
 * The zoom ladder: one world seen from five heights.
 *
 * The founder's rule is that these are levels of one connected world, not
 * five screens. So they are one list, the pinch moves through it
 * continuously, and the camera only ever eases along it — there is no cut
 * and no loading screen between two stops.
 *
 * Three of the five have something behind them today. `character` is close
 * enough that an expression and the beats of a clip read, which is what the
 * level is for. `room` is the camera the game rests at, the one the
 * screenshots were approved against. `building` is the whole flat at once,
 * as the in-game board draws it, and it is where the world lane's building
 * shell will arrive.
 *
 * `neighbourhood` and `city` are framings of a world that is still being
 * built, so they are marked `needsWorld`: the rig will not climb to them
 * until something registers a world to see from up there, which is what
 * stops a pinch ending in an empty sky.
 *
 * This ladder is the camera's alone. It answers "what am I looking at". The
 * map answers "where am I and where could I go" and starts travel; the two
 * are parallel ladders over the same address and never the same system.
 */
export type CameraLevel = 'character' | 'room' | 'building' | 'neighbourhood' | 'city';

/** What the near walls do at a given height. */
export type NearWalls =
  /** Walls between the camera and the player are cut to a lip, as in reference 04. */
  | 'cut'
  /** The roof and anything above the floor in view comes off, so the flat still reads. */
  | 'roof-off'
  /** Looking down at a world rather than into a room: nothing is taken away. */
  | 'none';

export interface CameraStop extends ZoomTuning {
  readonly level: CameraLevel;
  /**
   * Degrees above the horizon. `null` keeps the aspect blend between
   * `pitchPortrait` and `pitchLandscape`, which is what the two interior
   * stops want; the outdoor stops look further down the higher they go.
   */
  readonly pitch: number | null;
  readonly nearWalls: NearWalls;
  /** True until Lane D's world graph can show something at this height. */
  readonly needsWorld: boolean;
}

export const CAMERA_LADDER: readonly CameraStop[] = [
  {
    level: 'character',
    /**
     * Close enough to read a face and the beats of a clip: at 5.4 metres a
     * raccoon is 28% of the height of a phone held sideways.
     *
     * It came in with the room stop below. At the old 6.4 it was within a
     * tenth of where the resting camera now sits, which is not a rung —
     * a pinch between the two would have moved almost nothing. The floor
     * underneath it is the wall clearance: with the camera aimed 0.6 m up
     * and pitched 27 degrees, `clearDistance` will not let the lens inside
     * 5.18 m, so this sits a hand's breadth above the closest the flat
     * allows and the clamp still has the last word.
     */
    distanceLandscape: 5.4,
    distancePortrait: 8,
    pitch: null,
    nearWalls: 'cut',
    needsWorld: false,
  },
  {
    level: 'room',
    distanceLandscape: CAMERA.distanceLandscape,
    distancePortrait: CAMERA.distancePortrait,
    pitch: null,
    nearWalls: 'cut',
    needsWorld: false,
  },
  {
    level: 'building',
    distanceLandscape: CAMERA.distanceLandscapeWide,
    distancePortrait: CAMERA.distancePortraitWide,
    pitch: null,
    nearWalls: 'roof-off',
    needsWorld: false,
  },
  {
    /**
     * A block and a half: enough street to choose where to go, close enough
     * that the raccoon is still a raccoon. The first numbers here framed 120
     * metres from 240 metres up, which is the founder's own screenshot
     * `docs/refs/founder/04-camera-too-far.png` — a city of roofs with no
     * character anywhere in it. At 46 metres he is about a quarter of an
     * inch of phone screen, and the locator ring puts the eye on him.
     *
     * The pitch came down with the distance. Looking 48 degrees into the
     * ground is a map; 38 keeps the fronts of the buildings in the frame,
     * which is what a third-person camera is for.
     */
    level: 'neighbourhood',
    distanceLandscape: 34,
    distancePortrait: 46,
    pitch: 38,
    nearWalls: 'none',
    needsWorld: true,
  },
  {
    /**
     * The highest the ladder goes, and on a phone in portrait it is out of
     * reach: `CAMERA_READABILITY` stops the climb at the last stop where the
     * raccoon is still readable, and on a 390-wide screen that is the
     * neighbourhood. A tall window has the room for this one.
     */
    level: 'city',
    distanceLandscape: 70,
    distancePortrait: 96,
    pitch: 44,
    nearWalls: 'none',
    needsWorld: true,
  },
];

/**
 * The two framings a caller can still name. They are the bottom two stops of
 * the ladder, so the screens that ask for "close" or "wide" and the player
 * who pinches are moving the same camera.
 */
export const ZOOM_LEVEL: Record<CameraZoom, CameraLevel> = {
  close: 'room',
  wide: 'building',
};

/** Where a named level sits on the ladder. */
export function ladderIndexOf(level: CameraLevel): number {
  const found = CAMERA_LADDER.findIndex((stop) => stop.level === level);
  return found < 0 ? 0 : found;
}

/**
 * How the camera feels: the player's own zoom, the slack in the follow, the
 * push-in while a chore runs, and the height it has to keep to stay out of
 * the flat's walls. The rig reads every number from here, so the feel can be
 * tuned without opening `scene/CameraRig.tsx`.
 */
/**
 * Indoors, the frame is the room (`apps/client/src/scene/roomFrame.ts`).
 * A room narrower than the frame brings the camera in, and the aim slides
 * back from an outside wall, so a bedroom shot is the bedroom and not the
 * building's facade round it.
 */
export const ROOM_FRAME = {
  /** How far the aim may slide across, as a share of the half-frame. */
  hold: 0.6,
  /** How far it may slide from the near edge, as a share of the floor in front of the aim. */
  nearHold: 0.85,
  /** The closest a room shot comes in, as a share of the stop's distance. */
  fitMin: 0.45,
  /** Room to spare round a room fitted to the frame, metres each side. */
  fitSpare: 0.4,
  /** How long the camera takes to come in to a small room or back out. */
  fitEaseMs: 700,
} as const;

export const CAMERA_FEEL = {
  /**
   * Wheel and trackpad sensitivity, in ladder levels per pixel of `deltaY`.
   * A notch of a mouse wheel is about 120 pixels, so it moves roughly a
   * third of a level: four notches climb from the flat to the building. A
   * trackpad pinch arrives as a ctrl-wheel with much smaller deltas, so it
   * gets its own number.
   */
  wheelPerLevel: 0.0028,
  pinchWheelPerLevel: 0.018,
  /**
   * How far the fingers have to spread to come down one level: a span two
   * and a half times wider is one level closer, measured in log space so the
   * same spread moves the same distance wherever it starts.
   */
  pinchSpanPerLevel: 2.5,
  /** How quickly the framing catches up with the gesture, in milliseconds. */
  zoomGestureEaseMs: 90,
  /**
   * How long the camera takes to settle onto the nearest stop once the
   * fingers come off, in milliseconds. Long enough to read as the world
   * choosing a height rather than the gesture snapping back.
   */
  ladderSettleMs: 420,
  /**
   * How long after the last pinch or wheel notch the camera waits before it
   * eases onto the nearest stop, in milliseconds. Long enough that a wheel
   * spun in steps reads as one gesture rather than five.
   */
  settleAfterMs: 220,
  /** Two fingers closer together than this are treated as one: no pinch. */
  minPinchSpan: 24,
  /**
   * How fast the lens comes in off a wall, and how slowly it goes back out,
   * in milliseconds. In fast, out slow: half a second inside a facade is
   * worse than half a second taking the frame back.
   */
  wallPullInMs: 90,
  wallEaseOutMs: 420,
  /**
   * How long the camera takes to swing to an open quarter out of doors, in
   * milliseconds. The house view holds its bearing instantly indoors, where
   * nothing ever changes it; on a street the bearing does change, and a
   * change that is not eased is a cut.
   */
  streetYawEaseMs: 760,
  /**
   * Slack in the follow, in metres. A step, a turn on the spot or a nudge
   * against the sofa moves the raccoon without shoving the whole room: the
   * camera only takes up the walk once it is clearly a walk.
   */
  deadzone: 0.34,
  /**
   * How far past the slack the raccoon has to get before the camera closes
   * the gap completely, in metres. Inside this band the follow eases in, so
   * there is no edge where the room suddenly starts moving.
   */
  deadzoneFalloff: 0.75,
  /**
   * The push-in while an interaction runs, as a multiple of the framing's
   * distance, and how long it takes each way. Seasoning: a hand's breadth
   * closer, not a cutscene.
   */
  interactionPush: 0.9,
  interactionPushMs: 420,
  /**
   * Nothing in the flat stands taller than this, in metres: the exterior
   * walls are 2.6 and the tallest prop 2.1. The rig keeps the camera above
   * it, so however far the player zooms in, the lens never ends up inside a
   * wall, a wardrobe or the fridge.
   */
  clearHeight: 2.95,
} as const;

/**
 * The camera views a player can choose between, from Settings.
 *
 * The founder, 2026-12-08: *"there should be settings for camera views
 * flows etc many options to select and it reflect in the game"*. A view is
 * not a second camera: it is a named set of adjustments laid over the one
 * ladder above, so every stop, every pinch and every clamp still works and
 * picking a view changes the live game on the next frame.
 *
 * It is also the answer to the street-camera question that was open all of
 * 2026-12-08. The street does not have to choose between a fixed
 * three-quarter view and one over the shoulder; the player chooses, and
 * `DEFAULT_CAMERA_VIEW` says which one they start with.
 *
 * Numbers live here, in content, and never inside the rig — CLAUDE.md §8.
 */
export type CameraViewId = 'overRoom' | 'overShoulder' | 'upHigh' | 'closeIn';

export interface CameraViewTuning {
  /**
   * Degrees added to the pitch the ladder asks for. Positive looks further
   * down at the world, negative brings the lens towards head height.
   */
  readonly pitchOffset: number;
  /**
   * Multiplies the distance the ladder asks for, before the clamps. Under
   * one is closer in; the wall clearance still wins over it.
   */
  readonly distanceScale: number;
  /**
   * The stop the camera rests at when the player has not pinched away from
   * it. A view that wants to be behind a shoulder rests at the close-up.
   */
  readonly restLevel: CameraLevel;
  /**
   * Whether the camera swings round to sit behind the raccoon. False keeps
   * the fixed compass bearing in `CAMERA.yaw`, which is what the apartment
   * references are shot at and what the flat was approved against.
   */
  readonly followsFacing: boolean;
  /**
   * How quickly the bearing swings when it does follow, in milliseconds.
   * Slow enough that turning on the spot does not whip the room around.
   */
  readonly yawEaseMs: number;
  /** Multiplies the slack in the follow. A tight camera has less of it. */
  readonly slackScale: number;
}

export const CAMERA_VIEWS: Record<CameraViewId, CameraViewTuning> = {
  /**
   * The house camera, and the one every screenshot so far was approved
   * against: fixed bearing, the room in frame, near walls cut to a lip.
   */
  overRoom: {
    pitchOffset: 0,
    distanceScale: 1,
    restLevel: 'room',
    followsFacing: false,
    yawEaseMs: 0,
    slackScale: 1,
  },
  /**
   * Behind the shoulder at close to head height, turning with the raccoon.
   * Reference `21` and `22` are shot this way: the frame fills with what is
   * in front of you — lamps, planting, a stall, somebody waiting — instead
   * of with the roofs a steeper angle shows. On a screen 390 pixels tall
   * that is most of what there is to see.
   */
  overShoulder: {
    /*
     * Shallower and closer than the house camera, and it swings round to
     * sit behind the raccoon rather than holding a fixed compass bearing.
     *
     * It is not a true behind-the-head camera and must not become one
     * indoors: the rig holds the lens above `CAMERA_FEEL.clearHeight` so it
     * never ends up inside a wall, and at head height that clamp pushes it
     * right out of a five-metre room and leaves you looking at the outside
     * of the flat. Eight degrees and four fifths of the distance keeps it
     * over the walls, in the room, and clearly a different camera.
     */
    pitchOffset: -8,
    distanceScale: 0.8,
    restLevel: 'room',
    followsFacing: true,
    yawEaseMs: 520,
    slackScale: 0.35,
  },
  /** The dolls-house read: the whole flat or the whole block at once. */
  upHigh: {
    pitchOffset: 8,
    distanceScale: 1,
    restLevel: 'building',
    followsFacing: false,
    yawEaseMs: 0,
    slackScale: 1.2,
  },
  /** The house bearing, but close enough to read a face and a clip. */
  closeIn: {
    pitchOffset: -4,
    distanceScale: 1,
    restLevel: 'character',
    followsFacing: false,
    yawEaseMs: 0,
    slackScale: 0.6,
  },
};

/**
 * What a new player gets, chosen by looking at all four at 844x390.
 *
 * Over the room wins on a short wide screen. The over-the-shoulder view
 * puts more of the street in frame, which is the thing a landscape phone
 * is good for, but it also hides the raccoon behind his own head when he
 * walks towards the camera and it turns the apartment — whose walls are
 * cut for one fixed bearing — inside out. The fixed three-quarter view is
 * the one the flat, the street and every reference shot in `docs/refs` are
 * built around, so it stays the default and the shoulder is one tap away.
 */
export const DEFAULT_CAMERA_VIEW: CameraViewId = 'overRoom';

/** The order the settings menu draws them in: house camera first. */
export const CAMERA_VIEW_ORDER: readonly CameraViewId[] = [
  'overRoom',
  'overShoulder',
  'upHigh',
  'closeIn',
];

/**
 * The rule that says how far out the camera may ever go: the raccoon is
 * always on screen and always readable.
 *
 * The founder pinched out on his phone and the raccoon was gone — a city of
 * brown and green boxes with no character in the frame
 * (`docs/refs/founder/04-camera-too-far.png`). There is no view in this game
 * where losing him is correct, so the ceiling is not a distance somebody
 * picked: it is worked out from the screen. A raccoon stands
 * `characterHeight` metres tall; seen from a camera pitched `p` degrees
 * below the horizon he projects `characterHeight * cos(p)` metres across the
 * frame; at a distance `d` with the game's field of view that is
 * `viewportHeightPx * characterHeight * cos(p) / (2 d tan(fov/2))` pixels of
 * screen. `minCharacterPx` is the smallest that may ever be, so the
 * ceiling falls out as a distance, differently on every viewport. A phone in
 * portrait is the hardest case and gets the shortest leash.
 *
 * 22 px is a small figure but an unmistakable one: about a HUD icon tall,
 * with his walk still reading, and the locator below puts the eye straight
 * on him. `scene/cameraFraming.ts` does the arithmetic.
 */
export const CAMERA_READABILITY = {
  /**
   * What `normaliseCharacter` scales every raccoon to, in metres. The one
   * number that makes the rendered raccoon bigger; the camera distances
   * above only change how far away he is seen from.
   *
   * 1.1 until 9 December, and the second half of the founder's experiment:
   * *"test a slightly taller model and a closer default camera separately
   * … we should not distort the original raccoon design to solve a camera
   * problem."* The camera arm ran first and brought the resting framing
   * from 10 m to 7 m, which took him from 15.5% of a landscape phone to
   * 22.2%. He looked at that and said it is still not enough.
   *
   * So this is the model arm, and it is a change of height in world
   * metres, not a stretch: `normaliseCharacter` scales every axis by the
   * same factor, so the proportions, the head-to-body ratio and the
   * silhouette are exactly the ones in `docs/refs/characters/`. Everything
   * that hangs off a raccoon is already written as a fraction of this
   * number — the wear sockets, the nameplate, the locator's ring and pin,
   * the capsule in `CharacterRig` — so they all grow with him.
   *
   * 1.6 is measured from three rulers that agree:
   *   · the screen. At the resting 7 m and the landscape pitch of 27
   *     degrees he was 32.3% of the height of every playing size.
   *   · the flat. Its fittings are drawn for a 1.75 m tenant — door 2.1,
   *     wardrobe 2.0, sink 0.95, counter 0.92, table 0.75. At 1.1 he was
   *     1.59 times too short for his own home; at 1.6 he is 1.09, which is
   *     a tenant rather than a child in a grown-up flat.
   * Raising it is safe up to about 1.68, where the band's upper edge is;
   * past that the resting camera has to move out with him and the two arms
   * stop being separable.
   *
   * **What it leaves open, so nobody finds it by looking at a frame.** The
   * city is drawn against a different ruler from the flat: a median
   * townsperson is 1.31 m (`MARKET_STALL`'s own note), and the street's
   * props are sized off that — a market counter at 0.69, a bollard at 0.7.
   * At 1.1 the player was shorter than the crowd; at 1.6 he is a head
   * taller than it, and a market counter is at his hip rather than his
   * waist. The flat and the street cannot both be right until one ruler
   * wins. That is the crowd lane's number, not this one.
   *
   * 14 December: the founder said the characters look too big. Every
   * person is now `CHARACTER_SIZE.everyone` of the 1.6 m ruler, 1.312 m,
   * and the world stays on the ruler (`size.ts`). The resting framing is
   * unchanged, so he fills 28.4% of a landscape phone instead of 32.3% (26.5% at 0.82).
   *
   * The 28% resting floor that used to sit under this was retired the same
   * night (BUILD-FLOW ruling 3, IDEAS R-26): out of doors the game now rests
   * at `CAMERA_STREET`, about a fifth of the screen, with the street and the
   * buildings above him.
   */
  characterHeight: PERSON_HEIGHT_M,
  /** The least of him there may ever be on screen, in CSS pixels. */
  minCharacterPx: 22,
} as const;

/**
 * The street camera: low, behind the raccoon, looking down the street.
 *
 * VISUAL-REBOOT §2.1 (15 December, binding): a third-person chase camera
 * behind and a little above the raccoon, about 1.6 to 2.4 m up and 3.5 to
 * 5 m back, a 50 to 60 degree vertical lens, with the horizon in frame. The
 * player drags to orbit (`CAMERA_ORBIT`) and pinches between an
 * over-the-shoulder close view and a raised one. The high isometric view is
 * the map's alone.
 *
 * At these numbers the lens sits about 2 m up and 4.5 m back. A 1.312 m
 * raccoon is about 27% of the screen height at every playing size (the
 * share depends only on distance, pitch and lens). `cameraLadder.test.ts`
 * holds the ranges.
 *
 * Superseded: BUILD-FLOW ruling 3's 8 to 10 m street camera at 45 to 50
 * degrees, which put him at a fifth of the screen.
 */
export const CAMERA_STREET = {
  /** Vertical field of view, in degrees. */
  fov: 55,
  /** Degrees below the horizon. */
  pitch: 13,
  /** How far back the camera sits, along the arm, in metres. */
  distance: 4.6,
  /**
   * How far above the usual aim point (the raccoon's middle) the camera
   * looks, in metres. Looking at his shoulders rather than his belly puts
   * him in the lower half of the frame and the street ahead above him.
   */
  aimLift: 0.45,
  /**
   * How quickly the bearing swings round behind him, in milliseconds. Lazy
   * on purpose: a turn on the spot does not whip the street round.
   */
  yawEaseMs: 900,
  /**
   * The camera only re-aims behind him while he walks away from it or
   * across it. Walking towards the camera holds the bearing, or the stick's
   * "down" would turn him, swing the camera, and turn him again forever.
   * The half-angle, in degrees, of the cone he may face and still be
   * followed.
   */
  followWithinDegrees: 110,
  /**
   * A phone held upright. The lens is measured up and down, so the sideways
   * numbers left 27 degrees across: his back and a strip of kerb. A wider
   * lens a step further back shows the street either side of him, and the
   * lower pitch and higher aim put the way ahead above his head.
   */
  upright: { fov: 70, pitch: 11, distance: 5, aimLift: 0.65 },
} as const;

/**
 * The indoor camera (VISUAL-REBOOT §2.1): no more roofless dollhouse. A low
 * three-quarter camera inside the room, 30 to 40 degrees down, under the
 * ceiling so the ceiling, the downlights and the pendants are in frame.
 * The walls nearest it fade to a dither (`scene/camera/wallFade.ts`); none
 * is cut to a stub. The high view stays for the map stops (building and up).
 */
export const CAMERA_INDOOR = {
  /** Degrees below the horizon. */
  pitch: 34,
  /** Vertical field of view, in degrees: wide, so a room reads from inside it. */
  fov: 58,
  /** The point on him the camera aims at, above the floor, in metres. */
  aimHeight: 0.85,
  /** How far under the ceiling the lens stays, in metres. */
  ceilingClearance: 0.3,
  /**
   * A phone held upright: a wider lens, a shallower look and a higher aim.
   * At the sideways numbers the ceiling held the lens 2.9 m off and he stood
   * two fifths of the screen tall over bare floor. Looking down only 20
   * degrees lets the same arm run to nearly 4 m under the same ceiling, so
   * he is about a fifth of the screen with the room and its far wall ahead.
   */
  upright: { pitch: 20, fov: 70, aimHeight: 1.15 },
  /** The arm's length at the room stop and at the close stop, in metres, before the ceiling limits it. */
  roomArm: 4.2,
  closeArm: 2.6,
  /** The shortest the arm is ever pulled in to, in metres; nearer than this he fills the lens. */
  minArm: 1.2,
  /** The steepest it looks down on him, in degrees, when a wall leaves no room behind him. */
  steepest: 86,
  /** How far inside the flat's outer walls the lens is kept, in metres. */
  wallMargin: 0.25,
  /** In fast, out slow, as on the street: milliseconds to pull in and to ease back out. */
  armInMs: 90,
  armOutMs: 450,
  /**
   * The near-wall fade. A wall starts to fade `fadeMargin` metres in front
   * of him (toward the camera) and is at its most faded `fadeSoftness`
   * metres further on. At most `fadeMost` of it is screened away: the wall
   * is still there to read, it does not vanish.
   */
  fadeMargin: 0.6,
  fadeSoftness: 1.4,
  fadeMost: 0.82,
  /** How long the fade takes to come in and go, in milliseconds, so moving between stops never pops. */
  fadeEaseMs: 260,
} as const;

/**
 * Drag to orbit (VISUAL-REBOOT §2.1). One finger, or the mouse, dragged
 * across the world turns the camera round him. Pinch still zooms.
 */
export const CAMERA_ORBIT = {
  /** Degrees of turn per pixel dragged. */
  degreesPerPixel: 0.32,
  /** Degrees of tilt per pixel dragged up or down, and how far either way the tilt may go. */
  tiltPerPixel: 0.12,
  tiltRange: 14,
  /** Indoors the turn is held within this many degrees of the room's bearing, so the lens stays in the room. */
  indoorRange: 70,
  /** A drag shorter than this many pixels is a tap, not a turn. */
  slopPixels: 6,
  /** After he has been walking this long, in milliseconds, the turn eases back behind him. */
  returnAfterMs: 1600,
  returnMs: 1200,
} as const;

/**
 * The mark that keeps the eye on the raccoon once the camera lifts its head.
 *
 * Nameplates go the other way — they are written for the close-up and fade
 * out by the room stop, because a name over every raccoon in a street is
 * noise. This one is the opposite: it is not there while he fills the frame
 * and comes in as the camera climbs, so a wide view is a view of him and his
 * street rather than a view of the roofs.
 */
export const CAMERA_LOCATOR = {
  /**
   * Ladder positions it fades in between: nothing below, full above.
   *
   * It starts above the building stop, which is the camera the street is
   * played at. A mark over the raccoon's head while he already fills a
   * third of the frame is an interface element standing in front of the
   * game; the mark is for the views he is small in, and those are the
   * neighbourhood stop and above.
   */
  from: 2.35,
  to: 3,
  /** Ring radius and pin height as fractions of the camera's distance, so
      the mark is the same size on screen however far out the camera is. */
  ringRadius: 0.014,
  ringThickness: 0.3,
  /*
   * A marker, not a balloon.
   *
   * This was 0.03, and the comment that sat here admitted the fault without
   * naming it: about forty pixels of phone screen "against the raccoon's
   * twenty-six". A mark half again as tall as the thing it marks is not a
   * mark, it is a hat — and on the founder's phone on 10 December it was
   * the loudest object in the frame, a gold wedge wider than the raccoon's
   * shoulders. The rule it broke is the oldest one we have: nothing stands
   * in front of the game.
   *
   * Measured on the phone's 390 tall, the old 0.03 drew nineteen pixels at
   * every stop, because the mark is scaled by the camera's distance and so
   * never changes on screen. The raccoon does: fifty-two pixels at the
   * building stop, twenty-three at the neighbourhood, ten at the city. So
   * the mark passed him on the way out and at the widest view was nearly
   * twice his height. That is what the founder's phone caught.
   *
   * Now eleven pixels. Half the raccoon at the neighbourhood stop, a fifth
   * of him at the building stop, and still findable at the city stop,
   * where he is ten pixels and needs the help. It reads as a pointer
   * rather than a balloon. The ring came down with it: a ring left wide
   * around a smaller pin reads as a target painted on the floor.
   */
  pinHeight: 0.018,
  /** How far above his head the pin floats, in raccoon heights. */
  pinRise: 0.45,
  /** The brand gold, so the one thing you must find is the one gold thing. */
  colour: PROPS.gold,
  /** One breath of the ring, in milliseconds. Off with reduced motion. */
  pulseMs: 1700,
  /** How much the ring grows and shrinks over that breath. */
  pulseAmount: 0.12,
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
  /** Radians of forward lean at full sprint, and into a hard turn. */
  leanPitchAtRun: 0.1,
  leanRollAtTurn: 0.085,
  /** Turn rate, in radians a second, that counts as a hard turn. */
  turnForFullRoll: 5,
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
