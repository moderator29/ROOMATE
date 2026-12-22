/** The pictures the landing's own sections stand on, in one place. */

export interface TwoWays {
  readonly wide: string;
  /** Composed for a phone held upright, not a crop. */
  readonly tall: string;
  /** The same two at true sizes, for `srcset`, where a picture is kept in several. */
  readonly sizes?: { readonly wide: string; readonly tall: string } | undefined;
}

/** A place in a picture, in per cent of it: left, top, width, height. */
export type Rect = readonly [number, number, number, number];

const AT = '/media/landing';
const both = (name: string): TwoWays => ({
  wide: `${AT}/${name}-wide.webp`,
  tall: `${AT}/${name}-tall.webp`,
});

/** A picture as wide as the screen, kept at several widths; the last is the one it was shot at. */
const sized = (name: string, wide: readonly number[], tall: readonly number[]): TwoWays => {
  const at = (shape: string, width: number | undefined): string =>
    `${AT}/${name}-${shape}-${String(width)}.webp`;
  const set = (shape: string, widths: readonly number[]): string =>
    widths.map((width) => `${at(shape, width)} ${String(width)}w`).join(', ');
  return {
    wide: at('wide', wide.at(-1)),
    tall: at('tall', tall.at(-1)),
    sizes: { wide: set('wide', wide), tall: set('tall', tall) },
  };
};

/**
 * The hero is one photograph for each light over the street, all from one
 * locked camera, staged with the game's own characters and street and drawn by
 * its renderer. What was placed, posed and lit for it is in
 * `pictureRecord.json`. An hour with no frame of its own shows the morning.
 */
export const HERO_LIGHTS: { readonly morning: TwoWays } = {
  morning: sized('hero-morning', [1280, 1920, 2880], [640, 828, 1200]),
};
/** Where each flatmate stands in the hero, for tapping: ears to waist, clear of the dock. */
export const HERO_SPOTS: Readonly<Record<string, { readonly wide: Rect; readonly tall: Rect }>> = {
  bosslady: { wide: [31.4, 41.8, 12.0, 29.0], tall: [7.2, 45.4, 21.5, 15.4] },
  freeloader: { wide: [46.9, 41.3, 15.0, 32.6], tall: [35.0, 44.8, 27.5, 17.0] },
  gymbro: { wide: [61.9, 44.0, 10.3, 29.0], tall: [62.5, 46.9, 16.5, 14.0] },
  fourth: { wide: [72.4, 42.6, 10.6, 28.6], tall: [79.0, 46.4, 15.8, 14.5] },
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
