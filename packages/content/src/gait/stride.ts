/**
 * What a walk or run clip does with a raccoon's feet, measured off the clip.
 *
 * The rig used to play every body's walk against one assumed speed, so twenty
 * leg lengths shared one pace and every foot slid (22 December: 79 to 96 cm
 * a step at walking speed). These are the numbers that tie the clip to the
 * floor instead. They are measured, never typed: `pnpm gait:measure` reads
 * each shipped model and writes `strides.ts`, and a test fails when a model
 * and its numbers disagree.
 */

export interface ClipStride {
  /** Seconds one cycle (a left step and a right step) takes at the clip's own pace. */
  readonly cycleSeconds: number;
  /** Whole cycles in the clip. */
  readonly cycles: number;
  /** Seconds into the clip at which the left foot first lands. */
  readonly leftLandsAt: number;
  /** Where in the cycle each foot lands, left then right, 0 to 1 from the left foot's landing. */
  readonly lands: readonly [number, number];
  /** The share of the cycle each foot then stays down, left then right. */
  readonly down: readonly [number, number];
  /**
   * Metres of floor one cycle covers with its planted feet, on a body of the
   * contract's height and a girth of 1 (a build's girth scales it).
   */
  readonly strideM: number;
  /**
   * Where the middle of a step falls ahead of the hip joint, metres, same
   * body. Negative is behind: the generated clips carry the pelvis well ahead
   * of the feet, which a planted foot cannot follow on legs this short.
   */
  readonly stepsAheadM: number;
}

export interface CharacterStride {
  readonly walk: ClipStride;
  readonly run: ClipStride;
  /** Hip joint to ankle with the leg straight, metres, same body. */
  readonly legM: number;
  /** How high the ball of the foot's joint is over the floor when the foot is down, metres, same body. */
  readonly soleM: number;
}
