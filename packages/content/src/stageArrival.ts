/**
 * What each raccoon does when he first stands in the hall, as data.
 *
 * He comes in at the door, stops on his mark, and then he is himself for two
 * or three seconds: a look at something in the hall, a face, and whatever is
 * written on the big box he brought. One row a raccoon, all of them told
 * apart by what they packed.
 *
 * Nothing here is money: the meter is a joke on the wall, not a bill.
 */

import type { CharacterId } from './characters.js';
import type { AuthoredClip } from './clips/authored.js';
import type { Expression } from './face/expressions.js';
import type { PersonalityId } from './personalities.js';

/** The things in the hall there are to look at. Where they are: `STAGE_HOME.spots`. */
export type HallSpot = 'box' | 'socks' | 'meter' | 'stairs';

export interface ArrivalBeat {
  /** Seconds after he stops on his mark, and how long he keeps looking. */
  readonly at: number;
  readonly for: number;
  readonly look: HallSpot;
  /** How far round he goes to it, 0 (eyes only) to 1 (all the way). */
  readonly turn: number;
  readonly face: Expression;
}

export interface StageArrival {
  /** What is written on the big box. Two short lines at most. */
  readonly boxSays: readonly string[];
  readonly beats: readonly ArrivalBeat[];
  /** The box jumps as he stops: there is nothing in it. */
  readonly boxIsEmpty?: boolean;
  /** The meter runs while he looks at it. */
  readonly meterRuns?: boolean;
}

/** A look at his own box and a face about it: what most of them do. */
const looksAtHisBox = (
  boxSays: readonly string[],
  face: Expression,
  after: Expression = 'happy',
): StageArrival => ({
  boxSays,
  beats: [
    { at: 0.3, for: 0.9, look: 'box', turn: 0.7, face },
    { at: 1.2, for: 1.1, look: 'box', turn: 0, face: after },
  ],
});

/** For anybody who is not in the tray yet. */
export const USUAL_ARRIVAL: StageArrival = looksAtHisBox(['KITCHEN?'], 'happy');

export const STAGE_ARRIVALS: Readonly<Partial<Record<CharacterId, StageArrival>>> = {
  /* He looks at the box, then at you. The box is your job. */
  boss: looksAtHisBox(['YOU', 'CARRY IT'], 'suspicious', 'smug'),
  /* First thing he does in any home: he checks the meter. It is already running. */
  billpayer: {
    boxSays: ['RECEIPTS', 'A TO M'],
    beats: [
      { at: 0.25, for: 1.6, look: 'meter', turn: 1, face: 'suspicious' },
      { at: 1.85, for: 1.3, look: 'box', turn: 0, face: 'deadpan' },
    ],
    meterRuns: true,
  },
  /* The box is not his. He checks whether anybody saw, and brazens it out. */
  freeloader: {
    boxSays: ['PROPERTY', 'OF FLAT 4B'],
    beats: [
      { at: 0.3, for: 0.8, look: 'box', turn: 0.8, face: 'nervous' },
      { at: 1.1, for: 0.7, look: 'stairs', turn: 0.9, face: 'nervous' },
      { at: 1.8, for: 1.3, look: 'box', turn: 0, face: 'cheeky' },
    ],
  },
  /* It jumps when he stops, because it is empty. */
  cryptodegen: {
    boxSays: ['PROFITS'],
    beats: [
      { at: 0.1, for: 1.2, look: 'box', turn: 0.9, face: 'gasp' },
      { at: 1.3, for: 1.5, look: 'socks', turn: 0, face: 'giggle' },
    ],
    boxIsEmpty: true,
  },
  nightowl: looksAtHisBox(['DO NOT', 'WAKE'], 'yawn', 'sleepy'),
  gymbro: looksAtHisBox(['LEG DAY', '(UNOPENED)'], 'embarrassed', 'proud'),
  rider: looksAtHisBox(["SOMEBODY'S", 'DINNER'], 'guilty', 'happy'),
  shopkeeper: looksAtHisBox(['NO', 'RETURNS'], 'suspicious', 'smug'),
  cook: looksAtHisBox(['SOUP.', 'KEEP LEVEL'], 'nervous', 'proud'),
  server: looksAtHisBox(['NOT MY', 'TABLE'], 'deadpan', 'eye-roll'),
  caretaker: looksAtHisBox(['PARTS', 'LEFT OVER'], 'nervous', 'happy'),
  meterreader: looksAtHisBox(['WHAT', 'I HEARD'], 'gasp', 'cheeky'),
  nurse: looksAtHisBox(['SLEEP', '(SOME DAY)'], 'yawn', 'happy'),
  student: looksAtHisBox(['ESSAYS', '(BLANK)'], 'nervous', 'embarrassed'),
  influencer: looksAtHisBox(['MY', 'GOOD SIDE'], 'proud', 'starstruck'),
  musician: looksAtHisBox(['DRUMS.', 'SORRY.'], 'guilty', 'cheeky'),
  techbro: looksAtHisBox(['THE', 'CLOUD'], 'smug', 'giggle'),
  banker: looksAtHisBox(['NOT FOR', 'LENDING'], 'suspicious', 'deadpan'),
};

export function arrivalOf(id: CharacterId): StageArrival {
  return STAGE_ARRIVALS[id] ?? USUAL_ARRIVAL;
}

/** What he is doing this long after stopping, or null once he has settled in. */
export function beatAt(arrival: StageArrival, sinceLanded: number): ArrivalBeat | null {
  return (
    arrival.beats.find((beat) => sinceLanded >= beat.at && sinceLanded < beat.at + beat.for) ?? null
  );
}

/**
 * What he does when the player says how he is: one short bit of business,
 * played where he stands and over in a moment. The words under the keys say
 * it; this shows it.
 */
export interface StageAct {
  readonly clip: AuthoredClip;
  readonly seconds: number;
  readonly face: Expression;
}

export const STAGE_VIBES: Readonly<Record<PersonalityId, StageAct>> = {
  /* Nothing is urgent. */
  chill: { clip: 'shrug', seconds: 1.7, face: 'happy' },
  /* He leaves a trail, and has just found the end of it. */
  messy: { clip: 'sock-sniff', seconds: 2.6, face: 'disgusted' },
  /* You look like somebody who needs a fourth job. */
  hustler: { clip: 'pose-wink', seconds: 1.6, face: 'scheming' },
  /* Awake at three, and there is a tune in it. */
  nightowl: { clip: 'dance-groove', seconds: 2.6, face: 'sleepy' },
  /* He has written the rota. He is waiting. */
  bossy: { clip: 'pose-arms-folded', seconds: 2.2, face: 'deadpan' },
};

/** His name has gone up on the wall: he approves of it. */
export const NAMED_ACT: StageAct = { clip: 'pose-nod', seconds: 1.5, face: 'proud' };
