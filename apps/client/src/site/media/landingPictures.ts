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

/** Where each flatmate stands in the hero, for tapping. */
export const HERO_SPOTS: Readonly<Record<string, { readonly wide: Rect; readonly tall: Rect }>> = {
  bosslady: { wide: [41.4, 33.2, 13, 52], tall: [1.4, 31, 24, 31] },
  freeloader: { wide: [54.6, 36.8, 12, 48], tall: [25.4, 33, 20, 29] },
  boss: { wide: [67, 30, 16, 55], tall: [46, 29, 28, 33] },
  fourth: { wide: [83.5, 34, 14, 51], tall: [74, 31, 25, 31] },
};

/** The front of No. 14, dead straight on, and the glass of the lit window in it. */
export const FACADE = both('facade');
export const FACADE_GLASS: { readonly wide: Rect; readonly tall: Rect } = {
  wide: [60.37, 31.92, 17.8, 35.02],
  tall: [26.98, 49.76, 46.04, 25.47],
};

export const FLAT_ROOM = both('flat');
export const FLAT_SPOTS: Readonly<
  Record<
    string,
    { readonly wide: readonly [number, number]; readonly tall: readonly [number, number] }
  >
> = {
  fridge: { wide: [54.5, 33], tall: [36, 30] },
  cooker: { wide: [66.5, 36], tall: [74, 38] },
  sofa: { wide: [30, 78], tall: [30, 73] },
};

export const DOOR = both('door');
/** Full-length flatmates on nothing, for the rent. */
export const CUTOUT = (id: string): string => `/assets/portraits/${id}-body.png`;
