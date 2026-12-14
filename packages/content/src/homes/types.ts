/**
 * Homes by character: the shapes.
 *
 * The founder, 14 December: "a very well furnished room depending on the
 * character that you were picked for ... some roommates to have big duplex
 * swimming pull small rooms like 3-4 rooms". The directive behind it asks
 * for a housing range, interior styles, and a household profile that decides
 * which home a character starts in. These are those three things as data.
 *
 * A home is still a shared home — roommates are the game — so every home
 * here sleeps a household and has the working rooms a household's routine
 * needs: a fridge, a cooker, a sink, a shower, a loo and beds. What changes
 * is the size, the style, the money and what is in it.
 */

import type { InteriorDef } from '../apartment/types.js';
import type { PlayableCharacterId } from '../characters.js';

/** What kind of property it is: the directive's housing range, condensed. */
export type HomeClass = 'box-room' | 'studio' | 'flat' | 'bungalow' | 'duplex';

/**
 * The interior style a home is furnished in. The directive's list, kept to
 * the ones a home here actually uses, so no style is a label with no room
 * behind it.
 */
export type HomeStyle =
  'student-shared' | 'young-professional' | 'creative' | 'cosy-family' | 'luxury-modern';

/** Where a character's money puts them. */
export type IncomeBand = 'scraping' | 'getting-by' | 'comfortable' | 'flush';

/** What the outside of the house has, for the street and for the listing. */
export interface HomeFeatures {
  readonly pool: boolean;
  readonly garage: boolean;
  readonly garden: boolean;
  readonly floors: number;
}

/** One floor of a home: the place it stands at and what is inside. */
export interface HomeFloor {
  readonly place: string;
  readonly interior: InteriorDef;
}

export interface HomeDef {
  /** Stable id, never shown. */
  readonly id: string;
  /** What the player reads: "Hilltop House". */
  readonly name: string;
  /** One line under the name. Twelve words or fewer. */
  readonly line: string;
  readonly homeClass: HomeClass;
  readonly style: HomeStyle;
  /** How many raccoons it sleeps: one per bed. */
  readonly sleeps: number;
  readonly features: HomeFeatures;
  /** The floor you walk in on from the street. Listed first. */
  readonly floors: readonly [HomeFloor, ...HomeFloor[]];
  /**
   * Appliances already running when the player first walks in, by object id
   * on any floor: a home somebody lives in has the fan going.
   */
  readonly startOn: readonly string[];
  /** The building on the street that is this home from the outside. */
  readonly landmark: string;
}

/**
 * Who a character is at home: the directive's "household profile".
 *
 * Every field is read by something: the home by the game and the Go sheet,
 * the income band and the next home by the listing, the preference by the
 * line the home says when its owner walks in.
 */
export interface HouseholdProfile {
  readonly character: PlayableCharacterId;
  readonly income: IncomeBand;
  /** The home they live in, by `HomeDef.id`. */
  readonly home: string;
  /** What they would move to next, by `HomeDef.id`, or null at the top. */
  readonly upgrade: string | null;
  /** How they like to live. Twelve words or fewer, in their voice. */
  readonly preference: string;
}
