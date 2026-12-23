/**
 * The camera: every number the rig, the zoom ladder and the camera's
 * controls are tuned by. Framing per device and per hold lives here as data.
 *
 * Moved whole out of `palette.ts` on 22 December 2026; lane `controls` owns
 * this file. The rig that reads it is `apps/client/src/scene/CameraRig.tsx`.
 */

import { PROPS } from './palette.js';
import { PERSON_HEIGHT_M } from './size.js';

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
   * The camera watches his drawn body rather than the mover while the two
   * are within this of each other, in metres: a seat or a bed is a step
   * away, never a room away.
   */
  bodyFollowWithin: 2.5,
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
   * The slack along the line to the lens under the low indoor camera. It is
   * small because slack there is not a still room, it is his size: standing
   * 0.34 m nearer the lens than its aim he read 22 to 23 percent of the
   * screen where the ruling is 20, and 28 where it is 25 (measured
   * 22 December). At 0.05 m it is a third of a point.
   */
  deadzoneDepth: 0.05,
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

/** The kinds of ground there are out of doors, as the camera frames them. A room has its own (`CAMERA_SUBJECT`, `CAMERA_INDOOR`). */
export type OutdoorKind = 'street' | 'square';

/**
 * Where things land in the picture, as shares of the screen: what a framing
 * is chosen by. The lens that puts them there is worked out
 * (`outdoorLens` in `scene/cameraFraming.ts`), so nothing here is an angle
 * or a distance, and it is the same picture at every playing size.
 */
export interface OutdoorFrame {
  /** The horizon, down from the top. */
  readonly horizon: number;
  /** How much of the height he takes, ears to toes. */
  readonly subject: number;
  /** His feet, down from the top. */
  readonly feet: number;
  /** How far he stands off the middle, toward the stick's side, as a share of the width. */
  readonly aside: number;
}

/**
 * The camera out of doors: low, behind the raccoon, looking the way the
 * street runs.
 *
 * It was a pitch, a distance and an aim, and it followed the way he faced.
 * At 390x844 that was his back against a shop window, half the picture bare
 * road, and no horizon (Market Row, 22 December).
 */
export const CAMERA_STREET = {
  /** Vertical field of view, in degrees, on a wide screen and on a phone held upright, where the same lens would show a strip of kerb. */
  fov: 55,
  upright: { fov: 70 },
  /**
   * The picture, per kind of place. A square is seen a little further out,
   * with more of its ground and its sky.
   */
  frame: {
    street: { horizon: 0.37, subject: 0.18, feet: 0.66, aside: 0.06 },
    square: { horizon: 0.36, subject: 0.17, feet: 0.64, aside: 0.05 },
  } satisfies Record<OutdoorKind, OutdoorFrame>,
  /** The height the scenes give as the point to watch, in metres off the ground; the lens aims from there. */
  watched: 0.6,
  /**
   * How long the view takes to come round, and to change from one kind of
   * place to the next, in milliseconds: the interface's scene time
   * (`--rm-scene`), eased in and out.
   */
  settleMs: 520,
  /** However far round it has to come, it goes no faster than this, in degrees a second: turned back on his way, the street spun. */
  fastest: 11,
  /** Which way the view looks (`scene/camera/streetHeading.ts`). Everything here is counted in metres walked, so nothing turns while he stands. */
  heading: {
    /** Metres over which the way he is going is averaged: a doorway's worth of side step is not a new way. */
    overMetres: 1.2,
    /** How settled that average has to be before it is believed, 0 to 1. */
    settled: 0.6,
    /** How straight back he has to be going for the view to turn round after him. */
    back: 0.8,
    /** How straight down a crossing street, and how far from his own, for the view to take the corner. */
    corner: 0.85,
    leaves: 0.5,
    /** In a square, the turn he has to make before the view follows, in degrees. */
    squareTurn: 30,
    /** What may be left of a turn once he has walked on from it, in degrees. */
    squareLeft: 8,
    /** Facing a street this squarely across, he has not chosen an end of it: the view takes the longer one. */
    undecided: 0.35,
    /** How far past a street's edge still counts as on it, in metres: a doorway, a step. */
    edgeMetres: 2,
    /** The view must run this far before it meets a wall, in metres, or another way is looked for. */
    openMetres: 16,
    /** The turns tried, in degrees, nearest first, when it does not. */
    tries: [0, 30, -30, 60, -60, 90, -90, 135, -135, 180],
  },
  /**
   * Slack in the follow out of doors, in metres. Less than in a room: here
   * slack is him standing off his place in the picture.
   */
  slack: 0.1,
  /** How far the aim leads him when he walks across the picture, in metres. */
  lead: 0.45,
  /**
   * What stands on the street between the lens and him: posts, signs, trunks,
   * cars (`scene/camera/streetThings.ts`). The lens looks ahead along the way
   * he goes and is already to one side when he passes one.
   */
  things: {
    /** How far to either side the lens may stand, in degrees, and the step between two places it weighs. */
    widest: 40,
    step: 5,
    /** How long one step takes, in seconds, and how many it looks ahead: the turn is never faster than a step a step. */
    stepS: 0.12,
    steps: 18,
    /** How near it comes when no side is clear, as a share of its reach. */
    closer: 0.8,
    /** The furthest it trails him at a run, in metres along the ground: further, and he is under a sixth of the picture. */
    furthest: 4.9,
    /** How long the lens takes to settle where it is going, in milliseconds. */
    settleMs: 400,
    /** What it keeps between itself and a shop's front (past the awnings), and the least it stands off any wall, in metres. */
    front: 1.9,
    wall: 0.7,
    /** Nearer to the lens itself than this, in metres, a post is as good as in it. */
    touch: 0.45,
    /** The least it keeps from a post's skin as it goes by, how far off it starts to step aside, and what is too wide to be a post, in metres. */
    post: { clear: 0.28, over: 1.1, widest: 1 },
    /** Slower than this he stands, in metres a second, and the lens with him, unless where it is costs more than this. */
    stands: { pace: 0.6, cost: 1.8 },
    /** What each thing costs, weighed against the others: him covered, the picture covered, a front too near, a post at the lens, standing aside, moving, coming closer. */
    cost: {
      him: 18,
      picture: 0.8,
      front: 1,
      wall: 40,
      touch: 12,
      aside: 0.12,
      move: 0.03,
      closer: 0.12,
    },
  },
} as const;

/**
 * The indoor camera (VISUAL-REBOOT §2.1): no more roofless dollhouse. A low
 * three-quarter camera inside the room, 30 to 40 degrees down, under the
 * ceiling so the ceiling, the downlights and the pendants are in frame.
 * The walls nearest it fade to a dither (`scene/camera/wallFade.ts`); none
 * is cut to a stub. The high view stays for the map stops (building and up).
 */
/**
 * How much of the screen's height the raccoon takes indoors, as shares of
 * it. This is the one place his size on the glass is chosen: the rig turns
 * a share into a distance for the lens each hold has
 * (`indoorLens` in `scene/cameraFraming.ts`), so nothing here is in metres
 * and nothing in the rig knows a room.
 *
 * The ruling of 22 December, made smaller that evening ("make it more
 * small"): at rest he is under a fifth of the screen, 18 hundredths, so the
 * whole room is in view; a pinch, the wheel or the keys take him in to
 * three tenths and out to about a sixth, and the zoom he chooses is kept.
 * `closer` is the quarter-of-the-screen framing kept beside it, so choosing
 * between the two is changing `rest`.
 */
export const CAMERA_SUBJECT = {
  presets: { roomInView: 0.18, closer: 0.25 },
  rest: 'roomInView',
  /** Zoomed right in, and right out. */
  nearest: 0.3,
  farthest: 0.16,
  /**
   * How tall he reads to the lens, in metres. He stands 1.33 to 1.35 as
   * drawn, ears included, but his muzzle and toes are nearer the lens than
   * his middle, which the share is worked out at. With 1.39 his posed
   * outline is 20.1 to 20.7 percent for 20 and 25.2 to 26.1 for 25 at the
   * flat's eight spots (22 December); what is left is the breath he is on.
   */
  height: 1.39,
} as const satisfies {
  presets: Record<string, number>;
  rest: string;
  nearest: number;
  farthest: number;
  height: number;
};

export const CAMERA_INDOOR = {
  /*
   * The lens, per hold, as data. The numbers at this level are a wide
   * screen's: a phone held sideways, a tablet on its side, a desktop.
   * `upright` is a phone held upright. Between the two shapes the rig
   * blends, so a tablet held upright is mostly the upright camera.
   *
   * The look-down is shallow on purpose. The lens stays under the ceiling,
   * so how far back it can stand is the headroom over the point it aims at
   * divided by the sine of the look-down: at 2.8 m of ceiling, a sixth of
   * the screen needs nearly 6 m of arm upright, and only a look-down under
   * 19 degrees lets the arm run that far. A room with a higher ceiling says
   * so (`RoomSpan.ceiling`) and could be looked into more steeply.
   */
  /** Degrees below the horizon. */
  pitch: 14,
  /** Vertical field of view, in degrees. */
  fov: 58,
  /** The point on him the camera aims at, above the floor, in metres. */
  aimHeight: 0.7,
  /**
   * How far the aim stands to the side of him, in metres, toward the action
   * keys, so he stands a little toward the stick's side and the gold key's
   * column is clear of him. None on a wide screen, where there is room.
   */
  sideShift: 0,
  /**
   * A phone held upright: a wider lens, aimed just under his chest, so the
   * floor he can walk to is in the picture and his feet stand well above
   * the controls.
   */
  upright: { pitch: 18, fov: 70, aimHeight: 0.7, sideShift: 0.3 },
  /**
   * Where on the zoom ladder the low camera is at its widest. The room stop
   * is 1 and the building stop, a different camera with the roof off, is 2:
   * from 1 to here the arm runs out to `farArm`, and only past here does
   * the low camera start to hand over.
   */
  wideEnd: 1.35,
  /** How far under the ceiling the lens stays, in metres. */
  ceilingClearance: 0.2,
  /** The shortest the arm is ever pulled in to, in metres; nearer than this he fills the lens. */
  minArm: 1.2,
  /** In fast, out slow, as on the street: milliseconds to pull in and to ease back out. */
  armInMs: 90,
  armOutMs: 450,
  /**
   * The near-wall fade. A wall, and what hangs on it, is gone where it
   * stands between him and the lens: it starts to go `fadeMargin` metres in
   * front of him (toward the camera) and is `fadeMost` gone `fadeSoftness`
   * metres further on. The margin is under his own radius, so a wall he
   * stands right against on the camera's side cannot hide him; the band is
   * a few centimetres, so the wall ends at a clean line. It was 0.35, and a
   * wall running along the line of sight showed that as a wide strip of
   * dots; and `fadeMost` is
   * all of it, because the lens may stand outside the flat and a wall left
   * a fifth there is a haze over the whole room.
   */
  fadeMargin: 0.1,
  fadeSoftness: 0.03,
  fadeMost: 1,
  /** How long the fade takes to come in and go, in milliseconds, so moving between stops never pops. */
  fadeEaseMs: 260,
} as const;

/** A kind of place, as the follow camera frames it. */
export type FollowKind = 'small' | 'room' | 'hall';

/** One kind of place: how tall he stands in the picture, the lens, and how far it looks down. */
export interface FollowProfile {
  /** The share of the picture's height he takes. The arm follows from it (`armForShare`). */
  readonly share: number;
  /** And on a wide window, where a small room is all wall from further off. */
  readonly wideShare: number;
  /** Vertical field of view, in degrees: a phone held upright, and a wide screen. */
  readonly upright: number;
  readonly wide: number;
  /** Degrees below the horizon. */
  readonly tilt: number;
}

/**
 * The camera indoors, and everywhere a room's walls are near: the standard
 * follow camera (23 December 2026, `docs/DECISIONS.md`). It stands close
 * behind him, a little over his head, and looks where he goes. The world is
 * solid: nothing is faded for it, so it measures the room there is
 * (`scene/camera/clearance.ts`) and stands inside it.
 */
export const CAMERA_FOLLOW = {
  /**
   * Upright, a phone sees half as wide as it sees tall: 70 degrees of height
   * is 36 of width, and he filled every room. So the lens is wide there.
   */
  profiles: {
    small: { share: 0.28, wideShare: 0.32, upright: 84, wide: 58, tilt: 14 },
    room: { share: 0.225, wideShare: 0.24, upright: 82, wide: 60, tilt: 14 },
    hall: { share: 0.185, wideShare: 0.2, upright: 74, wide: 56, tilt: 12 },
  } satisfies Record<FollowKind, FollowProfile>,
  /** Rooms up to this big are small, and from this big are halls, in square metres. */
  smallUpTo: 18,
  hallFrom: 90,
  /** How long the picture takes to change from one kind of place to the next, in milliseconds. */
  profileMs: 900,
  /** The point on him it watches: the top of his chest, in metres off the floor. */
  aim: 0.92,
  /** Held right in on a wide window it looks this many degrees to his right, clear of the buttons there. */
  leansWide: 7,
  /** Held right in it looks this much lower on him, in metres. */
  aimsLower: 0.2,
  /** Under a hanging lamp the lens is this far below it, from this far round it, in metres. */
  lamps: { under: 0.25, clear: 0.35 },
  /** The player's own zoom, as shares of the arm: right in and right out. */
  zoom: { near: 0.68, far: 1.35 },
  /** Keeps up with him, in milliseconds: enough to take the tremble out of a step. */
  followMs: 40,

  /** Half his width as the lens has to see him, in metres: a door frame may not cut him. */
  shoulder: 0.27,
  /**
   * Somebody else between the lens and him: nobody is ever faded, so the lens
   * goes round them, to `most` degrees, till `clear` metres are free beside
   * them, and keeps `touch` metres off anybody. Nearer him than `beside`
   * metres they stand with him. Where there is no way round somebody within
   * `half` metres of its line it comes in past them, to `least` metres of him.
   */
  others: {
    clear: 0.62,
    beside: 0.75,
    touch: 0.6,
    half: 0.3,
    least: 1.1,
    most: 38,
    /** Once he has stood still for `stillMs` it goes as far as this for a clear view of him. */
    mostStill: 110,
    stillMs: 250,
    settleMs: 700,
    fastest: 80,
  },

  /** How far off a wall or a tall piece the lens stays, in metres, and never nearer than the second. */
  spare: 0.15,
  leastSpare: 0.11,
  /** How far under a ceiling it stays, in metres. */
  underCeiling: 0.22,
  /**
   * The arm sees a wall or a door frame coming from the side: what stands a
   * radian off its line may be this many metres nearer than the arm is long.
   */
  sidelong: 4.5,
  /** And it measures from where he will be this much later, at the pace he has, in seconds. */
  foresees: 0.36,
  /** From his first step it reckons with at least this pace, in metres a second. */
  foreseesPace: 2.5,
  /** In quickly, but eased; out only after a while of clear space, and slowly. Milliseconds. */
  inMs: 110,
  outAfterMs: 500,
  outMs: 650,
  /** Held right in it does not wait like that: the moment there is room it goes back. */
  outTight: { afterMs: 0, outMs: 120 },
  /** It is never anywhere at once: how long it takes to a new place, in milliseconds, and the fastest it moves against him, in metres a second. */
  glideMs: 60,
  fastest: 11,
  /** Lost behind a corner for this long, with no way round, it cuts to where it belongs. Milliseconds. */
  blindMs: 200,
  /**
   * Over all the rules, how fast the lens itself may go: metres a second
   * against him where all of him is in sight, and where something hides him;
   * how quickly it gets up to that, and how it settles; and degrees a second
   * it may turn, and may where he is out of the picture or about to leave it.
   * Only put down somewhere new is it there at once.
   */
  cap: {
    calm: 4.5,
    hidden: 8,
    gathers: 40,
    easesMs: 70,
    turns: 180,
    turnsLate: 270,
    /** With him wholly out of the picture, further off than this many times the way to its edge. */
    turnsLost: 450,
    lost: 1.4,
    turnGathers: 1800,
    /** He is about to leave the picture from this share of the way to its edge. */
    leaves: 0.4,
    /** From this share it holds back in the way it looks, and comes round as it turns: wholly so, this many degrees on. */
    holds: 0.4,
    round: 4,
  },

  /**
   * What a spot for the lens costs, in seconds of a bad picture: every metre
   * it is nearer him than `metres`, being hidden from him, every degree the
   * view must turn past what is in the picture anyway, a wall on the way to
   * it, a metre off where the rules would have it, and a metre of changing
   * its mind. The rules' own spot has `own` in its favour.
   */
  ahead: {
    metres: 1.6,
    near: 1,
    hidden: 2,
    turn: 1 / 180,
    visible: 18,
    /** No way to it at all but through him, who is this broad to the lens, in metres from his middle. */
    route: 0.8,
    broad: 0.6,
    leaves: 0.5,
    legs: 0.4,
    /** Somebody within `wide` metres of the line to him. */
    person: 0.25,
    wide: 0.32,
    stray: 0.05,
    change: 0.15,
    own: 0.15,
    /** Once he stands the rules' own spot has this much more every second, to `restsMost`: the lens goes back to its distance. */
    rests: 6,
    restsMost: 4,
    /** But it does not pass him by for that: further round him than this, in degrees, the rules go on from where it stands, after so many seconds. */
    restsWithin: 90,
    restsAfter: 0.12,
    /** And they do where their own spot is this much nearer him, in metres: it does not come in to go out again. */
    restsNearer: 0.4,
    /** From there it goes round him as far as this for the room to stand back, in degrees. */
    restsRound: 130,
    /** And never closer past him on the way than this, in metres. */
    restsPast: 1.4,
  },

  /**
   * Held in close it does not climb: it stays behind his shoulder and looks
   * down no more than `squeezed` degrees, a little wider. Only in a dead end,
   * with less than `deadEnd` metres behind him, does it go up, to `steepest`;
   * and it is never nearer his chest than `nearest`, whatever that takes.
   */
  squeezed: 24,
  widest: { upright: 94, wide: 80 },
  /** ...as soon as he would take more than this share of the picture's height. */
  fills: 0.42,
  deadEnd: 1,
  steepest: 40,
  nearest: 0.95,
  /** Nearer than this on the floor plan it is over his head, and moves to at least the second, in metres. */
  overhead: 0.35,
  /** It stands this clear of a plant or a chair, and steps out of one this much at a time, in metres. */
  soft: { clear: 0.14, step: 0.04 },
  beside: 0.6,
  /** And at least this, where there is such a place at hand. */
  besideBest: 1.2,
  /** With only his fur behind a corner it slides there no faster than this, in metres a second. */
  slideFastest: 14,
  /** It looks this far ahead of him, in seconds of his pace: he runs with his head out in front. */
  leads: 0.06,

  /** Coming round behind him. A room is one place seen from one side: it turns seldom, and once. */
  turn: {
    /** The way he goes is averaged over this many metres walked: a wiggle is not a way. */
    overMetres: 0.7,
    /** How settled that average must be, 0 to 1. */
    settled: 0.62,
    /** He may go this far off its line, in degrees, and it stays where it is... */
    cone: 50,
    /** ...until he has walked this many metres that way. Then it comes round to within `until`. */
    afterMetres: 1.5,
    until: 5,
    /** Making for a doorway this near, in metres, it lines up with the opening after this much less. */
    door: { within: 2.6, afterMetres: 0.35 },
    /** Walking towards the lens, within this many degrees of straight at it, it keeps ahead of him... */
    towards: 40,
    /** ...until he has come this far that way, in metres. */
    towardsMetres: 2.4,
    /** Or this far only, with no room to keep ahead of him and room behind him. */
    facedMetres: 0.5,
    /** How long a turn takes to settle, in milliseconds, and the fastest it goes, in degrees a second. */
    settleMs: 1000,
    fastest: 60,
    /**
     * With less than `needs` metres of room behind him the lens goes back
     * along the way he came, which is always clear, as far as `trail` metres
     * of it, until there is `spare` more than it needs. Where that is round
     * the other side of him, more than `across` degrees, it swings round him.
     * With no way behind him it takes the nearest side with room.
     */
    needs: 1.9,
    spare: 0.25,
    /** Walking at the lens with less than this behind it, it steps aside for him instead. */
    asideUnder: 1.5,
    /** A place on the way he came nearer him than this is no place: it looks from where he is and not from where he will be. */
    crumbsFrom: 0.26,
    /** Standing still, it moves only when it has less room than this, and more to one side. */
    standsWith: 1.75,
    trail: 3.6,
    across: 100,
    openWithin: 120,
    /** What standing in front of him counts, where no room at all counts 3, while he walks away from the lens. */
    inFront: 2,
    hurry: { settleMs: 300, fastest: 270 },
  },
  /** His own drag is kept while he stands, and until he has walked this long after it, in milliseconds. */
  hisForMs: 2500,
  /** The view tilts between these, in degrees below the horizon. */
  lowest: -5,
  highest: 45,
} as const;

/** The lens in a hall whose walls do not fade (`scene/camera/insideHall.ts`), metres. */
export const CAMERA_HALL = {
  /** How far off a wall it stands: clear of a door's frame and of what stands along the wall. */
  wallMetres: 1,
  /** He may stand nearer one than that, and then so may the lens, to this. */
  leastMetres: 0.35,
  /** As high as it climbs when a wall keeps it near him. */
  topMetres: 4.4,
  /** Nearer over his head than this it looks past him, into the hall. */
  overheadMetres: 1.8,
} as const;

/**
 * Seeing through his eyes (the founder, 23 December: "my character won't be
 * showing, would just be like I'm in his eye"). His body is not drawn, the
 * lens is where his head is, and the stick and the drag work as they always do.
 */
export const CAMERA_EYES = {
  /**
   * How far over his head joint the lens looks from, in metres: standing it
   * is near 1.2 m, over a counter (0.92) and level with a friend's face.
   */
  overHeadM: 0.36,
  /** The view across he would have, in degrees, and what the view up and down may be to come near it: upright it gets 47 across, sideways 85. */
  across: 58,
  tall: { min: 46, max: 86 },
  /** Where he looks to start with, in degrees below level, and how far up and down he may look. */
  restDown: 5,
  up: 55,
  down: 62,
  /** Degrees of look up or down for a degree of the camera's own tilt: a drag moves both alike. */
  tiltScale: 2.2,
  /** How long the lens takes to follow his head up and down, and his feet, in milliseconds. A step is never felt. */
  riseMs: 260,
  followMs: 70,
  /** Further than this in one frame, in metres, he was put down there, and the lens with him. */
  putDownM: 2,
  /** The nearest thing drawn, in metres: nearer than a wall he stands against. */
  nearM: 0.18,
  /** After walking this long with no hand on the view, it eases round to where he goes, and how slowly. */
  turnsAfterMs: 500,
  turnMs: 620,
  /** Walking back toward the lens, past this many degrees off, the view stays: he steps back, he does not spin. */
  turnsWithin: 125,
  /** How long the way in and out of his eyes takes, in milliseconds. */
  blendMs: 420,
  /** Nearer his own eyes than this share of the way, he is not drawn. */
  hiddenPast: 0.55,
  /** Pinching out this far on the ladder is stepping back out of his eyes. */
  leavesAt: 0.12,
} as const;

/**
 * Drag to orbit (VISUAL-REBOOT §2.1). One finger, or the mouse, dragged
 * across the world turns the camera round him. Pinch still zooms.
 */
export const CAMERA_ORBIT = {
  /** Degrees of turn per pixel dragged. */
  degreesPerPixel: 0.32,
  /** Degrees of tilt per pixel dragged up or down, and how far the view may be tilted up and down. */
  tiltPerPixel: 0.12,
  tiltUp: 18,
  tiltDown: 32,
  /** A drag shorter than this many pixels is a tap, not a turn. */
  slopPixels: 6,
  /** How long after his last touch the camera is still his, in milliseconds. Nothing turns it back before then. */
  heldForMs: 1200,
  /** After he has been walking this long, in milliseconds, the turn eases back behind him. */
  returnAfterMs: 2500,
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

/**
 * Furniture in the way of the low indoor camera (`scene/camera/foregroundFade.ts`).
 *
 * A wall between the lens and him fades in the shader. A piece of furniture
 * cannot be cut that way without showing its hollow inside, so the whole
 * piece is taken away, eased, in two cases, with whatever stands on it:
 *
 * - It stands close under the lens, where anything in view is a blur across
 *   the bottom of the frame.
 * - It covers him on the glass. What counts is how much of his outline it
 *   hides from where the lens is, not how tall the piece is: looking down
 *   20 to 25 degrees from three metres, a coffee table hides his shins and
 *   a desk hides him to the waist.
 *
 * A piece is here or gone, never left half drawn, and it comes back a hand's
 * breadth later than it went, so it does not flicker when he stands on the
 * line. The raccoon himself is never faded.
 */
export const CAMERA_FOREGROUND = {
  /** Half his width as the lens sees him, in metres: how far to each side of his middle he is looked for. */
  bodyHalfWidth: 0.3,
  /** Over this share of his outline hidden, a piece goes. */
  coverGone: 0.1,
  /** A cupboard or a counter he is using stays until it hides more of him than this: his shins, not his chest. */
  coverInUse: 0.35,
  /** A piece that is away is judged this much bigger all round, in metres, so it comes back only once he is clear of it. */
  coverBack: 0.12,
  /** Nothing drawn from a model stands within this of the lens, in metres. */
  nearLens: 2.2,
  /** A wide piece is cleared from further off: when its half width is this share of its distance. */
  nearSpread: 0.45,
  /** A piece cleared for being near the lens comes back this many metres further off. */
  nearBack: 0.35,
  /** Nothing whose top is under this is ever cleared, in metres: a rug, a mat, a floor mark. */
  flat: 0.12,
  /** How long a piece takes to go and come back, in milliseconds. Nothing pops. */
  easeMs: 200,
} as const;

/** Where the player's own zoom is kept between rooms and sessions (`scene/camera/zoomMemory.ts`). */
export const CAMERA_MEMORY = {
  storageKey: 'roomate.camera.v1',
} as const;

/**
 * The first look on arriving somewhere (`scene/camera/arrival.ts`): the lens
 * stands a quarter to the front of him, holds, then eases to where the rig
 * would have it. He sees his own face once before he sees his back. That is
 * for coming home; anywhere else he sees the place first.
 */
export const CAMERA_ARRIVAL = {
  /**
   * Anywhere but home the lens comes in behind him instead, within this many
   * degrees of straight behind, so the first picture is the place he faces.
   */
  behindDegrees: 50,
  /** How far off straight-on the lens stands, in degrees: a three-quarter view of his face. */
  frontQuarterDegrees: 35,
  /** How long it holds if he does not move, in milliseconds. A push on the stick ends the hold at once. */
  holdMs: 2000,
  /** Over this speed, in metres a second, he is walking and the hold is over. */
  walkingSpeed: 0.1,
  /** Moved further than this in one frame, he was put there and did not walk, in metres: the mover's longest step is 0.2. */
  putDownMetres: 3,
  /** How long the ease round takes, in milliseconds. */
  easeMs: 1400,
  /**
   * The most one frame may count towards the hold or the ease, in milliseconds.
   * The frames just after a room appears are the slowest a phone draws; a
   * hitch there must not spend the look he was meant to see.
   */
  longestFrameMs: 100,
} as const;

/**
 * What has to be clear between the player and the lens when a room is first
 * shown (`packages/sim/src/ai/clearView.ts`): the length of the indoor arm,
 * at its longest.
 */
export const FIRST_LOOK = {
  reachMetres: 6.2,
  /** To either side of that line: a body's width and his own. */
  sideMetres: 0.95,
  /**
   * A roommate setting off from a standstill turns to his way first, at this
   * pace, until he is this near to it: at the gait's own rate an about-turn
   * is a quarter of a second, and reads as a jump.
   */
  turnDegPerSec: 240,
  turnedWithinDeg: 20,
  /** Between two of them, wherever they are put instead. */
  apartMetres: 0.9,
} as const;
/**
 * The same line in ordinary play (`packages/sim/src/ai/leaveTheLine.ts`): a
 * flatmate with nothing to do, who stands between the lens and a player who
 * is standing still, takes a step or two out of it.
 */
export const STEP_ASIDE = {
  /** How long the player has stood still before anybody minds, in seconds. */
  stillSeconds: 1.5,
  /** Between two looks at who is in the way, in seconds. */
  checkSeconds: 1,
  /** The least between two moves of the same one, in seconds. */
  restSeconds: 10,
  /** Half a body seen across, in metres: his and the player's. */
  bodyHalfMetres: 0.32,
  /** How tall a body is, in metres: under the line to the lens he hides nobody. */
  bodyTallMetres: 1.3,
  /** The point of the player that has to be seen, above the floor, in metres. */
  seenAtMetres: 0.7,
  /** How far clear of the line he goes to stand, past only just out of it, in metres. */
  spareMetres: 0.15,
  /** The steps he will take, in metres, the shortest that does it. */
  steps: [0.6, 0.9, 1.3, 1.8],
  /** How many ways he looks for room. */
  ways: 12,
  /** Between him and anybody else where he goes, in metres. */
  apartMetres: 0.7,
  /** Nearer than this he is there, in metres. */
  thereMetres: 0.08,
  /** Longer on the way than this, he stops where he is, in seconds. */
  patienceSeconds: 3,
} as const;

/**
 * Who is speaking (`scene/camera/speakerTurn.ts`): the lens turns until the
 * player and the speaker are both in the picture, and comes back after.
 */
export const CAMERA_SPEAKER = {
  /** The most the lens turns for a talker, either way, in degrees. */
  turnsWithin: 70,
  /** The share of the picture's half width a speaker has to stand inside. */
  inside: 0.72,
  /** Nearer the lens than this, in metres, he is a wall of fur and not a face. */
  nearest: 1.6,
  /** And at no less than this share of the player's own distance, or he fills the foot of the picture. */
  nearestShare: 0.55,
  /** A raccoon's width, in metres, and how much of it one may hide of the other. */
  bodyMetres: 0.62,
  /** How far back the arm may go when a turn alone will not hold both. */
  armScales: [1, 1.2, 1.45],
  /** A step back counts as this many degrees of turning. */
  stepBackDegrees: 20,
  /** How far the aim may leave him for the speaker, as a share of the way between them: he is the middle of the picture. */
  aimShares: [0],
  /** And each of those steps counts as this many degrees: he is the middle of the picture until he cannot be. */
  stepAsideDegrees: 25,
  /** How long the turn takes to settle, in milliseconds. */
  settleMs: 420,
  /** Quiet for this long, in milliseconds, and the lens goes back. */
  holdMs: 1200,
  /** The player turned the lens himself: it is his for at least this long, in milliseconds, and to the end of the talk. */
  yieldMs: 6000,
} as const;
