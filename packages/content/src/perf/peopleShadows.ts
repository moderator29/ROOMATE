/** How people throw their shadows in a place with many of them (`render/PeopleShadows.tsx`). */
export const PEOPLE_SHADOWS = {
  /** Further from the lens than this the spot under him is all there is: the rest is a few points of grey. */
  thrownWithinM: 14,
} as const;

/**
 * The soft spot under everybody's feet (`render/FootSpots.tsx`): how wide and
 * how dark, how far off the floor, how many at the most, and how it falls away
 * from the middle.
 */
export interface FootSpotLook {
  readonly acrossM: number;
  readonly dark: number;
  readonly colour: string;
  readonly liftM: number;
  readonly most: number;
  readonly fades: readonly (readonly [at: number, colour: string])[];
}

export const FOOT_SPOTS = {
  /** A hall or a street, where the sun's shade does the rest. */
  hall: {
    acrossM: 1.05,
    dark: 0.78,
    colour: '#000000',
    liftM: 0.012,
    most: 96,
    fades: [
      [0, '#ffffff'],
      [0.45, '#dadada'],
      [0.75, '#666666'],
      [1, '#000000'],
    ],
  },
  /**
   * A lamplit home. Its lamps cast no shadows (each would draw the room again),
   * so this alone holds him to the boards: warm, darker further out, and over
   * a rug's pile.
   */
  home: {
    acrossM: 0.92,
    dark: 0.7,
    colour: '#1a100a',
    liftM: 0.024,
    most: 12,
    fades: [
      [0, '#ffffff'],
      [0.42, '#f0f0f0'],
      [0.6, '#a6a6a6'],
      [0.8, '#404040'],
      [1, '#000000'],
    ],
  },
} as const satisfies Readonly<Record<string, FootSpotLook>>;
