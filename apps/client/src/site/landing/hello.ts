/**
 * What the hero says to whoever has just arrived: the greeting of their own
 * hour, and, where this device has a flat saved, how long until its rent.
 * The rent is read once, before the first paint. The hour is looked at again
 * every minute, so a page left open past sunset goes dark with the street.
 */

import { create } from 'zustand';
import { FLAT_SAVE_KEY } from '../account/siteAccount.ts';
import { type HERO } from '../copy/landing.ts';
import { shownAt } from './heroLights.ts';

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
  /** The light the hero has a picture for, as near the visitor's hour as it can get. */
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
    look: shownAt(lookAt(now.getHours())),
    minutes: now.getHours() * 60 + now.getMinutes(),
    flat,
  };
}

/** One answer for the hero, the dock and the bar over them. */
export const useHello = create<Hello>(read);

const EVERY_MS = 60_000;

/** Keeps the hour true for as long as the page is open; returns how to stop. */
export function watchHour(): () => void {
  const timer = window.setInterval(() => {
    const { look, minutes } = read();
    if (look !== useHello.getState().look) useHello.setState({ look, minutes });
  }, EVERY_MS);
  return () => {
    window.clearInterval(timer);
  };
}
