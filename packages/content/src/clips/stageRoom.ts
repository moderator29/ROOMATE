/**
 * How much floor a body needs on a stage, so no two of them are ever in the
 * same place (`packages/sim/src/ai/keepApart.ts`). The heads are measured
 * off the models: a raccoon carries his in front of his feet, some of them
 * nearly half a metre, which is why two who looked a pace apart on the plan
 * met nose inside nose. `bodiesApart.test.ts` holds it to the drawn bodies.
 */

import type { CharacterId } from '../characters.js';

export const STAGE_ROOM = {
  /** His trunk seen from above, metres. */
  trunkM: 0.25,
  /** Metres a second from which he is walking, and gives way before anybody standing. */
  passingSpeed: 0.2,
  /** How much one standing still gives way, against 1 for a walker. */
  standingGives: 0.15,
  /** How far a step aside leans round the other body, so two walkers pass rather than meet. */
  passLean: 0.6,
  /** Seconds he takes to drift back to his mark once the way is clear. */
  returnSeconds: 0.7,
  /** A move this long in one tick is a cut to somewhere else, metres. */
  cutM: 0.4,
  /** Ticks either side a step aside is evened out over, so nobody darts. */
  easeTicks: 3,
  /** Half his width against a wall or a table, metres. */
  wallM: 0.2,
  ticksPerSecond: 20,
  passes: 40,
  /** In live play he makes way for a body he will meet within this long, seconds. */
  foresightSeconds: 0.7,
  /** Passing in the corridor he goes this close to the wall, metres: it is narrower than two heads. */
  squeezeM: 0.16,
  /** What each head gives when the walls leave no more room: ears against ears, metres. */
  earM: 0.05,
  /** How briskly he takes the step aside in live play, per second, and the fastest he goes. */
  stepRate: 16,
  stepSpeed: 2.6,
} as const;

/** A head from above: how far ahead of his feet it is, how far to his left, and how wide. */
export interface HeadRoom {
  readonly aheadM: number;
  readonly besideM: number;
  readonly radiusM: number;
}

type Head = Omit<HeadRoom, 'besideM'> & { readonly besideM?: number };

const HEADS: Readonly<Partial<Record<CharacterId, Head>>> = {
  boss: { aheadM: 0.33, radiusM: 0.31 },
  billpayer: { aheadM: 0.46, radiusM: 0.24 },
  freeloader: { aheadM: 0.45, radiusM: 0.22 },
  bosslady: { aheadM: 0.2, besideM: -0.17, radiusM: 0.24 },
  landlord: { aheadM: 0.42, radiusM: 0.27 },
  cryptodegen: { aheadM: 0.3, radiusM: 0.23 },
  nightowl: { aheadM: 0.26, radiusM: 0.3 },
  gymbro: { aheadM: 0.2, radiusM: 0.29 },
  caretaker: { aheadM: 0.42, radiusM: 0.32 },
  meterreader: { aheadM: 0.41, radiusM: 0.22 },
  nurse: { aheadM: 0.14, besideM: -0.15, radiusM: 0.24 },
  influencer: { aheadM: 0.3, radiusM: 0.28 },
};

const ANYBODY: Head = { aheadM: 0.36, radiusM: 0.3 };

/** Sat down he is upright: his head is over his lap. */
const SEATED_AHEAD_M = 0.25;

/** Clips that bend him forward, and how much further ahead his head goes, metres. */
const LEANS: Readonly<Record<string, number>> = {
  push: 0.35,
  reach: 0.3,
  'pick-up': 0.25,
  scrub: 0.2,
  'plug-in': 0.18,
  dustpan: 0.18,
  'slip-fall': 0.15,
  'look-around': 0.2,
  jump: 0.2,
  'load-bag': 0.12,
  'sweep-floor': 0.1,
  phone: 0.1,
  dance: 0.1,
  'crouch-hide': 0.1,
  sneak: 0.1,
  eat: 0.08,
  'stand-use': 0.06,
  'wand-scan': 0.06,
  facepalm: 0.06,
};

/** Standing about, he looks to one side and the other, and his head goes with it, metres. */
const SWAY_M = 0.17;
/** Clips he sways about in, on top of standing with no clip at all. */
const SWAYS: ReadonlySet<string | null> = new Set([null, 'idle', 'phone', 'look-around']);
/** Every hug leans the head to his own right, metres. */
const HUG_BESIDE_M = -0.12;
const HUG_SWAY_M = 0.04;

/** Where a raccoon's head is, seen from above, doing this. */
export function headRoom(id: CharacterId, clip: string | null, seated: boolean): HeadRoom {
  const { aheadM, besideM = 0, radiusM } = HEADS[id] ?? ANYBODY;
  if (seated) return { aheadM: SEATED_AHEAD_M, besideM: 0, radiusM };
  return {
    aheadM: aheadM + (clip === null ? 0 : (LEANS[clip] ?? 0)),
    besideM: besideM + (clip === 'hug' ? HUG_BESIDE_M : 0),
    radiusM: radiusM + (SWAYS.has(clip) ? SWAY_M : clip === 'hug' ? HUG_SWAY_M : 0),
  };
}
