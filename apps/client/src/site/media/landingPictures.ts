/** The pictures the landing's own sections stand on, in one place. */

export interface TwoWays {
  readonly wide: string;
  /** Composed for a phone held upright, not a crop. */
  readonly tall: string;
}

/** A place in a picture, in per cent of it: left, top, width, height. */
export type Rect = readonly [number, number, number, number];

const AT = '/media/landing';
const both = (name: string): TwoWays => ({
  wide: `${AT}/${name}-wide.webp`,
  tall: `${AT}/${name}-tall.webp`,
});

/**
 * The hero is one street in two pixel-aligned files: nobody in it, and the
 * four alone with their shadows. The headline is set between them.
 */
export const HERO_SCENE: TwoWays = {
  wide: `${AT}/hero-wide-empty.webp`,
  tall: `${AT}/hero-tall-empty.webp`,
};
/** The same street's lit windows and lamps, for whoever comes in the evening or at night. */
export const HERO_LIGHTS: TwoWays = {
  wide: `${AT}/hero-wide-lights.webp`,
  tall: `${AT}/hero-tall-lights.webp`,
};
export const HERO_CAST: TwoWays = {
  wide: `${AT}/hero-wide-cast.webp`,
  tall: `${AT}/hero-tall-cast.webp`,
};

/** Where each flatmate stands in the hero, for tapping: ears to waist, clear of the dock. */
export const HERO_SPOTS: Readonly<Record<string, { readonly wide: Rect; readonly tall: Rect }>> = {
  bosslady: { wide: [34.5, 38.5, 13.5, 32], tall: [0, 41, 24, 24] },
  freeloader: { wide: [48, 42, 19.5, 29], tall: [25, 43.5, 29, 23] },
  boss: { wide: [67.5, 38.5, 15.5, 32], tall: [54, 40.5, 22, 24] },
  fourth: { wide: [83, 39.5, 13.5, 32], tall: [76.5, 42, 23, 24] },
};

/** The front of No. 14, dead straight on, and the glass of the lit window in it. */
export const FACADE = both('facade');
export const FACADE_GLASS: { readonly wide: Rect; readonly tall: Rect } = {
  wide: [57.55, 29.7, 19.55, 38.5],
  tall: [21.5, 48.15, 49.6, 27.3],
};

/** One window of the same building at night, with nothing behind the glass. */
export const WINDOW_FRAME = `${AT}/window-frame.webp`;

export const FLAT_ROOM = both('flat');
export const FLAT_SPOTS: Readonly<
  Record<
    string,
    { readonly wide: readonly [number, number]; readonly tall: readonly [number, number] }
  >
> = {
  fridge: { wide: [57, 29], tall: [54, 30] },
  cooker: { wide: [73, 25], tall: [79, 20] },
  sofa: { wide: [46, 74], tall: [30, 69] },
};

/** Who stands at the window before anybody has scrolled: this point of the room is behind the glass. */
export const FLAT_FIRST = { wide: [52, 45], tall: [46, 52] } as const;

/** The fifth of the rent: an outline of a raccoon, until somebody moves in. */
export const YOU = `${AT}/you.webp`;

/** The breakfast somebody ate. */
export const BOWL = `${AT}/bowl.webp`;

/** Any of the cast at full height, cut out of the game; `second` is the pose they jump into. */
export const CAST_CUT = (id: string, second = false): string =>
  `${AT}/cast/${id}${second ? '-poked' : ''}.webp`;
