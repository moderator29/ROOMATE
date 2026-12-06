/**
 * The player's documents: the paperwork a life needs.
 *
 * The reference wallet keeps a document list beside the money, and it is a
 * good idea badly suited to copying: every document on it is issued by one
 * real country's real agencies. ROOMATE launches globally, so the engine
 * cannot have a national identity (CLAUDE.md section 5).
 *
 * These are therefore invented papers from invented offices, and each one is
 * a key rather than a trophy: it unlocks something the player cannot do
 * without it. A document nobody needs is a screen nobody opens.
 *
 * Nothing here costs real money. The fee is in Coins, like everything else.
 */

import { coins } from '../money.js';

/** What a document lets the player do. Checked by whoever gates the action. */
export type Permission =
  | 'rent-a-flat'
  | 'take-a-job'
  | 'open-savings'
  | 'drive'
  | 'board-a-flight'
  | 'ride-transit'
  | 'see-a-doctor'
  | 'study'
  | 'trade'
  | 'keep-a-pet';

export interface DocumentDef {
  readonly id: string;
  /** Four words at most: it sits in a list row. */
  readonly name: string;
  /** Twelve words at most: what it is for, in the game's voice. */
  readonly line: string;
  /** The invented office that issues it. No real body, anywhere. */
  readonly office: string;
  /** What it costs to get. Zero for the one every raccoon starts with. */
  readonly feeMinor: number;
  /** How long it lasts, in sim days. Zero means it never expires. */
  readonly validDays: number;
  /** What it unlocks. */
  readonly unlocks: readonly Permission[];
  /** A document it cannot be issued without: paperwork begets paperwork. */
  readonly needs?: string;
}

/**
 * Every document in the world.
 *
 * The resident card is free and arrives with the flat, so a new player has
 * one thing in the list from the first minute and the screen is never empty.
 */
export const DOCUMENTS: readonly DocumentDef[] = [
  {
    id: 'resident-card',
    name: 'Resident card',
    line: 'Proves you live here. Everything else asks to see it.',
    office: 'City Registry',
    feeMinor: 0,
    validDays: 0,
    unlocks: ['rent-a-flat', 'ride-transit'],
  },
  {
    id: 'work-permit',
    name: 'Work permit',
    line: 'Lets you take paid work without the awkward questions.',
    office: 'Labour Office',
    feeMinor: coins(180),
    validDays: 90,
    unlocks: ['take-a-job'],
    needs: 'resident-card',
  },
  {
    id: 'tenancy-papers',
    name: 'Tenancy papers',
    line: 'Your name on the flat. The landlord keeps the other copy.',
    office: 'Housing Bureau',
    feeMinor: coins(240),
    validDays: 0,
    unlocks: ['rent-a-flat'],
    needs: 'resident-card',
  },
  {
    id: 'bank-pass',
    name: 'Bank pass',
    line: 'Opens a savings pot, so coins can sit out of reach.',
    office: 'City Savings Hall',
    feeMinor: coins(120),
    validDays: 0,
    unlocks: ['open-savings'],
    needs: 'resident-card',
  },
  {
    id: 'transit-pass',
    name: 'Transit pass',
    line: 'Buses and trains stop charging you one ride at a time.',
    office: 'Transit Authority',
    feeMinor: coins(300),
    validDays: 30,
    unlocks: ['ride-transit'],
  },
  {
    id: 'driving-licence',
    name: 'Driving licence',
    line: 'You may now be the reason someone else is late.',
    office: 'Road Office',
    feeMinor: coins(650),
    validDays: 365,
    unlocks: ['drive'],
    needs: 'resident-card',
  },
  {
    id: 'travel-document',
    name: 'Travel document',
    line: 'Gets you past the desk and onto a plane.',
    office: 'Travel Bureau',
    feeMinor: coins(1400),
    validDays: 365,
    unlocks: ['board-a-flight'],
    needs: 'resident-card',
  },
  {
    id: 'health-card',
    name: 'Health card',
    line: 'The clinic sees you faster and charges you less.',
    office: 'Health Service',
    feeMinor: coins(220),
    validDays: 180,
    unlocks: ['see-a-doctor'],
  },
  {
    id: 'student-card',
    name: 'Student card',
    line: 'Lectures, the library, and a discount on nearly everything.',
    office: 'City University',
    feeMinor: coins(400),
    validDays: 180,
    unlocks: ['study'],
    needs: 'resident-card',
  },
  {
    id: 'trade-licence',
    name: 'Trade licence',
    line: 'Lets you sell from a stall instead of a pocket.',
    office: 'Market Board',
    feeMinor: coins(520),
    validDays: 180,
    unlocks: ['trade'],
    needs: 'resident-card',
  },
  {
    id: 'pet-licence',
    name: 'Pet licence',
    line: 'Someone small is now officially your problem.',
    office: 'City Registry',
    feeMinor: coins(160),
    validDays: 365,
    unlocks: ['keep-a-pet'],
  },
];

const DOCS_BY_ID = new Map(DOCUMENTS.map((doc) => [doc.id, doc]));

export function documentById(id: string): DocumentDef | undefined {
  return DOCS_BY_ID.get(id);
}

/** Every document that grants a permission: what the gate should suggest. */
export function documentsGranting(permission: Permission): readonly DocumentDef[] {
  return DOCUMENTS.filter((doc) => doc.unlocks.includes(permission));
}

/** One the player holds, with the day it was issued. */
export interface HeldDocument {
  readonly id: string;
  readonly issuedDay: number;
}

/** Whether a held document is still in date on a given day. */
export function documentValid(held: HeldDocument, today: number): boolean {
  const def = documentById(held.id);
  if (def === undefined) return false;
  if (def.validDays === 0) return true;
  return today - held.issuedDay < def.validDays;
}

/** Days left before it must be renewed. Infinite for the ones that never lapse. */
export function daysLeft(held: HeldDocument, today: number): number {
  const def = documentById(held.id);
  if (def === undefined) return 0;
  if (def.validDays === 0) return Number.POSITIVE_INFINITY;
  return Math.max(0, def.validDays - (today - held.issuedDay));
}

/** Whether the player may do a thing, on the strength of their papers. */
export function allowed(
  held: readonly HeldDocument[],
  permission: Permission,
  today: number,
): boolean {
  return held.some(
    (doc) =>
      documentValid(doc, today) &&
      (documentById(doc.id)?.unlocks.includes(permission) ?? false),
  );
}

/** Documents about to lapse, soonest first: the nudge on the profile. */
export function expiringSoon(
  held: readonly HeldDocument[],
  today: number,
  withinDays = 14,
): readonly HeldDocument[] {
  return held
    .filter((doc) => {
      const left = daysLeft(doc, today);
      return Number.isFinite(left) && left <= withinDays;
    })
    .sort((a, b) => daysLeft(a, today) - daysLeft(b, today));
}
