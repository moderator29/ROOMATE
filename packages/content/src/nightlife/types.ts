/**
 * What a night out is made of, as data.
 *
 * `docs/design/NIGHTLIFE.md` is the brief. A venue here is the place a
 * player queues for, dances in and pays at; an event series is a night that
 * comes round every week; an act is a band or a selector we invented. The
 * rules that read them (the programme, the door, the till) are pure and
 * live in `packages/sim/src/events/night/`.
 *
 * The mark is drawn the way the brand bible draws every mark
 * (`content/brands/types.ts` on Lane 11's branch): circles, rings,
 * rectangles and polygons in a 100 x 100 box, never a font or a picture.
 * The shape is kept identical on purpose, so the three venues that are new
 * here can move into the bible without a conversion. It is declared under
 * its own name so the two never collide in the package's exports.
 *
 * Nothing here draws, reads a clock or rolls a number.
 */

/** What kind of night out a venue is. Each one decides its interior. */
export type NightVenueKind = 'club' | 'rooftop' | 'live' | 'music-bar' | 'late-food';

/** The two streets of the quarter. */
export type NightStreet = 'lantern-parade' | 'late-lane';

/** A colour slot in a venue's own five, as the brand bible names them. */
export type NightPaletteSlot = 'primary' | 'secondary' | 'accent' | 'ink' | 'paper';

export type NightPalette = Readonly<Record<NightPaletteSlot, string>>;

/** One piece of a mark, in a 100 x 100 box with the origin top left. */
export type NightMarkShape =
  | {
      readonly shape: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly fill: NightPaletteSlot;
    }
  | {
      readonly shape: 'ring';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly width: number;
      readonly fill: NightPaletteSlot;
    }
  | {
      readonly shape: 'rect';
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      readonly rx?: number;
      readonly rotate?: number;
      readonly fill: NightPaletteSlot;
    }
  | {
      readonly shape: 'polygon';
      readonly points: readonly (readonly [number, number])[];
      readonly fill: NightPaletteSlot;
    };

export interface NightMark {
  /** What it is, in plain words, so a reviewer can check the drawing. */
  readonly idea: string;
  readonly shapes: readonly NightMarkShape[];
}

/** How the venue's name is built on its front, which is its night identity. */
export type NightSignForm =
  /** Bent tube letters with a blade sign down the street. */
  | 'neon-blade'
  /** A marquee canopy with chaser bulbs and a letter board. */
  | 'marquee'
  /** Halo-lit letters, light spilling on the wall behind. */
  | 'halo'
  /** The name printed along a lit awning that wraps the corner. */
  | 'awning';

/** How the letters are drawn. Described, never a named typeface. */
export type NightLettering =
  | 'monoline'
  | 'condensed-caps'
  | 'high-contrast-serif'
  | 'rounded-heavy'
  | 'hand-painted';

export interface NightSign {
  readonly form: NightSignForm;
  readonly lettering: NightLettering;
  readonly letterCase: 'upper' | 'lower' | 'title';
  /** Which palette slot the lit letters are. */
  readonly letters: NightPaletteSlot;
}

/** Minutes since midnight. A close earlier than the open runs past midnight. */
export interface NightHours {
  readonly opens: number;
  readonly closes: number;
  /** The door stops letting people in at this minute. Omitted: at close. */
  readonly lastEntry?: number;
}

/**
 * What the door looks at.
 *
 * - `any`: come as you are.
 * - `no-sleepwear`: pyjamas and dressing gowns are turned away. Barefoot is
 *   never a reason: the cast is barefoot by default.
 * - `smart`: at least one smart piece on, and no sleepwear.
 */
export type DressRule = 'any' | 'no-sleepwear' | 'smart';

export interface NightEntry {
  /** Paid at the door on a night with no ticket. Zero is free entry. */
  readonly doorMinor: number;
  /** The most people let in together as one group. */
  readonly groupCap: number;
  readonly dress: DressRule;
  /** Whether a guest with energy or sanity in the red is turned away. */
  readonly refuseWobbly: boolean;
  /**
   * A table booking, where the venue takes them: paid up front and taken
   * off the first round. Omitted where there are no tables to book.
   */
  readonly bookingMinor?: number;
}

/** What a line on the menu is, for the board and the till. */
export type NightMenuKind = 'drink' | 'soft' | 'food' | 'combo';

export interface NightMenuLine {
  /** Unique across the game: save files and ledgers hold ids. */
  readonly id: string;
  /** Three or four words: it sits on a board. */
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  readonly kind: NightMenuKind;
  /** Minor units, a whole Coin. */
  readonly priceMinor: number;
  /** For a combo: the line ids it holds. It is always cheaper than those. */
  readonly contains?: readonly string[];
  /** Needs it touches when finished, as the larder's food does. */
  readonly restores?: { readonly hunger?: number; readonly energy?: number };
}

export interface NightStaffRole {
  readonly id: string;
  readonly title: string;
  readonly count: number;
  /** Twelve words or fewer. */
  readonly duty: string;
}

export interface NightVenue {
  /** Kebab case, stable for ever. */
  readonly id: string;
  readonly name: string;
  readonly kind: NightVenueKind;
  /** Set where the brand bible holds the brand: its id there. */
  readonly brandId?: string;
  readonly street: NightStreet;
  /** One line, twelve words or fewer, for the place panel. */
  readonly line: string;
  readonly tagline: string;
  readonly identity: string;
  readonly palette: NightPalette;
  readonly mark: NightMark;
  readonly sign: NightSign;
  readonly hours: NightHours;
  /** People inside at once, at most. */
  readonly capacity: number;
  readonly entry: NightEntry;
  /** What plays, in a few words. Every act and track is ours or licensed. */
  readonly music: string;
  readonly menu: readonly NightMenuLine[];
  readonly staff: readonly NightStaffRole[];
}

/** An original act. No real artist, band or label, ever. */
export interface NightAct {
  readonly id: string;
  readonly name: string;
  readonly genre: string;
  /** Twelve words or fewer. */
  readonly line: string;
}

/** How a night is paid for. */
export type SeriesEntry =
  /** Pay at the door on the night. Zero is free. */
  | { readonly kind: 'door'; readonly priceMinor: number }
  | {
      readonly kind: 'ticket';
      readonly priceMinor: number;
      /** Tickets on sale for one night, the player's and the city's together. */
      readonly allocation: number;
    };

/** 0 is the first day of the sim week, as `NIGHT_WEEK.names` lists them. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** A night that comes round every week at one venue. */
export interface EventSeries {
  readonly id: string;
  readonly venueId: string;
  readonly name: string;
  /** Twelve words or fewer. */
  readonly line: string;
  readonly weekday: Weekday;
  /** Minutes since midnight; an end earlier than the start runs past midnight. */
  readonly starts: number;
  readonly ends: number;
  readonly genre: string;
  readonly entry: SeriesEntry;
  /** Acts it books from, one a night, chosen by the seeded programme. */
  readonly acts: readonly string[];
  /** Whether the searchlights sweep the sky and the gable screen runs it. */
  readonly headline: boolean;
}
