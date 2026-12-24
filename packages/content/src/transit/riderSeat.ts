/**
 * Riding from his own eyes: the bars in his paws, one small dial, the street.
 *
 * Every two-wheeler shares one set of bars, placed from the eye rather than
 * from the saddle, so a bicycle and a motorcycle frame alike on a phone.
 * Places are in the hero car's cabin size (`HERO_CAR.fit` turns it to
 * metres), from the eye: ahead +Z, his left +X.
 */
export const RIDER_SEAT = {
  /** Where his eyes are: this far over the saddle and ahead of the middle, metres. */
  eye: { overSeatM: 0.62, aheadM: 0.05 },
  /** He looks this much further down than a driver does, degrees: there is no dash to see over. */
  downMore: 5.5,
  /** The lens starts in when he has swung a leg over, seconds. */
  inAfterS: 0.5,
  bars: {
    at: [0, -0.31, 0.6] as const,
    /** Out from the middle: where a paw holds, where the grip starts and where it ends. */
    pawM: 0.165,
    gripM: [0.108, 0.238] as const,
    thickM: 0.0145,
    /** How much of the front wheel's turn the bars show: all of it would hide the road behind a paw. */
    turnShare: 0.55,
  },
  /** The dial: its middle from the bars', how big, and how far it lies back, radians. */
  dial: { at: [0, 0.052, 0.036] as const, radiusM: 0.047, back: 0.5 },
  /** Where each forearm comes from, from the eye: below the picture. */
  elbow: [0.36, -0.72, 0.02] as const,
  /** How far a paw is rolled over a straight bar, radians. */
  roll: -0.7,
} as const;
