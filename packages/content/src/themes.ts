/**
 * Colour that follows the place (the founder, 14 December, 17:25).
 *
 * "Different color around the entire experience depending on how it's and
 * the flow." The brand stays underneath (deep purple surfaces, gold for the
 * one action that matters and anything earned), and each place and activity
 * tints the interface with its own palette, so a choice in the hospital
 * reads like a clinic display and a choice at a stall like a till.
 *
 * This file only says which theme belongs where. The colours themselves are
 * tokens (`apps/client/src/styles/themes.css`), because a colour is
 * presentation and content stays free of it.
 */

import type { PlacePurposeId } from './city/purpose.js';

export type ContextThemeId =
  /** The brand itself: menus, the map, anywhere that is not a place. */
  | 'brand'
  /** Warm neutrals: a home, a flat, a landing. */
  | 'home'
  /** Clean teal and white. */
  | 'hospital'
  /** Cool slate and signal yellow. */
  | 'airport'
  /** Neon magenta and cyan on near-black. */
  | 'night'
  /** Warm terracotta and canvas. */
  | 'market'
  /** Moss and bark. */
  | 'forest'
  /** Sand and sea. */
  | 'beach'
  /** Ice blue. */
  | 'snow'
  /** The phone's own OS look, while it is out. */
  | 'phone';

export const CONTEXT_THEMES: readonly ContextThemeId[] = [
  'brand',
  'home',
  'hospital',
  'airport',
  'night',
  'market',
  'forest',
  'beach',
  'snow',
  'phone',
];

/**
 * What a choice list looks like in each theme: the real object of the place.
 *
 * - `glass`: the HUD's quiet see-through plate.
 * - `clinic`: a white display with a teal rule.
 * - `board`: a departures board, dark with signal-yellow type.
 * - `neon`: a near-black panel with a lit edge.
 * - `till`: a till screen, dark glass with a tabular readout.
 * - `paper`: a printed card, light on the page.
 */
export type ChoiceStyle = 'glass' | 'clinic' | 'board' | 'neon' | 'till' | 'paper';

export const CHOICE_STYLE: Readonly<Record<ContextThemeId, ChoiceStyle>> = {
  brand: 'glass',
  home: 'glass',
  hospital: 'clinic',
  airport: 'board',
  night: 'neon',
  market: 'till',
  forest: 'paper',
  beach: 'paper',
  snow: 'glass',
  phone: 'glass',
};

/** A place's theme from what it is for, when nothing narrower says. */
export const THEME_BY_PURPOSE: Readonly<Record<PlacePurposeId, ContextThemeId>> = {
  home: 'home',
  food: 'market',
  goods: 'market',
  clothes: 'market',
  tools: 'market',
  homeware: 'market',
  wheels: 'brand',
  care: 'hospital',
  night: 'night',
  green: 'forest',
  area: 'brand',
};

/**
 * Places whose theme their purpose cannot carry, by the start of their id.
 * The airport, the beach and the snow region are being built by other lanes
 * now; when their places land under these names they take their theme with
 * no change here.
 */
export const THEME_BY_PLACE_PREFIX: readonly (readonly [string, ContextThemeId])[] = [
  ['airport', 'airport'],
  ['terminal', 'airport'],
  ['beach', 'beach'],
  ['coast', 'beach'],
  ['snow', 'snow'],
  ['alpine', 'snow'],
  ['forest', 'forest'],
  ['park', 'forest'],
];

/** How long one theme takes to become the next, in real milliseconds. */
export const THEME_BLEND_MS = 900;

/** The theme for a place: its id first, then what it is for. */
export function themeForPlace(id: string, purpose: PlacePurposeId): ContextThemeId {
  for (const [prefix, theme] of THEME_BY_PLACE_PREFIX) {
    if (id.startsWith(prefix)) return theme;
  }
  return THEME_BY_PURPOSE[purpose];
}
