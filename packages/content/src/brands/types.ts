/**
 * What a brand is in ROOMATE.
 *
 * The founder, 14 December night: "brand shops, restaurants … complex plaza
 * … and characters as workers there … and make name". `docs/BUILD-FLOW.md`
 * ruling 5 turns that into a rule: real chains are inspiration for the
 * **category** only. Every brand here has a name we invented, a mark we draw
 * out of plain shapes, its own colours, an honest price list, the people who
 * work there and what they wear. No real name, logo, mascot or trade dress.
 *
 * A brand is data, the same way a venue is (`city/venues.ts`). What it sells
 * comes in one of three honest forms, and a brand can carry more than one:
 *
 * - **A menu**: lines of its own, cooked and served on site. Each line is a
 *   buyable (`buyables.ts` asks `brandLine`), so it goes through the one
 *   purchase path and the one wallet like anything else.
 * - **Shelves**: slices of the one catalogue, exactly as a venue declares
 *   them. A shop never keeps its own item list, so it cannot sell a thing a
 *   save file does not know.
 * - **Services**: a haircut, a wash, a ticket, a fill of fuel. Priced the
 *   same way, in minor units, with how long it takes on the sim clock.
 *
 * Nothing here draws, reads a clock or rolls a number.
 */

import type { ShelfRule } from '../city/venues.js';
import type { VehicleKindId } from '../transit/vehicles.js';

/** The three rows of the founder's list, as `docs/BUILD-FLOW.md` writes it. */
export type BrandSector = 'food' | 'shop' | 'leisure';

/** What kind of place it is. One brand, one category. */
export type BrandCategory =
  // Food
  | 'fried-chicken'
  | 'burgers'
  | 'pizza'
  | 'coffee'
  | 'bakery'
  | 'noodles'
  | 'grill-house'
  | 'ice-cream'
  | 'bubble-tea'
  | 'juice-bar'
  | 'food-court'
  | 'fine-dining'
  // Shops
  | 'supermarket'
  | 'convenience'
  | 'pharmacy'
  | 'electronics'
  | 'sportswear'
  | 'fashion'
  | 'beauty'
  | 'home-furniture'
  | 'hardware'
  | 'bookshop'
  | 'florist'
  | 'barber'
  | 'laundromat'
  | 'market'
  | 'secondhand'
  | 'shoes'
  | 'kiosk'
  // Leisure and services
  | 'cinema'
  | 'club'
  | 'bar'
  | 'gym'
  | 'arcade'
  | 'bank'
  | 'fuel'
  | 'car-dealer'
  | 'hotel'
  // Lane 13's own venues, entered in the bible (`night.ts`)
  | 'lounge'
  | 'live-music'
  | 'late-food';

/**
 * Where a brand's first branch stands. The seven Riverside districts of the
 * 20:00 ruling, the Ring Road between them, the plaza complex in Tower Quay
 * (its own address because it holds a food court), and Linden Walk, the
 * pedestrian retail street of the late-night ruling (working name until
 * Lane 2 lays it out).
 */
export type BrandDistrict =
  | 'market-row'
  | 'lampside'
  | 'the-green'
  | 'larkhill'
  | 'old-lanes'
  | 'hillcrest'
  | 'tower-quay'
  | 'tower-quay-plaza'
  | 'ring-road'
  | 'linden-walk';

/** A colour in the brand's own five. Marks and signs name a slot, never a hex. */
export type PaletteSlot = 'primary' | 'secondary' | 'accent' | 'ink' | 'paper';

/**
 * The five colours a brand owns, as `#rrggbb`.
 *
 * - `primary`: the fascia, the cup, the cap.
 * - `secondary`: the second band, the apron, the tray liner.
 * - `accent`: one small hit, the thing that catches the eye.
 * - `ink`: lettering and outlines.
 * - `paper`: the light ground menus and bags are printed on.
 */
export type BrandPalette = Readonly<Record<PaletteSlot, string>>;

/**
 * One piece of a mark, drawn in a 100 x 100 box with the origin top left.
 *
 * Marks are built from these and nothing else: no imported picture, no
 * font, no traced logo. The same list draws an SVG for a sign texture
 * (`markSvg`) and can be extruded into geometry for a 3D sign, so a mark is
 * the same on the menu board, the cup and the roof.
 */
export type MarkShape =
  | {
      readonly shape: 'circle';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      readonly fill: PaletteSlot;
    }
  | {
      readonly shape: 'ring';
      readonly cx: number;
      readonly cy: number;
      readonly r: number;
      /** Stroke width, in the same 100-unit box. */
      readonly width: number;
      readonly fill: PaletteSlot;
    }
  | {
      readonly shape: 'rect';
      readonly x: number;
      readonly y: number;
      readonly w: number;
      readonly h: number;
      /** Corner radius. */
      readonly rx?: number;
      /** Degrees, about the rectangle's own centre. */
      readonly rotate?: number;
      readonly fill: PaletteSlot;
    }
  | {
      readonly shape: 'polygon';
      readonly points: readonly (readonly [number, number])[];
      readonly fill: PaletteSlot;
    };

export interface BrandMark {
  /** What the mark is, in plain words, so a reviewer can check the drawing. */
  readonly idea: string;
  /** Drawn in order, back to front. */
  readonly shapes: readonly MarkShape[];
  /**
   * For the two-colour versions (interface, receipt, uniform): which slots
   * print and which drop out. Left out, the split is made by lightness
   * (`flatInkSlots`); a brand sets it only where that split loses the figure.
   */
  readonly flat?: Partial<Readonly<Record<PaletteSlot, 'ink' | 'ground'>>>;
}

/** How the sign is built. Each one is a different piece of kit on a facade. */
export type SignKind =
  /** Separate letters on the fascia band. */
  | 'fascia-letters'
  /** A lit box with the name printed on its face. */
  | 'lightbox'
  /** A sign standing out from the wall on a bracket, read down the street. */
  | 'blade'
  /** Bent glass tube lettering. Lampside's own, per the district card. */
  | 'neon'
  /** A free-standing pylon at a forecourt or plaza edge. */
  | 'totem'
  /** The name painted on the edge of a fabric canopy. */
  | 'awning-print'
  /** A full-width canopy over a forecourt with the name on its fascia. */
  | 'canopy'
  /** A theatre marquee framed in chaser bulbs, the night's act in loose letters. */
  | 'marquee';

/** How the letters look. Described, never a named typeface. */
export type Lettering =
  | 'rounded-heavy'
  | 'condensed-caps'
  | 'wide-geometric'
  | 'high-contrast-serif'
  | 'slab'
  | 'monoline'
  | 'stencil'
  | 'hand-painted';

/** How it glows after dark. */
export type SignLight = 'halo' | 'face-lit' | 'neon' | 'backlit' | 'spot-lit' | 'unlit';

/**
 * What the shopfront's frame is made of: the full-height portal round the
 * glass, the soffit over it and the fascia band. The 14 December
 * architecture references (`ref-mall-atrium-skylight`, `ref-retail-street-
 * towers-dusk`) read as premium because each unit is framed in its own
 * material, so a brand is known at a glance down a row of glass.
 */
export type FrontFinish =
  | 'timber'
  | 'brass'
  | 'black-steel'
  | 'white-stone'
  | 'dark-stone'
  | 'brick'
  | 'tile'
  | 'glass'
  /** Painted in the brand's primary. */
  | 'painted';

export interface SignageStyle {
  readonly kind: SignKind;
  /** A second sign, where the shopfront carries one: a blade beside letters. */
  readonly secondary?: SignKind;
  readonly lettering: Lettering;
  readonly letterCase: 'upper' | 'lower' | 'title';
  /** Which palette slot the letters are; the background is the rest. */
  readonly letters: PaletteSlot;
  readonly light: SignLight;
  /** The frame round the glass, by which the front is known down a street. */
  readonly finish: FrontFinish;
  /** What else on the front belongs to the brand. Twelve words or fewer. */
  readonly front: string;
}

/** What a line on a food menu is, for the board and the till. */
export type MenuKind = 'main' | 'side' | 'drink' | 'dessert' | 'combo';

/** One line on a food or drink menu, sold by the brand itself. */
export interface MenuLine {
  /** Stable for ever, and unique across the whole game: save files hold ids. */
  readonly id: string;
  /** Three or four words at most: it sits on a board. */
  readonly name: string;
  /** Twelve words or fewer, in the game's own voice. */
  readonly line: string;
  readonly kind: MenuKind;
  /** Minor units, always a whole Coin. */
  readonly priceMinor: number;
  /**
   * For a combo: the lines it is made of. The combo is always cheaper than
   * the same lines bought one at a time, and the test checks it, so a
   * "deal" is never a word on a board with no saving behind it.
   */
  readonly contains?: readonly string[];
}

/** One service, priced and timed. */
export interface ServiceLine {
  /** Stable for ever, unique across the game. */
  readonly id: string;
  readonly name: string;
  readonly line: string;
  /** Minor units, a whole Coin. Zero only where the thing is free in life. */
  readonly priceMinor: number;
  /** Sim minutes it takes. */
  readonly minutes: number;
}

/** Retail stock: slices of the one catalogue, as a venue declares them. */
export interface BrandShelves {
  readonly rules: readonly ShelfRule[];
  /** Catalogue ids always on the shelf, whatever the rules pick. */
  readonly staples?: readonly string[];
  /** What the brand does to a catalogue price: under one is the reason to walk. */
  readonly priceMultiplier: number;
}

/** One job in the place. Lane 7 dresses them, Lane 1 moves them. */
export interface StaffRole {
  /** Stable id: `staff routines` key off it. */
  readonly id: string;
  readonly title: string;
  /** How many are on at once in a busy hour. */
  readonly count: number;
  /** What they do, in twelve words or fewer. */
  readonly duty: string;
}

/**
 * A work piece, worn on a socket (`DECISIONS.md` D-002). Never shoes: the
 * cast is barefoot by default and the costume ruling keeps boots for the
 * building site alone.
 */
export type UniformPiece =
  | 'polo'
  | 'tee'
  | 'shirt'
  | 'apron'
  | 'bib-apron'
  | 'cap'
  | 'visor'
  | 'beanie'
  | 'hairnet'
  | 'headset'
  | 'name-badge'
  | 'lanyard'
  | 'tabard'
  | 'gilet'
  | 'hi-vis'
  | 'waistcoat'
  | 'bow-tie'
  | 'chef-jacket'
  | 'chef-hat'
  | 'tunic'
  | 'smock'
  | 'tool-belt'
  | 'gloves'
  | 'bomber'
  | 'headband'
  | 'blazer';

export interface Uniform {
  readonly pieces: readonly UniformPiece[];
  /** Which palette slots the cloth is. */
  readonly main: PaletteSlot;
  readonly trim: PaletteSlot;
  /** Twelve words or fewer. */
  readonly note: string;
}

/** Minutes since midnight. `closes` past midnight is earlier than `opens`. */
export interface BrandHours {
  readonly opens: number;
  readonly closes: number;
}

/** How the place serves, which decides its interior and its flow. */
export type ServiceFormat =
  | 'counter'
  | 'counter-and-tables'
  | 'table-service'
  | 'aisles-and-tills'
  | 'browse-and-till'
  | 'chair-service'
  | 'self-service'
  | 'ticketed'
  | 'door-and-bar'
  | 'forecourt'
  | 'showroom'
  | 'hall-of-counters'
  | 'hatch'
  | 'front-desk';

export interface Brand {
  /** Kebab case, stable for ever. Prefixes every line id it sells. */
  readonly id: string;
  /** On the sign. */
  readonly name: string;
  readonly sector: BrandSector;
  readonly category: BrandCategory;
  /** Twelve words or fewer, global, no slang a country owns. */
  readonly tagline: string;
  /**
   * The words on the shutter of a shop that is not trading, twelve or fewer.
   * With it the shop is dark and down at every hour: no keeper, no till,
   * nobody sent in (`brandOpenAt`). For one whose goods are not fit to sell.
   */
  readonly shut?: string;
  /**
   * What leaves the shop with you: box, cup, bag, receipt. Twelve words or
   * fewer. Props and the phone's order history draw from it.
   */
  readonly packaging: string;
  /**
   * The room, for Lane 7's interior kit to match with a named style.
   * Twelve words or fewer.
   */
  readonly interior: string;
  readonly mark: BrandMark;
  readonly palette: BrandPalette;
  readonly signage: SignageStyle;
  readonly format: ServiceFormat;
  readonly district: BrandDistrict;
  readonly hours: BrandHours;
  readonly staff: readonly StaffRole[];
  readonly uniform: Uniform;
  readonly menu?: readonly MenuLine[];
  readonly shelves?: BrandShelves;
  readonly services?: readonly ServiceLine[];
  /** For the dealership: which vehicle kinds stand on its floor. */
  readonly vehicles?: readonly VehicleKindId[];
  /** For the food court: the brands that have a counter in it. */
  readonly tenants?: readonly string[];
  /**
   * Set on the six shops that existed before the bible: the venue id they
   * already trade as. Their stock stays the venue's; this entry gives them
   * the same sign, colours, staff and uniform standard as every new brand.
   */
  readonly venueId?: string;
}
