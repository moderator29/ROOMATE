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
  /** The same on a phone or tablet. Never under 1: below it faces and signs turn to mush. */
  handheldLadder: [1.5, 1.25, 1],
  /**
   * What the Settings screen's graphics choice pins the pixel ratio to.
   * `auto` walks the ladder; the other three take the decision off the game
   * and give it to the player, which is what a settings screen is for.
   */
  pinned: { low: 1, medium: 1.5, high: 2 },
  /**
   * Below this for a whole sample the renderer steps down the ladder; above
   * it, back up. The gap between them is deliberate: a single threshold
   * makes a device sitting near it flicker between two pixel ratios.
   */
  dropBelowFps: 35,
  raiseAboveFps: 50,
  /** How long a sample is, and how long to wait before moving again. */
  sampleMs: 1000,
  holdMs: 4000,
  /**
   * The bottom of the ladder has to be this many times faster than the top
   * was, or pixels were not the trouble and the sharp picture comes back.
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
