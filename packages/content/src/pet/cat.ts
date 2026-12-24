/**
 * The cat that lives in flat 3B, and everything it is allowed to do.
 *
 * Whose it is, where it sits, what it does, what each of those costs, and
 * what a raccoon can do about it. One table per question, so retuning the
 * cat is reading one file rather than hunting a rule.
 *
 * **Whose cat.** The Freeloader's. He has no bed, keeps nocturnal hours and
 * brought an animal into a flat share without asking anybody — he is the
 * only one of the three it could belong to. The player is not the owner and
 * cannot be at launch: the comedy and the grievance both live in clearing up
 * after something you did not choose, and a player who owns it is only
 * neglecting themselves. `ownerId` is a field rather than a constant, so the
 * day the founder wants an adoption flow it is a data change and not a
 * rewrite.
 *
 * The art direction is `docs/refs/`: chunky, low-poly, warm. No model is
 * built here and none is assumed — this file names the prop the cat is sitting
 * on and nothing about how it is drawn.
 */

import { CAT } from './tuning.js';
import type {
  CatActionDef,
  CatBehaviourDef,
  CatBehaviourId,
  CatBondMoverDef,
  CatJobDef,
  CatJobKind,
  CatSpotDef,
  CatSpotId,
  CatActionId,
} from './types.js';
import type { CharacterId } from '../characters.js';

/** Who the cat is. */
export interface CatDef {
  readonly id: 'cat';
  /** Short, said out loud a lot, and belonging to no country. */
  readonly name: string;
  /** One line for the household panel. Twelve words or fewer. */
  readonly line: string;
  /** The roommate it belongs to. */
  readonly ownerId: CharacterId;
}

export const THE_CAT: CatDef = {
  id: 'cat',
  name: 'Tuesday',
  line: 'Turned up on a Tuesday. Never left. Nobody asked.',
  ownerId: 'freeloader',
};

/* --------------------------------------------------------------- spots */

/**
 * The eight places the cat is ever found.
 *
 * Every one names a prop that is already in `apartment/flat-3b.ts`, so a
 * spot can be drawn without inventing furniture. Warm spots are where it
 * sleeps — up behind the sofa, the sill in the sun, the rug, the top of a
 * wardrobe. Cool ones are where it watches from, or sulks under.
 */
export const CAT_SPOTS: readonly CatSpotDef[] = [
  { id: 'sofa-back', objectId: 'console-sofa', label: 'Up behind the sofa', warm: true },
  { id: 'windowsill', objectId: 'window-living', label: 'On the windowsill', warm: true },
  { id: 'rug', objectId: 'rug', label: 'Flat out on the rug', warm: true },
  { id: 'wardrobe-top', objectId: 'wardrobe-a', label: 'On top of the wardrobe', warm: true },
  { id: 'counter', objectId: 'counter', label: 'On the worktop, which is banned', warm: false },
  { id: 'shelf', objectId: 'shelf-living', label: 'On the shelf, eyeing the shelf', warm: false },
  { id: 'under-bed', objectId: 'bed-a', label: 'Under the bed', warm: false },
  { id: 'bowl', objectId: 'bowl-kitchen', label: 'Standing over an empty bowl', warm: false },
];

export function catSpot(id: CatSpotId): CatSpotDef {
  const found = CAT_SPOTS.find((spot) => spot.id === id);
  if (found === undefined) throw new Error(`No cat spot called ${id}.`);
  return found;
}

/** The warm spots, in table order. What the cat sleeps on. */
export const CAT_WARM_SPOTS: readonly CatSpotId[] = CAT_SPOTS.filter((spot) => spot.warm).map(
  (spot) => spot.id,
);

/* ---------------------------------------------------------- behaviours */

/**
 * The ten things the cat does, with what brings each one on.
 *
 * Read the weights against each other and nothing else: a weight is a share
 * of whatever else is eligible at that moment. `asking` and `raiding` are
 * heavy so a hungry cat does the hungry thing rather than wandering off to
 * shed. `tray` is heaviest of all because a cat that needs the tray uses the
 * tray. `sleeping` and `loafing` have no trigger at all, which is what makes
 * them the floor — the flat's normal state is an animal doing nothing.
 *
 * `hiding` has a weight of zero on purpose. It is never rolled for; it is
 * forced by the poorly gate in `packages/sim/src/pet`, and it is the only
 * state in which the cat does nothing to anybody.
 */
export const CAT_BEHAVIOURS: readonly CatBehaviourDef[] = [
  {
    id: 'sleeping',
    name: 'Asleep',
    line: 'Out cold, in the warmest spot in the flat.',
    minutes: 180,
    weight: 30,
    trigger: {},
    contentDelta: 8,
    spots: CAT_WARM_SPOTS,
  },
  {
    id: 'loafing',
    name: 'Loafing',
    line: 'Awake. Watching. Planning nothing in particular.',
    minutes: 60,
    weight: 18,
    trigger: {},
    contentDelta: 2,
  },
  {
    id: 'asking',
    name: 'Asking to be fed',
    line: 'Standing over the bowl, telling the flat about it.',
    minutes: 45,
    weight: 40,
    trigger: { fedBelow: CAT.askBelow },
    /* A yowling cat costs you your temper and is still company. */
    needRate: { sanity: -2, social: 1 },
    spots: ['bowl'],
  },
  {
    id: 'underfoot',
    name: 'Underfoot',
    line: 'Between your feet, at the worst possible moment.',
    minutes: 20,
    weight: 16,
    trigger: { someoneHome: true, contentBelow: 70 },
    contentDelta: 4,
    onFinish: { lineId: 'cat.did.underfoot', needDeltas: { energy: -3, sanity: -1 } },
  },
  {
    id: 'knocking',
    name: 'Knocking things off',
    line: 'Testing whether the mug still obeys gravity.',
    minutes: 6,
    weight: 22,
    trigger: { contentBelow: CAT.boredBelow },
    contentDelta: 10,
    spots: ['shelf', 'counter'],
    onFinish: {
      lineId: 'cat.did.knocked',
      lineIfCost: 'cat.did.broke',
      cleanlinessDelta: -6,
      job: 'sweep',
      moneyDelta: -CAT.price.breakage,
      moneyChance: CAT.breakChance,
      ownerAnswersFor: true,
    },
  },
  {
    id: 'shedding',
    name: 'Shedding',
    line: 'Leaving a thin layer of itself on the sofa.',
    minutes: 45,
    weight: 14,
    trigger: {},
    onFinish: { lineId: 'cat.did.shed', cleanlinessDelta: -2, job: 'fur' },
  },
  {
    id: 'tray',
    name: 'Using the tray',
    line: 'Using the tray, with a great deal of ceremony.',
    minutes: 4,
    weight: 60,
    trigger: { sinceTrayMinutes: CAT.tray.everyMinutes, fedAtLeast: 20 },
    onFinish: { lineId: 'cat.did.tray', trayUse: true },
  },
  {
    id: 'raiding',
    name: 'Raiding the larder',
    line: 'In the larder, because the bowl was a disappointment.',
    minutes: 12,
    weight: 50,
    trigger: { fedBelow: CAT.raidBelow, larderAtLeast: 1 },
    fedDelta: 45,
    spots: ['counter'],
    onFinish: {
      lineId: 'cat.did.raided',
      cleanlinessDelta: -4,
      job: 'wipe',
      larderPortions: 1,
      moneyDelta: -CAT.price.raidedFood,
      /* Somebody's dinner was in there. It is not any more. */
      needDeltas: { hunger: -5 },
      ownerAnswersFor: true,
    },
  },
  {
    id: 'night-yowl',
    name: 'Waking the flat',
    line: 'Three in the morning. Full volume. No reason given.',
    minutes: 50,
    weight: 34,
    trigger: { hours: { from: 1, to: 5 }, someoneAsleep: true, contentBelow: CAT.boredBelow },
    contentDelta: 6,
    needRate: { energy: -9, sanity: -4 },
    onFinish: { lineId: 'cat.did.yowl', ownerAnswersFor: true },
  },
  {
    id: 'hiding',
    name: 'Off its food',
    line: 'Under the bed, quiet. That is not like it.',
    minutes: 240,
    weight: 0,
    trigger: {},
    spots: ['under-bed'],
  },
];

export function catBehaviour(id: CatBehaviourId): CatBehaviourDef {
  const found = CAT_BEHAVIOURS.find((def) => def.id === id);
  if (found === undefined) throw new Error(`No cat behaviour called ${id}.`);
  return found;
}

/** The one state the cat is put into rather than choosing. */
export const CAT_POORLY_BEHAVIOUR: CatBehaviourId = 'hiding';

/* ---------------------------------------------------------------- jobs */

/**
 * What the cat leaves for somebody else, and what dealing with it is worth.
 *
 * The tray restores nothing, because emptying it does not clean the flat —
 * it stops the tray taking points off how clean the flat reads. That is a
 * standing penalty, not a mess, and it is the one the household feels.
 */
export const CAT_JOBS: readonly CatJobDef[] = [
  {
    kind: 'sweep',
    label: 'Sweep up whatever it put on the floor.',
    cleanlinessRestore: 6,
    minutes: 8,
  },
  { kind: 'fur', label: 'Get the fur off everything soft.', cleanlinessRestore: 2, minutes: 6 },
  { kind: 'wipe', label: 'Wipe down the shelf it got into.', cleanlinessRestore: 4, minutes: 7 },
  {
    kind: 'tray',
    label: 'The tray. Nobody has ever volunteered.',
    cleanlinessRestore: 0,
    minutes: 10,
  },
  { kind: 'bowl', label: 'Wash the bowl before it sets.', cleanlinessRestore: 1, minutes: 4 },
];

export function catJob(kind: CatJobKind): CatJobDef {
  const found = CAT_JOBS.find((def) => def.kind === kind);
  if (found === undefined) throw new Error(`No cat job called ${kind}.`);
  return found;
}

/* -------------------------------------------------------------- actions */

/**
 * The five things a raccoon can do about the cat.
 *
 * Every one of them has a cost of some kind, and two of them are good for
 * the raccoon doing it: playing with a cat is the cheapest sanity in the
 * game, and emptying a tray is the opposite. Feeding it leaves a bowl to
 * wash, because even kindness here makes work for somebody.
 */
export const CAT_ACTIONS: readonly CatActionDef[] = [
  {
    id: 'feed',
    label: 'Feed the cat',
    line: 'One portion out of the bag, into the bowl.',
    minutes: 3,
    fedDelta: CAT.care.feedFed,
    contentDelta: CAT.care.feedContent,
    foodPortions: 1,
    job: 'bowl',
    needDeltas: { social: 3 },
    outcome: 'Gone in nine seconds. It was urgent after all.',
  },
  {
    id: 'play',
    label: 'Play with the cat',
    line: 'A bit of string and ten minutes of nonsense.',
    minutes: 10,
    contentDelta: CAT.care.playContent,
    needDeltas: { sanity: 6, social: 5 },
    outcome: 'String, chaos, and both of you better for it.',
  },
  {
    id: 'brush',
    label: 'Brush the cat',
    line: 'Takes the fur off it before it takes to the sofa.',
    minutes: 8,
    contentDelta: CAT.care.brushContent,
    clears: 'fur',
    needDeltas: { social: 3 },
    outcome: 'Half a cat came off in the brush. It purred.',
  },
  {
    id: 'empty-tray',
    label: 'Empty the tray',
    line: 'The job nobody claims, done by whoever cracks first.',
    minutes: 10,
    clears: 'tray',
    litterFills: 1,
    needDeltas: { hygiene: -4 },
    outcome: 'Done. You will be washing your hands a while.',
  },
  {
    id: 'vet',
    label: 'Take it to the vet',
    line: 'Somebody who knows what is actually wrong with it.',
    minutes: 90,
    costMinor: CAT.price.vet,
    fedDelta: 30,
    contentDelta: 20,
    mends: true,
    outcome: 'Seen, weighed, told off. Eating again by evening.',
  },
];

export function catAction(id: CatActionId): CatActionDef {
  const found = CAT_ACTIONS.find((def) => def.id === id);
  if (found === undefined) throw new Error(`No cat action called ${id}.`);
  return found;
}

/* ------------------------------------------------------------ grievance */

/**
 * What the cat does to a bond, in the player's own words.
 *
 * Written to sit in the same list as `BOND_MOVERS` in `relationships.ts`
 * and read the same way. They are not merged into that array here: this
 * folder does not own that file. See `docs/design/PET.md`.
 */
export const CAT_BOND_MOVERS: readonly CatBondMoverDef[] = [
  { id: 'cat-cleaned-up', label: 'Clearing up after a cat that is not yours', direction: 'up' },
  { id: 'cat-neglected', label: 'A cat nobody feeds but you', direction: 'down' },
  { id: 'cat-job-left', label: 'Stepping over the tray for a whole day', direction: 'down' },
];
