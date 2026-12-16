/**
 * A restaurant's colours as the builders use them, and the few shared
 * neutrals every room draws its small parts in (chrome, black, linen).
 */

import type { RestaurantColours } from '@roomate/content';
import { rgb, type Rgb } from '../fitKit.ts';
import type { Place } from './place.ts';

export type Cols = Readonly<Record<keyof RestaurantColours, Rgb>>;

export function colsOf(colours: RestaurantColours): Cols {
  const out = {} as Record<keyof RestaurantColours, Rgb>;
  for (const key of Object.keys(colours) as (keyof RestaurantColours)[]) {
    out[key] = rgb(colours[key]);
  }
  return out;
}

/** The small parts' colours: the same chrome, black and linen in every room. */
export const N = {
  black: rgb('#1d1d1f'),
  linen: rgb('#f4f0e6'),
  white: rgb('#fbfaf6'),
  red: rgb('#c0392b'),
  mustard: rgb('#e0a82e'),
  green: rgb('#4f8a3c'),
  bread: rgb('#c98a4b'),
  crust: rgb('#9a5a2c'),
  coffee: rgb('#4a2e1e'),
  steam: rgb('#f2f2ee'),
} as const;

/** One piece of a restaurant, built at a place in its own frame. */
export type Piece = (p: Place, c: Cols) => void;
