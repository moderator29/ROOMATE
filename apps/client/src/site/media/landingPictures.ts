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
 * The hero is one render in two pixel-aligned files: everything, and the
 * flatmates alone. The headline is set between them.
 */
export const HERO_SCENE = both('hero');
export const HERO_CAST: TwoWays = {
  wide: `${AT}/hero-wide-cast.webp`,
  tall: `${AT}/hero-tall-cast.webp`,
};

/** Where each flatmate stands in the hero, for tapping: ears to waist, clear of the dock. */
export const HERO_SPOTS: Readonly<Record<string, { readonly wide: Rect; readonly tall: Rect }>> = {
  bosslady: { wide: [36, 37, 14, 32], tall: [0, 37, 24, 28] },
  freeloader: { wide: [51, 41, 18, 28], tall: [22, 40, 27, 26] },
  boss: { wide: [69.5, 37, 15.5, 32], tall: [49, 37, 24, 29] },
  fourth: { wide: [85, 37, 13, 32], tall: [73, 37, 25, 28] },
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
  fridge: { wide: [57, 29], tall: [36, 30] },
  cooker: { wide: [73, 25], tall: [74, 38] },
  sofa: { wide: [46, 74], tall: [30, 73] },
};

/** Who stands at the window before anybody has scrolled: this point of the room is behind the glass. */
export const FLAT_FIRST = { wide: [52, 45], tall: [46, 52] } as const;

/** The fifth of the rent: an outline of a raccoon, until somebody moves in. */
export const YOU = `${AT}/you.webp`;

/** Full-length flatmates on nothing, for the rent. */
export const CUTOUT = (id: string): string => `/assets/portraits/${id}-body.png`;
