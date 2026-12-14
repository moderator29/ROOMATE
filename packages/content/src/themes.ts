/**
 * Colour that follows the place (the founder, 14 December, 17:25).
 *
 * "Different color around the entire experience depending on how it's and
 * the flow." Ruled again at 19:00 (QUALITY-BAR.md, the master directive
 * §2): the interface stays neutral everywhere, and the place supplies an
 * accent: the mark on a choice, a place header, a district marker, the
 * selected destination.
 *
 * This file only says which theme belongs where. The colours themselves are
 * tokens (`apps/client/src/styles/themes.css`), because a colour is
 * presentation and content stays free of it.
 */

import type { PlacePurposeId } from './city/purpose.js';

export type ContextThemeId =
  /** The brand itself: menus, the map, anywhere that is not a place. */
  | 'brand'
  /** Soft clay: a home, a flat, a landing. */
  | 'home'
  /** Clinical teal. */
  | 'hospital'
  /** Signal yellow, as the signs are. */
  | 'airport'
  /** Controlled neon. */
  | 'night'
  /** Terracotta. */
  | 'market'
  /** Leaf green. */
  | 'forest'
  /** Sea blue. */
  | 'beach'
  /** Ice blue. */
  | 'snow'
  /** A system blue, while the phone is out. */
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
  travel: 'airport',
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
