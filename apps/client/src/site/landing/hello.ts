/**
 * What the hero says to whoever has just arrived: the greeting of their own
 * hour, and, where this device has a flat saved, how long until its rent.
 * Both are read once, before the first paint, so nothing changes under them.
 */

import { FLAT_SAVE_KEY } from '../account/siteAccount.ts';
import { type HERO } from '../copy/landing.ts';

export type HourLook = keyof typeof HERO.hours;

/** The light over the street at an hour of the visitor's day. */
export function lookAt(hour: number): HourLook {
  if (hour < 5 || hour >= 22) return 'night';
  if (hour < 11) return 'morning';
  return hour < 17 ? 'afternoon' : 'evening';
}

/** Days between two rents: `ECONOMY.rentEveryDays`, held by `hello.test.ts`. */
export const RENT_EVERY = 7;

export interface FlatDay {
  readonly day: number;
  /** Days until the next rent nobody has paid yet; 0 is today. */
  readonly rentIn: number;
}

function count(value: unknown, least: number): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value >= least ? value : null;
}

function part(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null ? Reflect.get(value, key) : undefined;
}

/** The two numbers the hero needs from the flat's save, or null when it cannot be read. */
export function flatDay(raw: string | null): FlatDay | null {
  if (raw === null) return null;
  try {
    const save: unknown = JSON.parse(raw);
    const day = count(part(part(save, 'clock'), 'day'), 1);
    const paid = count(part(part(save, 'household'), 'rentPaidThroughDay'), 0);
    if (day === null || paid === null) return null;
    const due = Math.ceil(Math.max(day, paid + 1) / RENT_EVERY) * RENT_EVERY;
    return { day, rentIn: due - day };
  } catch {
    return null;
  }
}

export interface Hello {
  readonly look: HourLook;
  /** The visitor's own clock, in minutes after midnight. */
  readonly minutes: number;
  readonly flat: FlatDay | null;
}

function read(): Hello {
  const now = new Date();
  let flat: FlatDay | null = null;
  try {
    flat = flatDay(window.localStorage.getItem(FLAT_SAVE_KEY));
  } catch {
    /* Storage refused: a first visit, as far as anyone can tell. */
  }
  return {
    look: lookAt(now.getHours()),
    minutes: now.getHours() * 60 + now.getMinutes(),
    flat,
  };
}

let said: Hello | null = null;

/** The same answer for the hero and the dock, for as long as the page is open. */
export function hello(): Hello {
  said ??= read();
  return said;
}
