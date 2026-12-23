/**
 * What the renderer is allowed to do to keep the frame rate up.
 *
 * Game-feel numbers, so they live here rather than in the component that
 * reads them: the floor the game is held to is a product decision (30 fps
 * on a mid-range phone, 60 on a recent one), and the step the renderer
 * drops to in order to meet it is the same decision seen from the other
 * side. CLAUDE.md section 8 is about where a number lives, not which
 * package reads it.
 */
export const RENDER_QUALITY = {
  /** The pixel ratios the renderer may use on `auto`, best first. */
  ladder: [2, 1.5, 1],
  /**
   * The same on a phone or tablet, which starts on the second rung: 2 is for
   * one with room to spare. Never under 1: below it faces and signs turn to mush.
   */
  handheldLadder: [2, 1.5, 1.25, 1],
  /** The rung each starts on. */
  startStep: { desk: 0, handheld: 1 },
  /**
   * What the Settings screen's graphics choice pins the pixel ratio to.
   * `auto` walks the ladder; the other three take the decision off the game
   * and give it to the player, which is what a settings screen is for.
   */
  pinned: { low: 1, medium: 1.5, high: 2 },
  /**
   * Really slow, below the 30 frames the game is held to, for this many
   * samples together: the renderer steps down. One hitch costs nothing.
   */
  dropBelowFps: 28,
  dropAfterSamples: 2,
  /** A step back up to where it started: this fast, without a break, for this long. */
  raiseAboveFps: 50,
  raiseAfterMs: 8000,
  /** And above where it started: nothing short of full speed, for longer. */
  sharpenAboveFps: 57,
  sharpenAfterMs: 20000,
  /** A step up that turns slow within this was one too many, and is not tried again this visit. */
  provenAfterMs: 30000,
  /** How long a sample is, and how long to wait before moving again. */
  sampleMs: 1000,
  holdMs: 4000,
  /**
   * The bottom of the ladder has to be this many times faster than where the
   * steps down began, or pixels were not the trouble and the sharp picture comes back.
   */
  pixelsHelpedBy: 1.15,
  /** Below this the phone is under the 30 frames the game is held to, less a little for the clock. */
  reliefBelowFps: 27,
  /** How long it may stay there, with no pixels left to give, before the scene is thinned. */
  strainedAfterMs: 6000,
  /** And before the next scene opens a graphics tier down. */
  strugglingAfterMs: 18000,
} as const;

/**
 * How the merged city (towers, roads, street furniture) is cut up so what is
 * off screen is not drawn (`perf/tileGeometry.ts` in the client). All tiles
 * of a material are one draw call (`render/TileBatch.tsx`), so the size is a
 * balance of triangles against a sphere test per tile per frame.
 */
/**
 * How near the camera comes to a tile of the city's towers before what stands
 * proud of their walls is drawn: mullions, ledges, piers, the shrubs on their
 * roofs. Metres. Fourteen to forty-five centimetres wide, they are one to
 * three points across on a phone from here, on walls painted with the same lines.
 */
export const TOWER_RELIEF_NEAR_M = 90;

export const MERGED_TILES = {
  /** Side of a tile, metres. */
  tileM: 60,
  /** The same for small dressing packed close together, such as one corner's windows. */
  closeTileM: 24,
  /** A part with fewer triangles than this stays whole. */
  wholeUnder: 1000,
} as const;
