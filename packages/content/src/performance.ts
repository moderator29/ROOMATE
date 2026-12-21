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
  /**
   * Samples in a row under `dropBelowFps`, with the ratio already at its
   * lowest, before the renderer eases off what it draws (`EASED`). It stays
   * eased for the session: coming back up would only make it slow again.
   */
  easeAfterSamples: 5,
  /** How long a sample is, and how long to wait before moving again. */
  sampleMs: 1000,
  holdMs: 4000,
} as const;

/**
 * How the merged city (towers, roads) is cut up so what is off screen is
 * not drawn (`perf/tileGeometry.ts` in the client). Measured over 32 views
 * down Market Row on 21 December: in one piece, 495,000 triangles in view
 * and 332,000 in the sun's shadow map; at these numbers 159,000 and 75,000,
 * for about 48 more draw calls.
 */
export const MERGED_TILES = {
  /** Side of a tile, metres. */
  tileM: 120,
  /** A part with fewer triangles than this stays whole. */
  wholeUnder: 8000,
} as const;
