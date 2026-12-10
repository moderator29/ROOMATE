/**
 * How likely each raccoon is, and why the rare ones are rare.
 *
 * The founder's ruling of 10 December: **rarity buys distinctiveness, not
 * power.** A rare character is not a better character. It is the one more
 * people would pick off a menu if a menu existed — and being it is its own
 * trap. The Boss starts richest but the flat expects him to cover
 * everything; the Banker is treated as a cashpoint and resented the first
 * time he says no. Every character is winnable and every one is funny. What
 * changes is the shape of your problem, never its difficulty.
 *
 * The binding test, from `docs/design/SPIN.md` §2: for every character, name
 * the thing that is harder about being them. `lives.ts` holds that line and
 * the type makes it mandatory, so a character cannot be added as a reward.
 *
 * Weights are whole shares of 1000, so the odds below are exact and can be
 * printed without rounding. **The order of this list is part of the draw**
 * (`packages/sim/src/spin/draw.ts` walks it in order), so it is written out
 * by hand and must never be sorted, filtered or rebuilt from object keys.
 */

import type { CharacterId } from '../characters.js';

export type RarityId = 'rare' | 'uncommon' | 'common';

export interface RarityDef {
  readonly id: RarityId;
  /** Shown beside a character in the roster. */
  readonly label: string;
  /** Why this band is this rare, in the game's voice. Twelve words or fewer. */
  readonly note: string;
  /** Share of 1000 that each character in this band carries. */
  readonly weight: number;
}

export const RARITIES: readonly RarityDef[] = [
  {
    id: 'rare',
    label: 'Rare',
    note: 'Everybody wants the room. Nobody wants the bill.',
    weight: 20,
  },
  {
    id: 'uncommon',
    label: 'Uncommon',
    note: 'Lives at an angle to everyone else in the flat.',
    weight: 60,
  },
  {
    id: 'common',
    label: 'Common',
    note: 'The flat is mostly these. The flat runs on these.',
    weight: 64,
  },
];

/**
 * Every raccoon a player can be dealt, in draw order, with its band.
 *
 * Three rare at 20, five uncommon at 60, ten common at 64: 60 + 300 + 640,
 * which is 1000 exactly. The Landlord is deliberately absent — he knocks on
 * rent day and is somebody you meet, never somebody you are.
 */
export const SPIN_POOL: readonly { readonly id: CharacterId; readonly rarity: RarityId }[] = [
  { id: 'boss', rarity: 'rare' },
  { id: 'banker', rarity: 'rare' },
  { id: 'influencer', rarity: 'rare' },

  { id: 'cryptodegen', rarity: 'uncommon' },
  { id: 'techbro', rarity: 'uncommon' },
  { id: 'gymbro', rarity: 'uncommon' },
  { id: 'nightowl', rarity: 'uncommon' },
  { id: 'musician', rarity: 'uncommon' },

  { id: 'billpayer', rarity: 'common' },
  { id: 'shopkeeper', rarity: 'common' },
  { id: 'cook', rarity: 'common' },
  { id: 'server', rarity: 'common' },
  { id: 'caretaker', rarity: 'common' },
  { id: 'meterreader', rarity: 'common' },
  { id: 'nurse', rarity: 'common' },
  { id: 'rider', rarity: 'common' },
  { id: 'student', rarity: 'common' },
  { id: 'freeloader', rarity: 'common' },
];

/** The weight of one band, by id. */
export function weightOf(rarity: RarityId): number {
  const found = RARITIES.find((band) => band.id === rarity);
  if (found === undefined) throw new Error(`No rarity band called "${rarity}".`);
  return found.weight;
}

/**
 * The pool as the draw wants it: id and weight, in the order written above.
 *
 * Handed straight to `drawFrom`. Nothing here sorts or filters, because the
 * order is load-bearing.
 */
export const SPIN_ENTRANTS: readonly { readonly id: CharacterId; readonly weight: number }[] =
  SPIN_POOL.map((entry) => ({ id: entry.id, weight: weightOf(entry.rarity) }));

/** The total, written once so the odds screen and the tests agree. */
export const SPIN_TOTAL_WEIGHT = 1000;
