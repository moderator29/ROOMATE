/**
 * What there is to do in Flat 3B, as data.
 *
 * Every entry is keyed by the object kinds it applies to, so the resolver in
 * `packages/sim/src/interact` never names a piece of furniture. Durations are
 * sim minutes; need deltas are points on the 0 to 100 meters; `cleanliness`
 * is the flat's own meter, which falls as the flat is used.
 *
 * Labels are what the player reads on the action button and in the verb
 * sheet. Twelve words or fewer, and they have to earn a smile.
 */

import { coins } from './money.js';
import type { ObjectKind } from './apartment/types.js';
import type { NeedKey } from './needs.js';

/** What an interaction can be aimed at. The apartment's own object kinds. */
export type InteractionTargetKind = ObjectKind;

export type InteractionVerb =
  | 'open'
  | 'watch'
  | 'play'
  | 'sit'
  | 'nap'
  | 'cook'
  | 'eat'
  | 'raid'
  | 'wash'
  | 'brew'
  | 'sleep'
  | 'change'
  | 'shower'
  | 'toilet'
  | 'brush'
  | 'chill'
  | 'lean'
  | 'dry'
  | 'fold'
  | 'check'
  | 'tidy'
  | 'read'
  | 'work'
  | 'water';

/** The clip the rig should blend to. The scene maps these to real clips. */
export type AnimHint = 'stand-use' | 'reach' | 'sit' | 'lie' | 'scrub' | 'lean' | 'eat';

/**
 * A need the raccoon must have room for, or enough of, before the verb is
 * offered. `refusal` is the line the player sees when it is not allowed.
 */
export interface NeedGate {
  readonly need: NeedKey;
  /** The need must be at least this high. */
  readonly min?: number;
  /** The need must be no higher than this: you cannot nap when wide awake. */
  readonly max?: number;
  readonly refusal: string;
}

export interface InteractionDef {
  readonly id: string;
  /**
   * The short written copy on the floating tag over the object and on the
   * action button: `Take Food`, `Watch TV`, `Wash Dishes`, as the HUD board
   * draws them. Two or three words, title case, and never built from an id.
   */
  readonly tag: string;
  readonly verb: InteractionVerb;
  /** Player-facing, twelve words or fewer. */
  readonly label: string;
  readonly kinds: readonly InteractionTargetKind[];
  /** Sim minutes the action takes. */
  readonly durationMinutes: number;
  readonly needDeltas: Partial<Record<NeedKey, number>>;
  /** Household Coins, in minor units. Negative spends. */
  readonly moneyDelta: number;
  /** Flat cleanliness, 0 to 100. Negative makes a mess. */
  readonly cleanlinessDelta: number;
  readonly requires?: readonly NeedGate[];
  readonly anim: AnimHint;
  /** True when finishing it counts as a chore on the rota. */
  readonly chore?: boolean;
  /** Not for visitors: a guest does not sleep in your bed or raid the jar. */
  readonly residentsOnly?: boolean;
}

export const INTERACTIONS: readonly InteractionDef[] = [
  // --- Living room ---
  {
    id: 'tv-watch',
    tag: 'Watch TV',
    verb: 'watch',
    label: 'Watch three hours of property shows.',
    kinds: ['tv'],
    durationMinutes: 45,
    needDeltas: { sanity: 10, social: 6, energy: 2, hunger: -3 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    anim: 'sit',
  },
  {
    id: 'console-play',
    tag: 'Play Games',
    verb: 'play',
    label: 'Lose badly to a stranger online.',
    kinds: ['laptop', 'tv'],
    durationMinutes: 30,
    needDeltas: { sanity: 14, social: 8, energy: -6, hunger: -2 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', min: 15, refusal: 'Too tired to lift a controller.' }],
    anim: 'sit',
  },
  {
    id: 'sofa-sit',
    tag: 'Sit Down',
    verb: 'sit',
    label: 'Sink into the sofa. Earn nothing.',
    kinds: ['sofa', 'chair', 'stool'],
    durationMinutes: 15,
    // A chair is a rest, not a night's sleep: it gives back barely more
    // energy than fifteen minutes takes, or a roommate left to its own
    // devices would sit up all night instead of going to bed.
    needDeltas: { energy: 1, sanity: 4 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'sofa-nap',
    tag: 'Nap',
    verb: 'nap',
    label: 'Nap on the sofa like a professional.',
    kinds: ['sofa'],
    durationMinutes: 90,
    needDeltas: { energy: 30, sanity: 3, hygiene: -2, hunger: -6 },
    moneyDelta: 0,
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', max: 70, refusal: 'Far too awake for a sofa nap.' }],
    anim: 'lie',
  },

  // --- Kitchen ---
  {
    id: 'cook-meal',
    tag: 'Cook',
    verb: 'cook',
    label: 'Cook something with real vegetables in it.',
    kinds: ['cooker'],
    durationMinutes: 40,
    needDeltas: { hunger: 45, sanity: 6, social: 4 },
    moneyDelta: -coins(30),
    cleanlinessDelta: -8,
    requires: [{ need: 'hunger', max: 90, refusal: 'Nobody here is hungry enough to cook.' }],
    anim: 'stand-use',
  },
  {
    id: 'fridge-raid',
    residentsOnly: true,
    tag: 'Take Food',
    verb: 'raid',
    label: "Eat a roomate's leftovers. Deny everything.",
    kinds: ['fridge'],
    durationMinutes: 10,
    needDeltas: { hunger: 18, sanity: 2, social: -4 },
    moneyDelta: 0,
    cleanlinessDelta: -3,
    anim: 'reach',
  },
  {
    id: 'fridge-open',
    tag: 'Open Fridge',
    verb: 'open',
    label: 'Open the fridge. Stare. Close it.',
    kinds: ['fridge'],
    durationMinutes: 3,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'table-eat',
    tag: 'Eat',
    verb: 'eat',
    label: 'Eat at the table like a civilised raccoon.',
    kinds: ['table'],
    durationMinutes: 25,
    needDeltas: { hunger: 30, social: 8, sanity: 4 },
    moneyDelta: -coins(15),
    cleanlinessDelta: -2,
    requires: [{ need: 'hunger', max: 92, refusal: 'You could not eat another crumb.' }],
    anim: 'eat',
  },
  {
    id: 'sink-wash-up',
    tag: 'Wash Dishes',
    verb: 'wash',
    label: 'Face the washing up. It will not face itself.',
    kinds: ['sink'],
    durationMinutes: 20,
    needDeltas: { sanity: -2, hygiene: -2 },
    moneyDelta: 0,
    cleanlinessDelta: 14,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'make-coffee',
    tag: 'Make Coffee',
    verb: 'brew',
    label: 'Coffee: the one roomate that never lets you down.',
    kinds: ['kettle', 'counter'],
    durationMinutes: 8,
    needDeltas: { energy: 12, sanity: 4, hunger: 3 },
    moneyDelta: -coins(5),
    cleanlinessDelta: -1,
    anim: 'stand-use',
  },

  // --- Bedroom ---
  {
    id: 'bed-sleep',
    residentsOnly: true,
    tag: 'Sleep',
    verb: 'sleep',
    label: 'Sleep properly. Eight hours, no excuses.',
    kinds: ['bed'],
    durationMinutes: 420,
    needDeltas: { energy: 100, sanity: 20, hunger: -25, hygiene: -8 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    requires: [{ need: 'energy', max: 85, refusal: 'Wide awake. Try again tonight.' }],
    anim: 'lie',
  },
  {
    id: 'wardrobe-change',
    residentsOnly: true,
    tag: 'Get Changed',
    verb: 'change',
    label: 'Change into something that smells clean.',
    kinds: ['wardrobe'],
    durationMinutes: 10,
    needDeltas: { hygiene: 12, sanity: 6, social: 3 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },
  {
    id: 'wardrobe-open',
    residentsOnly: true,
    tag: 'Open Wardrobe',
    verb: 'open',
    label: 'Stare into the wardrobe. Decide nothing.',
    kinds: ['wardrobe'],
    durationMinutes: 4,
    needDeltas: { sanity: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },

  // --- Bathroom ---
  {
    id: 'shower-long',
    tag: 'Shower',
    verb: 'shower',
    label: "A long shower. The flat's one real luxury.",
    kinds: ['shower'],
    durationMinutes: 25,
    needDeltas: { hygiene: 55, sanity: 10, energy: 5 },
    moneyDelta: -coins(10),
    cleanlinessDelta: -1,
    anim: 'stand-use',
  },
  {
    id: 'toilet-use',
    tag: 'Bathroom',
    verb: 'toilet',
    label: 'Nature calls. Answer it.',
    kinds: ['toilet'],
    durationMinutes: 8,
    needDeltas: { sanity: 8, hygiene: -3 },
    moneyDelta: 0,
    cleanlinessDelta: -2,
    anim: 'sit',
  },
  {
    id: 'brush-teeth',
    tag: 'Brush Teeth',
    verb: 'brush',
    label: 'Brush your teeth. Two honest minutes.',
    kinds: ['basin', 'mirror'],
    durationMinutes: 5,
    needDeltas: { hygiene: 10, sanity: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'stand-use',
  },

  // --- Balcony ---
  {
    id: 'balcony-chill',
    tag: 'Chill Out',
    verb: 'chill',
    label: 'Watch the street. Judge everyone on it.',
    kinds: ['rail'],
    durationMinutes: 30,
    needDeltas: { sanity: 16, social: 6, energy: 1, hygiene: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },
  {
    id: 'balcony-lean',
    tag: 'Lean on Rail',
    verb: 'lean',
    label: 'Lean on the rail and sigh at the skyline.',
    kinds: ['rail'],
    durationMinutes: 10,
    needDeltas: { sanity: 6, social: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'lean',
  },

  // --- Laundry ---
  {
    id: 'laundry-wash',
    tag: 'Do Laundry',
    verb: 'wash',
    label: 'Wash the pile before it becomes a pet.',
    kinds: ['washer'],
    durationMinutes: 60,
    needDeltas: { hygiene: 6, sanity: -1 },
    moneyDelta: -coins(10),
    cleanlinessDelta: 10,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'laundry-dry',
    tag: 'Dry Washing',
    verb: 'dry',
    label: 'Dry the washing. Mostly dry will do.',
    kinds: ['drying-rack'],
    durationMinutes: 50,
    needDeltas: { hygiene: 4 },
    moneyDelta: -coins(10),
    cleanlinessDelta: 8,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'laundry-fold',
    tag: 'Fold Washing',
    verb: 'fold',
    label: 'Fold it all. Nobody will ever notice.',
    kinds: ['basket'],
    durationMinutes: 20,
    needDeltas: { sanity: -3, social: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 6,
    anim: 'scrub',
    chore: true,
  },

  // --- Hall and the rest of the flat ---
  {
    id: 'check-post',
    tag: 'Check Post',
    verb: 'check',
    label: 'Check the post. Bills, bills, a flyer.',
    kinds: ['door', 'sideboard'],
    durationMinutes: 5,
    needDeltas: { sanity: -2, social: 1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'reach',
  },
  {
    id: 'bins-out',
    tag: 'Take Bins Out',
    verb: 'tidy',
    label: 'Take the bins down. Hold your breath.',
    kinds: ['bin-bag'],
    durationMinutes: 15,
    needDeltas: { hygiene: -5, sanity: -2, energy: -4 },
    moneyDelta: 0,
    cleanlinessDelta: 16,
    anim: 'stand-use',
    chore: true,
  },
  {
    id: 'tidy-surfaces',
    tag: 'Tidy Up',
    verb: 'tidy',
    label: 'Clear the surfaces. Find three mugs and a sock.',
    kinds: ['coffee-table', 'counter', 'sideboard', 'cupboard'],
    durationMinutes: 25,
    needDeltas: { sanity: -1, energy: -3 },
    moneyDelta: 0,
    cleanlinessDelta: 12,
    anim: 'scrub',
    chore: true,
  },
  {
    id: 'laptop-freelance',
    tag: 'Freelance',
    verb: 'work',
    label: 'Take a freelance gig. Dull, but it pays.',
    kinds: ['laptop', 'desk'],
    durationMinutes: 120,
    needDeltas: { energy: -18, sanity: -8, social: -6, hunger: -10 },
    /**
     * The flat's only income, and the reason rent is survivable. Two sim
     * hours for 260 Coins: a gig a day comfortably clears the 1,200 rent,
     * chores alone never do. `household.test.ts` pins both ends of that.
     */
    moneyDelta: coins(260),
    cleanlinessDelta: -1,
    requires: [{ need: 'energy', min: 20, refusal: 'Too tired to bill anyone honestly.' }],
    anim: 'sit',
  },
  {
    id: 'read-books',
    tag: 'Read',
    verb: 'read',
    label: 'Read a chapter. Fall asleep on it.',
    kinds: ['books', 'shelf'],
    durationMinutes: 25,
    needDeltas: { sanity: 12, energy: -4, social: -1 },
    moneyDelta: 0,
    cleanlinessDelta: 0,
    anim: 'sit',
  },
  {
    id: 'water-plant',
    tag: 'Water Plant',
    verb: 'water',
    label: 'Water the plant. Still alive, just.',
    kinds: ['plant'],
    durationMinutes: 6,
    needDeltas: { sanity: 5, social: 2 },
    moneyDelta: 0,
    cleanlinessDelta: 2,
    anim: 'reach',
  },
] as const;

/** Verb names as the player reads them on a button. One word where possible. */
export const VERB_LABEL: Readonly<Record<InteractionVerb, string>> = {
  open: 'Open',
  watch: 'Watch',
  play: 'Play',
  sit: 'Sit',
  nap: 'Nap',
  cook: 'Cook',
  eat: 'Eat',
  raid: 'Raid',
  wash: 'Wash up',
  brew: 'Brew',
  sleep: 'Sleep',
  change: 'Change',
  shower: 'Shower',
  toilet: 'Use',
  brush: 'Brush',
  chill: 'Chill',
  lean: 'Lean',
  dry: 'Dry',
  fold: 'Fold',
  check: 'Check',
  tidy: 'Tidy',
  read: 'Read',
  work: 'Work',
  water: 'Water',
};

/**
 * What each thing in the flat is called on screen.
 *
 * Player-facing copy is written here and nowhere else. No label is ever
 * derived from an object id: `door-front` is "the front door", not
 * "door front". A kind with no entry shows its verb alone rather than
 * inventing a name.
 */
export const OBJECT_LABEL: Partial<Record<ObjectKind, string>> = {
  fridge: 'the fridge',
  cooker: 'the cooker',
  sink: 'the sink',
  counter: 'the worktop',
  cupboard: 'the cupboard',
  kettle: 'the kettle',
  table: 'the table',
  chair: 'the chair',
  stool: 'the stool',
  sofa: 'the sofa',
  tv: 'the telly',
  laptop: 'the laptop',
  'coffee-table': 'the coffee table',
  plant: 'the plant',
  sideboard: 'the sideboard',
  bed: 'your bed',
  wardrobe: 'the wardrobe',
  desk: 'the desk',
  toilet: 'the loo',
  shower: 'the shower',
  basin: 'the basin',
  mirror: 'the mirror',
  washer: 'the washing machine',
  'drying-rack': 'the drying rack',
  basket: 'the laundry basket',
  shelf: 'the shelves',
  books: 'the books',
  door: 'the front door',
  rail: 'the balcony rail',
  'bin-bag': 'the bins',
};

/** The name to show for a kind, or undefined when it has none written yet. */
export function objectLabel(kind: ObjectKind): string | undefined {
  return OBJECT_LABEL[kind];
}

/** How close the raccoon has to be, in metres, for a verb to be offered. */
export const INTERACT = {
  reachMetres: 1.3,
  /** A tick finer than the reach, so a prompt does not flicker on the edge. */
  releaseMetres: 1.6,
} as const;

/** Lines the resolver gives back when a verb cannot run. Real copy, not codes. */
export const REFUSAL = {
  outOfRange: 'Too far away. Walk right up to it.',
  unknownObject: 'Nothing there to use.',
  noSuchVerb: 'That is not something you can do here.',
  busy: 'One thing at a time.',
  broke: 'Not enough coins in the jar.',
  guest: 'Not yours to touch. You are a guest here.',
} as const;
