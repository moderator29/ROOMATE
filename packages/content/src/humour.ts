/**
 * The comedy layer: what the game says when it has nothing it must say.
 *
 * The founder's directive of 10 December is that humour is **a system with a
 * memory, not a bag of jokes**. It must not be "hardcoded separately into
 * every screen": one engine picks a line because it fits the moment — where
 * you are, who you are, what hour it is, and what has already been said —
 * and every line carries a cooldown so nobody hears it twice running.
 *
 * This file is the data. `packages/sim/src/humour/` is the engine. The split
 * matters: the engine is pure and seeded, so two clients watching the same
 * flat hear the same line, and the writing can be translated and reviewed
 * without reading a line of code.
 *
 * ## The hard rule, and how it is enforced here
 *
 * > "The player should never receive a notification saying they earned money
 * > unless the transaction really happened." — and — "The joke must never
 * > disguise the actual amount being charged."
 *
 * So the comedy layer is strictly **downstream of the economy**. It may
 * comment on a payment; it may not announce one, and it never stands in for
 * a figure, a confirmation or a record.
 *
 * That is enforced by the shape of the data rather than by care. A
 * `HumourLine` is plain prose and **may not contain a `{placeholder}` of any
 * kind** — not `{amount}`, not `{coins}`, not `{name}`. A line that cannot
 * interpolate cannot state a sum, so it cannot misstate one. Anything that
 * needs a number is not a joke, it is a receipt, and receipts live in
 * `copy.ts` with the rest of the interface's own words. `humour.test.ts`
 * fails the build on a placeholder, on a digit, and on a currency mark.
 *
 * ## Comedy needs contrast
 *
 * > "Do not make every interaction a joke. Allow ordinary moments, sincere
 * > relationships and peaceful gameplay too."
 *
 * A quiet morning is a design requirement, not a gap in this table. The
 * engine's job includes saying nothing, which is why `HUMOUR_TUNING.silence`
 * exists and is not small.
 *
 * ## What never appears here
 *
 * No humour at the expense of protected characteristics, no stereotypes, no
 * cruelty or humiliation, no forced slang, no meme that will date, and no
 * two characters who sound the same. Everything is written to survive
 * translation, because ROOMATE launches globally: no wordplay that dies in
 * another language, no country-specific reference, no brand.
 */

import { coins } from './money.js';
import type { PersonalityId } from './personalities.js';
import type { AmbientScene } from './audio.js';

/** What just happened, at the grain the comedy layer cares about. */
export type HumourOccasion =
  | 'rent-looming'
  | 'broke'
  | 'paid-up'
  | 'fridge-empty'
  | 'ate-well'
  | 'chore-dodged'
  | 'chore-done'
  | 'shift-over'
  | 'shopping'
  | 'street-walk'
  | 'arrived-home'
  | 'late-night';

export interface HumourLine {
  /** Stable id. The engine remembers these, never the prose. */
  readonly id: string;
  readonly occasion: HumourOccasion;
  /**
   * The line itself. Plain prose, twelve words or fewer, and **no
   * placeholder of any kind** — see the header. A line that cannot
   * interpolate cannot misstate a charge.
   */
  readonly text: string;
  /**
   * Whose voice this is. Omitted means anybody can say it; a personality
   * makes it theirs, which is how two roommates stop sounding the same.
   */
  readonly personality?: PersonalityId;
  /** Where it fits. Omitted means anywhere. */
  readonly scene?: AmbientScene;
  /**
   * The hours it belongs to, as [from, to) on a 24-hour clock. A window
   * that wraps midnight is written with `from` greater than `to`, the same
   * convention the ambient tables use.
   */
  readonly hours?: readonly [number, number];
  /** Relative likelihood against its siblings once everything else fits. */
  readonly weight: number;
}

export const HUMOUR_TUNING = {
  /**
   * Minutes before a line that has been heard may be heard again.
   *
   * Long on purpose. The failure this guards against is not a player
   * hearing a joke twice in an evening — it is hearing it twice in ten
   * minutes, which makes the whole flat feel like a toy with three
   * recordings in it.
   */
  cooldownMinutes: 240,
  /**
   * How many lines back the engine remembers. Beyond the cooldown this is
   * what stops a small occasion cycling its three lines in a loop.
   */
  historyLength: 24,
  /**
   * How often an occasion passes in silence.
   *
   * Not a small number, and that is the founder's own ruling: comedy needs
   * contrast, and a game that is funny at every turn has stopped being
   * funny. Most moments in a life sim should simply happen.
   */
  silence: 0.55,
  /**
   * How close rent has to be before the flat starts mentioning it.
   *
   * Two days, so the line arrives while something can still be done about
   * it. A week out it would be noise; on the morning itself the interface
   * is already saying it in plain figures, and a joke on top of a demand is
   * the one place comedy is not welcome.
   */
  rentLoomingDays: 2,
  /**
   * Below this in the jar the flat sounds skint.
   *
   * Comedy tuning, not an economy rule: nothing reads this to decide what
   * anybody can afford. It only decides when a roommate is allowed to be
   * rude about the balance, and the balance itself is shown in full by the
   * purse, which this never stands in for.
   */
  brokeBelowMinor: coins(100),
} as const;

/**
 * The starter set.
 *
 * Deliberately small. His customisation directive's rule — "do not generate
 * hundreds of assets before proving that the attachment system works" — is
 * the same discipline here: prove the engine chooses well on a set you can
 * read in one sitting, then write the rest. Three lines minimum per
 * occasion, which is the floor the speech table already keeps, so nothing
 * can repeat immediately even before the history is consulted.
 */
export const HUMOUR_LINES: readonly HumourLine[] = [
  // --- Money. Comment only: never a sum, never a claim that money moved.
  { id: 'rent.1', occasion: 'rent-looming', text: 'Rent is coming. It always was.', weight: 3 },
  {
    id: 'rent.2',
    occasion: 'rent-looming',
    text: 'The calendar is being unhelpful again.',
    weight: 2,
  },
  {
    id: 'rent.3',
    occasion: 'rent-looming',
    text: 'Plan now, panic never. That is the theory.',
    weight: 2,
  },
  {
    id: 'rent.4',
    occasion: 'rent-looming',
    personality: 'hustler',
    text: 'Three ideas for rent. Two are legal.',
    weight: 2,
  },
  {
    id: 'broke.1',
    occasion: 'broke',
    text: 'The wallet has opinions and none are good.',
    weight: 3,
  },
  {
    id: 'broke.2',
    occasion: 'broke',
    text: 'Window shopping is still shopping. Technically.',
    weight: 2,
  },
  {
    id: 'broke.3',
    occasion: 'broke',
    text: 'Payday exists. Somewhere ahead. Allegedly.',
    weight: 2,
  },
  {
    id: 'paid.1',
    occasion: 'paid-up',
    text: 'Rent paid. The landlord looks almost disappointed.',
    weight: 3,
  },
  {
    id: 'paid.2',
    occasion: 'paid-up',
    text: 'Nothing owed. Strange feeling. Enjoy it.',
    weight: 2,
  },
  { id: 'paid.3', occasion: 'paid-up', text: 'Smooth. Slow, then smooth, then done.', weight: 2 },

  // --- Food.
  {
    id: 'fridge.1',
    occasion: 'fridge-empty',
    text: 'The fridge is a cold, empty room.',
    weight: 3,
  },
  {
    id: 'fridge.2',
    occasion: 'fridge-empty',
    text: 'Somebody finished it and nobody did.',
    weight: 3,
  },
  {
    id: 'fridge.3',
    occasion: 'fridge-empty',
    text: 'One jar. Nobody remembers buying it.',
    weight: 2,
  },
  {
    id: 'fridge.4',
    occasion: 'fridge-empty',
    personality: 'messy',
    text: 'There is food in here. Possibly.',
    weight: 2,
  },
  { id: 'ate.1', occasion: 'ate-well', text: 'That was a real meal. Rare.', weight: 3 },
  { id: 'ate.2', occasion: 'ate-well', text: 'Full. Everything is briefly fine.', weight: 2 },
  { id: 'ate.3', occasion: 'ate-well', text: 'Worth cooking. Do not tell anyone.', weight: 2 },

  // --- The flat.
  {
    id: 'chore.1',
    occasion: 'chore-dodged',
    text: 'The washing up is building a civilisation.',
    weight: 3,
  },
  { id: 'chore.2', occasion: 'chore-dodged', text: 'Someone will do it. Someone.', weight: 3 },
  { id: 'chore.3', occasion: 'chore-dodged', text: 'The bin is now a sculpture.', weight: 2 },
  { id: 'done.1', occasion: 'chore-done', text: 'Clean. Give it an hour.', weight: 3 },
  {
    id: 'done.2',
    occasion: 'chore-done',
    text: 'Tidy flat, clear head, brief miracle.',
    weight: 2,
  },
  { id: 'done.3', occasion: 'chore-done', text: 'Nobody will notice. You will know.', weight: 2 },

  // --- Work and the street.
  { id: 'shift.1', occasion: 'shift-over', text: 'Shift done. Feet have notes.', weight: 3 },
  { id: 'shift.2', occasion: 'shift-over', text: 'Paid for the hours. Not the mood.', weight: 2 },
  {
    id: 'shift.3',
    occasion: 'shift-over',
    text: 'Out. The door has never looked better.',
    weight: 2,
  },
  {
    id: 'shop.1',
    occasion: 'shopping',
    scene: 'market',
    text: 'Everything looks necessary in here.',
    weight: 3,
  },
  {
    id: 'shop.2',
    occasion: 'shopping',
    scene: 'market',
    text: 'A list would have helped. There is no list.',
    weight: 2,
  },
  {
    id: 'shop.3',
    occasion: 'shopping',
    scene: 'market',
    text: 'Browsing. The most expensive hobby.',
    weight: 2,
  },
  {
    id: 'street.1',
    occasion: 'street-walk',
    scene: 'street',
    text: 'The city is busy being the city.',
    weight: 3,
  },
  {
    id: 'street.2',
    occasion: 'street-walk',
    scene: 'street',
    text: 'Nobody here is in a hurry. Good.',
    weight: 2,
  },
  {
    id: 'street.3',
    occasion: 'street-walk',
    scene: 'street',
    text: 'Someone has repainted their door. Bold.',
    weight: 1,
  },

  // --- Coming and going.
  {
    id: 'home.1',
    occasion: 'arrived-home',
    scene: 'flat',
    text: 'Home. The door still sticks.',
    weight: 3,
  },
  {
    id: 'home.2',
    occasion: 'arrived-home',
    scene: 'flat',
    text: 'Back. Somebody has moved the chair.',
    weight: 2,
  },
  {
    id: 'home.3',
    occasion: 'arrived-home',
    scene: 'flat',
    text: 'Shoes off. Day off. Nearly.',
    weight: 2,
  },
  {
    id: 'night.1',
    occasion: 'late-night',
    hours: [23, 4],
    text: 'Everyone is asleep. Allegedly.',
    weight: 3,
  },
  {
    id: 'night.2',
    occasion: 'late-night',
    hours: [23, 4],
    text: 'The fridge hums. Nobody else does.',
    weight: 2,
  },
  {
    id: 'night.3',
    occasion: 'late-night',
    hours: [23, 4],
    text: 'Too late to start anything. Starting anyway.',
    weight: 2,
  },
  {
    id: 'night.4',
    occasion: 'late-night',
    hours: [23, 4],
    personality: 'nightowl',
    text: 'Best hours of the day, these.',
    weight: 3,
  },
];
