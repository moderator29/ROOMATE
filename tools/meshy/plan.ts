/**
 * What the Meshy runs buy: the library actions, the two clip tiers and the
 * credit ceiling. Shared by `make-characters.ts` (new raccoons) and
 * `extend-clips.ts` (more clips on a rig that already exists).
 */

/** Credits per action on /animations, from the pricing page (re-read 9 December). */
export const CREDITS_PER_ACTION = 3;

/**
 * Lifetime ceiling on credits this repo may commit to Meshy, read against the
 * append-only spend log. Prompt 01 set 600; 1000 for the action clips on
 * 6 December; 1100 on 9 December for the met tier's missing clips and the
 * ten roster raccoons, on the founder's approval logged in DECISIONS.md.
 *
 * 1600 on 10 December, under the founder's standing authorisation of the
 * same day — raise it by 500 whenever it is hit, record what the raise
 * bought in `docs/DECISIONS.md`, never block. It bought the five townsfolk
 * who stop the street being nine raccoons.
 *
 * 2100 on 15 December, the same standing authorisation: the ref-16
 * furniture set the coordinator ordered (150 credits at most) would have
 * crossed 1600. What it bought is in `docs/DECISIONS.md`.
 */
export const CREDIT_BUDGET = 2100;

/**
 * Library animations, from GET /openapi/v2/animations/library.
 *
 * The first three are locomotion. The rest are the poses the interaction
 * catalogue has always named in its `anim` field and never had: without them
 * every chore in the flat plays as a progress ring over a standing idle.
 *
 * The library has no mop, wipe or scrub. `Scheming_Hand_Rub` is the closest
 * washing motion in it, and the rig's forward lean carries it over a sink.
 * Replace it the day a better one appears.
 */
export interface Action {
  readonly actionId: number;
  readonly key: string;
  readonly clip: string;
}

export const FULL_ACTIONS: readonly Action[] = [
  { actionId: 0, key: 'Idle', clip: 'idle' },
  { actionId: 30, key: 'Casual_Walk', clip: 'walk' },
  { actionId: 14, key: 'Run_02', clip: 'run' },
  { actionId: 33, key: 'Chair_Sit_Idle_M', clip: 'sit' },
  { actionId: 267, key: 'Sleep_Normally', clip: 'lie' },
  { actionId: 318, key: 'Scheming_Hand_Rub', clip: 'scrub' },
  { actionId: 276, key: 'Male_Bend_Over_Pick_Up', clip: 'reach' },
  { actionId: 285, key: 'open_door', clip: 'stand-use' },
  { actionId: 315, key: 'Hand_on_Hip_Gesture', clip: 'lean' },
  { actionId: 342, key: 'Stand_and_Drink', clip: 'eat' },
];

/**
 * What a raccoon you only meet actually plays. Idle and walk because it
 * stands and crosses a pavement; `lean` because it waits on a counter;
 * `stand-use` because it serves you. The other six would never be asked for.
 */
export const MET_ACTIONS: readonly Action[] = FULL_ACTIONS.filter((a) =>
  ['idle', 'walk', 'lean', 'stand-use'].includes(a.clip),
);

export type ClipTier = 'full' | 'met';

export function actionsFor(tier: ClipTier): readonly Action[] {
  return tier === 'full' ? FULL_ACTIONS : MET_ACTIONS;
}

export function clipMappingFor(tier: ClipTier): Record<string, string> {
  return Object.fromEntries(actionsFor(tier).map((a) => [a.key, a.clip]));
}

/** What this character's clips cost: 3 credits an action, per the pricing page. */
export function clipCost(tier: ClipTier): number {
  return actionsFor(tier).length * CREDITS_PER_ACTION;
}

/**
 * The clips of a day in the flat, on top of the ten (15 December, the
 * coordinator's list: idle variants, phone, dance, wave, carry, push a
 * cart, jump). The library has no sweep or mop; `scrub` stands in for
 * cleaning as it always has.
 */
export const LIFE_ACTIONS: readonly Action[] = [
  { actionId: 336, key: 'Long_Breathe_and_Look_Around', clip: 'look-around' },
  { actionId: 312, key: 'Phone_Conversation', clip: 'phone' },
  { actionId: 22, key: 'FunnyDancing_01', clip: 'dance' },
  { actionId: 290, key: 'Wave_One_Hand', clip: 'wave' },
  { actionId: 551, key: 'Carry_Heavy_Object_Walk', clip: 'carry' },
  { actionId: 261, key: 'Push_and_Walk_Forward', clip: 'push' },
  { actionId: 466, key: 'Regular_Jump', clip: 'jump' },
];

/**
 * Who gets them first, inside the 200 credits the coordinator set: the
 * flat's three, the Landlord, and the three flatmates of sheet 3.
 */
export const LIFE_CAST = [
  'boss',
  'billpayer',
  'freeloader',
  'landlord',
  'cryptodegen',
  'nightowl',
  'gymbro',
] as const;

/** A fresh rig plus the life clips on it, per raccoon. */
export function lifeCost(rigCredits: number): number {
  return rigCredits + LIFE_ACTIONS.length * CREDITS_PER_ACTION;
}
