/**
 * The few small builders the brand tables are written with.
 *
 * A brand file is a page of menu lines, and a menu line written out as a
 * full object is six lines of keys for one sandwich. These keep each line on
 * one row so a menu can be read and priced by eye, and they make the two
 * mistakes a hand-typed table invites impossible: a price in minor units
 * typed by hand (a zero dropped is a meal for a tenth of a Coin), and a line
 * id that does not start with its brand's id (two brands selling the same
 * id would be two answers to "what did I buy?").
 */

import { coins } from '../money.js';
import type { MenuKind, MenuLine, ServiceLine } from './types.js';

/** An hour and minutes, as minutes since midnight. */
export function at(hour: number, minute = 0): number {
  return hour * 60 + minute;
}

/**
 * One menu line. `price` is whole Coins. `contains` names other lines of
 * the same brand by their short slug.
 */
export function dish(
  brand: string,
  slug: string,
  name: string,
  kind: MenuKind,
  price: number,
  line: string,
  contains?: readonly string[],
): MenuLine {
  return {
    id: `${brand}-${slug}`,
    name,
    line,
    kind,
    priceMinor: coins(price),
    ...(contains === undefined ? {} : { contains: contains.map((part) => `${brand}-${part}`) }),
  };
}

/** One service. `price` is whole Coins; `minutes` is the sim clock. */
export function service(
  brand: string,
  slug: string,
  name: string,
  price: number,
  minutes: number,
  line: string,
): ServiceLine {
  return { id: `${brand}-${slug}`, name, line, priceMinor: coins(price), minutes };
}
