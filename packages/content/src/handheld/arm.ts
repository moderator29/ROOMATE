/**
 * What a raccoon's arm may do on its way to his own face
 * (`scene/handheld/armReach.ts`): where the elbow goes, how far the wrist
 * bends, and how the turn is shared out so no one joint wrings the skin.
 */
export const ARM = {
  /** Where the elbow leans from the shoulder: out to his own side, down, ahead. */
  elbow: [0.8, 0.75, 0.25] as readonly [number, number, number],
  /** The share of the paw's turn the forearm takes along its length, and the most, degrees. */
  foreShare: 0.6,
  mostTwist: 80,
  /** A wrist is at ease inside these, degrees. */
  easyWrist: 40,
  easyTwist: 30,
  /** How straight the arm may go. */
  stretch: 0.97,
  /**
   * What a paw at his mouth keeps out of: this many points of his head's skin
   * within so far of his mouth; a paw is so long past the wrist and so thick.
   */
  face: { points: 160, withinM: 0.3, pawM: 0.12, thickM: 0.03 },
  /** Ways a round thing may come to his lips: degrees round from straight ahead (from, to, step). */
  approach: {
    round: [0, 80, 10] as readonly [number, number, number],
    spinDegrees: 15,
    /** The tips it is judged at. */
    tips: [15, 35, 55],
    cost: { wrist: 1, twist: 1, fore: 0.15, short: 900, over: 90, behind: 15, inFace: 1200 },
  },
} as const;
