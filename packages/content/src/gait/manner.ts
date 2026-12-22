/**
 * How each raccoon walks: his own manner, laid over the walk and run every
 * body shares. Numbers only; the rig that reads them is
 * `apps/client/src/scene/walk/` and the life layer (`motionLife.ts`).
 *
 * A manner is small on purpose. The clips are the same for everybody, so a
 * manner changes how often he steps, how far apart his feet land, how much
 * of him rises, swings and rolls, and how he carries his chest and head. It
 * never changes where he goes or how fast: that is the sim's.
 */

import type { CharacterId } from '../characters.js';
import type { HandTool } from '../clips/handTools.js';

export interface GaitManner {
  /** Steps a second against the plain walk: over 1 is more, shorter steps. */
  readonly quick: number;
  /** How far the stride reaches against the plain walk. */
  readonly long: number;
  /** The rise and fall of the body between steps, against the plain walk. */
  readonly bounce: number;
  /** How far the arms swing, against the plain walk. */
  readonly armSwing: number;
  /** How far the shoulders turn against the hips. */
  readonly twist: number;
  /** Degrees the chest is carried forward on the move; under 0 is back, belly first. */
  readonly lean: number;
  /** Degrees the body rolls over the planted foot each step. */
  readonly roll: number;
  /** Degrees the chin is carried down on the move; under 0 is chin up. */
  readonly head: number;
  /** Degrees the chest is carried out ahead of him, chin and hips staying put. */
  readonly chest: number;
  /** Degrees his weight sinks forward and comes back after each foot lands, a beat late: a belly. */
  readonly heft: number;
  /** Degrees his arms hang out from his sides on the move: clear of a big body. */
  readonly arms: number;
  /** How far his body drops as each heel lands, metres: a weight put down. */
  readonly thud: number;
  /** How big his belly is, 0 to 1: it follows his hips a beat late (`FUR_LIFE.belly`). */
  readonly belly: number;
  /** How heavily he starts, stops and turns: over 1 is a bigger, slower gathering and settle. */
  readonly heavy: number;
  /** How far each foot lands out to its own side, as a share of his height; under 0 is feet on a line. */
  readonly wide: number;
}

export const PLAIN_MANNER: GaitManner = {
  quick: 1,
  long: 1,
  bounce: 1,
  armSwing: 1,
  twist: 1,
  lean: 0,
  roll: 1.2,
  head: 0,
  chest: 0,
  heft: 0,
  arms: 0,
  thud: 0,
  belly: 0,
  heavy: 1,
  wide: 0,
};

const manner = (own: Partial<GaitManner>): GaitManner => ({ ...PLAIN_MANNER, ...own });

export const GAIT_MANNER: Readonly<Record<CharacterId, GaitManner>> = {
  /* The heavy roll: slow steps, the weight going right over each foot, and a belly that gets there after him. */
  boss: manner({
    quick: 0.84,
    bounce: 0.9,
    heft: 5,
    armSwing: 0.8,
    twist: 1.5,
    lean: -3,
    roll: 8,
    arms: 15,
    thud: 0.02,
    belly: 1,
    head: -3,
    heavy: 1.35,
    wide: 0.036,
  }),
  /* Tidy and a little hurried: the rent is due. */
  billpayer: manner({ quick: 1.06, armSwing: 0.9, lean: 2 }),
  /* A loose amble, in no hurry to be anywhere. */
  freeloader: manner({ quick: 0.88, bounce: 0.8, armSwing: 1.2, lean: -2, roll: 3, head: 2 }),
  /* Brisk and upright, chin up. */
  bosslady: manner({ quick: 1.1, bounce: 0.8, armSwing: 0.85, twist: 1.2, roll: 2, head: -3 }),
  /* Slow and stiff: it is his building. */
  landlord: manner({
    quick: 0.86,
    bounce: 0.5,
    armSwing: 0.6,
    lean: -1,
    roll: 2.5,
    head: -2,
    heavy: 1.25,
  }),
  /* Bouncing on his toes. */
  cryptodegen: manner({ quick: 1.08, bounce: 1.6, armSwing: 1.2, lean: 3, heavy: 0.85 }),
  /* The slouch: head down, arms barely moving, feet low. */
  nightowl: manner({
    quick: 0.9,
    bounce: 0.5,
    armSwing: 0.55,
    twist: 0.7,
    lean: 7,
    roll: 1.5,
    head: 8,
    heavy: 1.15,
  }),
  /* The wide swagger: feet apart, arms out and swinging, chest up. */
  gymbro: manner({
    quick: 0.95,
    bounce: 0.9,
    armSwing: 1.35,
    twist: 1.5,
    lean: 4,
    chest: 13,
    roll: 3,
    head: -3,
    heavy: 1.2,
    wide: 0.038,
  }),
  /* The quick step: many short steps, leaning into it. */
  rider: manner({ quick: 1.18, bounce: 1.2, armSwing: 1.1, lean: 4, roll: 1, heavy: 0.8 }),
  /* A steady shuffle behind a counter all day. */
  shopkeeper: manner({ quick: 1.05, bounce: 0.6, armSwing: 0.7, roll: 2.5 }),
  /* Solid, rolling a little under the weight of a pot. */
  cook: manner({ bounce: 0.9, armSwing: 0.9, lean: 1, roll: 3, heavy: 1.2 }),
  /* Light and quick, arms kept in for the tray. */
  server: manner({ quick: 1.12, bounce: 1.1, armSwing: 0.75, head: -1, heavy: 0.85 }),
  /* Slow and steady, a little bent. */
  caretaker: manner({ quick: 0.9, bounce: 0.6, armSwing: 0.8, lean: 4, head: 3 }),
  /* Purposeful: there is a meter to read. */
  meterreader: manner({ quick: 1.04, lean: 3 }),
  /* Brisk, on a ward round. */
  nurse: manner({ quick: 1.1, bounce: 0.9, armSwing: 0.9, lean: 2 }),
  /* Springy, a bag on his back. */
  student: manner({ quick: 1.02, bounce: 1.4, armSwing: 1.1, lean: 1, head: 2 }),
  /* Feet on a line, shoulders turning, chin up: somebody may be filming. */
  influencer: manner({ quick: 0.98, bounce: 1.1, twist: 1.6, roll: 3.5, head: -3, wide: -0.01 }),
  /* Loose, and in time with something only he can hear. */
  musician: manner({ quick: 0.94, bounce: 1.3, armSwing: 1.25, roll: 2.5, head: 2 }),
  /* Head first, arms still: he is reading something in his head. */
  techbro: manner({ quick: 1.06, bounce: 0.9, armSwing: 0.7, lean: 5, head: 5 }),
  /* Measured and stiff. */
  banker: manner({ quick: 0.96, bounce: 0.6, armSwing: 0.7, twist: 0.8, head: -2 }),
};

/** How heavy what he is carrying is, 0 to 1; anything not here weighs nothing worth showing. */
export const CARRY_WEIGHT: Partial<Record<HandTool, number>> = {
  'bin-bag': 1,
  basket: 0.8,
  pot: 0.7,
  'watering-can': 0.6,
  rug: 0.6,
};

/**
 * His manner with a weight in his arms, all of it at 1: he leans back
 * against it, rolls over each foot, and nothing else of him swings.
 */
const LADEN = { lean: -7, roll: 1.6, head: 3, armSwing: 0.15, twist: 0.3, bounce: 0.5 } as const;

export function ladenManner(own: GaitManner, weight: number): GaitManner {
  if (weight <= 0) return own;
  const less = (value: number, share: number): number => value * (1 + (share - 1) * weight);
  return {
    ...own,
    lean: own.lean + LADEN.lean * weight,
    head: own.head + LADEN.head * weight,
    roll: less(own.roll, LADEN.roll),
    armSwing: less(own.armSwing, LADEN.armSwing),
    twist: less(own.twist, LADEN.twist),
    bounce: less(own.bounce, LADEN.bounce),
    arms: less(own.arms, 0),
  };
}
