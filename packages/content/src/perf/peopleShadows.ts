/** How people throw their shadows in a place with many of them (`render/PeopleShadows.tsx`). */
export const PEOPLE_SHADOWS = {
  /** Further from the lens than this the spot under him is all there is: the rest is a few points of grey. */
  thrownWithinM: 14,
  /** The spot under his feet: how wide and how dark, how far off the floor, and how many at the most. */
  spot: { acrossM: 1.05, dark: 0.78, liftM: 0.012, most: 96 },
} as const;
