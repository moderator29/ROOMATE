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
 * The hero is one photograph of the running game: the street with the four in
 * it, and their shadows as the game drew them.
 */
export const HERO_FULL: TwoWays = both('hero');
/** The same camera a moment before they came: shown only while they hop in. */
export const HERO_SCENE: TwoWays = {
  wide: `${AT}/hero-wide-empty.webp`,
  tall: `${AT}/hero-tall-empty.webp`,
};
/**
 * The four cut out of `HERO_FULL` along the outline the game drew for that
 * frame. It lies on the same pixels, so the headline can go between.
 */
export const HERO_CAST: TwoWays = {
  wide: `${AT}/hero-wide-cast.webp`,
  tall: `${AT}/hero-tall-cast.webp`,
};
/** Where each flatmate stands in the hero, for tapping: ears to waist, clear of the dock. */
export const HERO_SPOTS: Readonly<Record<string, { readonly wide: Rect; readonly tall: Rect }>> = {
  bosslady: { wide: [31.1, 43.8, 14.2, 29.2], tall: [0.0, 42.8, 24.8, 13.6] },
  freeloader: { wide: [46.8, 45.2, 20.4, 31.8], tall: [19.6, 43.7, 39.0, 13.8] },
  gymbro: { wide: [63.5, 45.6, 16.3, 29.4], tall: [49.1, 43.3, 23.7, 13.6] },
  fourth: { wide: [77.8, 42.2, 20.0, 32.0], tall: [68.9, 42.1, 25.9, 14.4] },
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
  fridge: { wide: [50, 24], tall: [52, 20] },
  cooker: { wide: [66, 34], tall: [80, 30] },
  table: { wide: [58, 72], tall: [62, 53] },
};

/** Who stands at the window before anybody has scrolled: this point of the room is behind the glass. */
export const FLAT_FIRST = { wide: [36, 58], tall: [39, 46] } as const;

/** The fifth of the rent: an outline of a raccoon, until somebody moves in. */
export const YOU = `${AT}/you.webp`;

/** The breakfast somebody ate. */
export const BOWL = `${AT}/bowl.webp`;

/** Any of the cast at full height, cut out of the game; `second` is the pose they jump into. */
export const CAST_CUT = (id: string, second = false): string =>
  `${AT}/cast/${id}${second ? '-poked' : ''}.webp`;
