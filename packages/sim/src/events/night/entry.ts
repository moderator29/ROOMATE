/**
 * The door: who gets in, what they owe, and paying it once.
 *
 * `checkEntry` is what the door host says, in the order a real door asks:
 * are we open, has last entry gone, is there room, how many of you, what
 * are you wearing, are you fit to come in, have you a ticket. It moves no
 * money, so the venue sheet can run it ahead of time and tell the player
 * what the door will say. `admitGuest` is the door itself: it runs the same
 * check, charges what is owed through the wallet, and records the guest as
 * in for the night, so leaving and coming back never charges twice.
 */

import {
  NIGHT_DRESS,
  NIGHT_LINES,
  NIGHT_WOBBLY_BELOW,
  type DressRule,
  type NightVenue,
} from '@roomate/content';
import type { SimClock } from '../../clock/clock.js';
import { debit, type Txn, type Wallet } from '../../economy/wallet.js';
import type { NightEvent, VenueNight } from './programme.js';
import { holdsTicket, type NightTicket } from './tickets.js';
import { clockNightMinute, cutOffIn } from './time.js';

/** The guest at the door, as the door sees them. */
export interface NightGuest {
  /** Item ids of everything worn. */
  readonly wearing: readonly string[];
  /** Needs, 0 to 100. */
  readonly energy: number;
  readonly sanity: number;
  /** The guest and everyone arriving with them. */
  readonly groupSize: number;
  readonly tickets: readonly NightTicket[];
}

export type EntryRefusalCode =
  'shut' | 'last-entry' | 'full' | 'group' | 'sleepwear' | 'not-smart' | 'wobbly' | 'ticket-only';

export interface EntryRefused {
  readonly ok: false;
  readonly code: EntryRefusalCode;
  readonly line: string;
}

export interface EntryAllowed {
  readonly ok: true;
  readonly line: string;
  /** What the door charges, minor units. Zero with a ticket or on a free night. */
  readonly owedMinor: number;
  /** The night the guest is going in for. */
  readonly nightDay: number;
}

export type EntryCheck = EntryAllowed | EntryRefused;

function refused(code: EntryRefusalCode): EntryRefused {
  const line: Record<EntryRefusalCode, string> = {
    shut: NIGHT_LINES.shut,
    'last-entry': NIGHT_LINES.lastEntry,
    full: NIGHT_LINES.full,
    group: NIGHT_LINES.group,
    sleepwear: NIGHT_LINES.sleepwear,
    'not-smart': NIGHT_LINES.notSmart,
    wobbly: NIGHT_LINES.wobbly,
    'ticket-only': NIGHT_LINES.ticketOnly,
  };
  return { ok: false, code, line: line[code] };
}

const SLEEPWEAR: ReadonlySet<string> = new Set(NIGHT_DRESS.sleepwear);
const SMART: ReadonlySet<string> = new Set(NIGHT_DRESS.smart);

/** What the dress rule says about an outfit, or undefined when it passes. */
export function dressRefusal(
  rule: DressRule,
  wearing: readonly string[],
): 'sleepwear' | 'not-smart' | undefined {
  if (rule === 'any') return undefined;
  if (wearing.some((id) => SLEEPWEAR.has(id))) return 'sleepwear';
  if (rule === 'smart' && !wearing.some((id) => SMART.has(id))) return 'not-smart';
  return undefined;
}

/** What is owed at the door tonight, before any ticket is counted. */
function doorPrice(venue: NightVenue, event: NightEvent | undefined): number {
  if (event === undefined) return venue.entry.doorMinor;
  return event.entry.kind === 'door' ? event.entry.priceMinor : 0;
}

/**
 * What the door says to this guest now. `night` is the venue's current
 * night (`venueNightAt`), undefined when shut; `occupancy` is how many are
 * inside (`occupancyAt`).
 */
export function checkEntry(
  venue: NightVenue,
  guest: NightGuest,
  clock: SimClock,
  night: VenueNight | undefined,
  occupancy: number,
): EntryCheck {
  if (night === undefined) return refused('shut');
  const lastEntry = venue.hours.lastEntry;
  if (lastEntry !== undefined) {
    const cutOff = cutOffIn(night.window, venue.hours.opens, lastEntry);
    if (clockNightMinute(clock) >= cutOff) return refused('last-entry');
  }
  if (occupancy + guest.groupSize > venue.capacity) return refused('full');
  if (guest.groupSize > venue.entry.groupCap) return refused('group');
  const dress = dressRefusal(venue.entry.dress, guest.wearing);
  if (dress !== undefined) return refused(dress);
  if (
    venue.entry.refuseWobbly &&
    (guest.energy < NIGHT_WOBBLY_BELOW || guest.sanity < NIGHT_WOBBLY_BELOW)
  ) {
    return refused('wobbly');
  }
  const event = night.event;
  if (event !== undefined && event.entry.kind === 'ticket') {
    if (!holdsTicket(guest.tickets, event.id)) return refused('ticket-only');
    return { ok: true, line: NIGHT_LINES.welcome, owedMinor: 0, nightDay: night.window.day };
  }
  return {
    ok: true,
    line: NIGHT_LINES.welcome,
    owedMinor: doorPrice(venue, event),
    nightDay: night.window.day,
  };
}

/** `venue:day` for every night a player has already been let in. */
export function admissionKey(venueId: string, nightDay: number): string {
  return `${venueId}:${nightDay}`;
}

export interface NightAdmitted {
  readonly ok: true;
  readonly line: string;
  readonly wallet: Wallet;
  readonly admissions: readonly string[];
  readonly paidMinor: number;
  readonly txn: Txn | undefined;
}

export interface NightAdmitShort {
  readonly ok: false;
  readonly code: 'short';
  readonly line: string;
  readonly shortMinor: number;
}

export type NightAdmitResult = NightAdmitted | EntryRefused | NightAdmitShort;

export interface NightAdmitInput {
  readonly venue: NightVenue;
  readonly guest: NightGuest;
  readonly wallet: Wallet;
  /** Keys from `admissionKey` this player has already been let in on. */
  readonly admissions: readonly string[];
  readonly clock: SimClock;
  readonly night: VenueNight | undefined;
  readonly occupancy: number;
}

/**
 * The door lets the guest in and charges once. Someone already let in
 * tonight walks back in free (the door stamps the paw); otherwise the
 * full check runs and the door price goes through the wallet first.
 */
export function admitGuest(input: NightAdmitInput): NightAdmitResult {
  const { venue, wallet, admissions, night } = input;
  if (night !== undefined && admissions.includes(admissionKey(venue.id, night.window.day))) {
    return {
      ok: true,
      line: NIGHT_LINES.welcome,
      wallet,
      admissions,
      paidMinor: 0,
      txn: undefined,
    };
  }
  const check = checkEntry(venue, input.guest, input.clock, night, input.occupancy);
  if (!check.ok) return check;
  const key = admissionKey(venue.id, check.nightDay);
  if (check.owedMinor === 0) {
    return {
      ok: true,
      line: check.line,
      wallet,
      admissions: [...admissions, key],
      paidMinor: 0,
      txn: undefined,
    };
  }
  const paid = debit(wallet, check.owedMinor, 'spend', `Door, ${venue.name}`, input.clock);
  if (!paid.ok) {
    return {
      ok: false,
      code: 'short',
      line: NIGHT_LINES.short,
      shortMinor: check.owedMinor - wallet.balanceMinor,
    };
  }
  return {
    ok: true,
    line: check.line,
    wallet: paid.wallet,
    admissions: [...admissions, key],
    paidMinor: check.owedMinor,
    txn: paid.txn,
  };
}
