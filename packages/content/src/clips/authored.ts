/**
 * The clips a raccoon can be asked to perform, by name.
 *
 * Two families. The life clips came from the generator and live in the
 * model files of seven of the cast (`DECISIONS.md`, 15 December). The
 * authored clips are keyframed in code on the shared rig
 * (`apps/client/src/scene/clips/`), built when a model loads, so they cost
 * no download and every one of the nineteen raccoons has all of them.
 *
 * Callers name a clip here and never a file: `Motion.clip` in the client.
 */

import { BED_CLIP_NAMES } from './bed.js';
import { SIT_CLIP_NAMES } from './sit.js';
import { STAND_CLIP_NAMES } from './standing.js';
import { EVERYDAY_CLIP_NAMES } from '../handheld/names.js';

/** Generated clips some models carry. A model without one plays `idle`. */
export const LIFE_CLIPS = [
  'look-around',
  'phone',
  'dance',
  'wave',
  'carry',
  'push',
  'jump',
] as const;
export type LifeClip = (typeof LIFE_CLIPS)[number];

/**
 * The acting clips for the pitch films and the places they visit
 * (`acting.ts`, `DECISIONS.md` 15 December): travelling, the TV line-up,
 * life on the move and staff at work.
 */
export const ACTING_CLIPS = [
  /* Travel. `seated`, `drive` and the end of `car-enter` and `seat-slide` sit a seat's height down. */
  'car-enter',
  'drive',
  'seated',
  'aisle-walk',
  'seat-slide',
  /* The TV line-up: each lands on a pose and holds it. */
  'pose-arms-folded',
  'pose-nod',
  'pose-flex',
  'pose-wink',
  /* Life. `trolley-push` and `aisle-walk` play while walking. */
  'phone-type',
  'trolley-push',
  'dance-groove',
  'dance-party',
  /* Staff at work. */
  'desk-type',
  'wand-scan',
  'sweep',
  'bar-serve',
  'cook',
  /* Buttons: a lift's floor, a doorbell. One firm press, or every button at once. */
  'press-button',
  'button-mash',
  /* A knock at a door: three raps facing it, then waiting square to it. */
  'door-knock',
] as const;
export type ActingClip = (typeof ACTING_CLIPS)[number];

/**
 * The chore clips (`chores.ts`, 16 December): the body doing real physical
 * work, with the tool in its paws (`handTools.ts`).
 */
export const CHORE_CLIP_NAMES = [
  'pick-up',
  'sweep-floor',
  'dustpan',
  'wipe-counter',
  'fold-laundry',
  'carry-basket',
  'water-plant',
  'shake-rug',
  'scrub-pot',
  'broom-guitar',
  'basket-squat',
  'sock-sniff',
  'crouch-hide',
  'plug-in',
  'press-remote',
] as const;

/** Life in a seat (`travel.ts`): the train, the plane and the car. */
export const TRAVEL_CLIPS = [
  'seated-talk',
  'seated-listen',
  'seated-argue',
  'seated-sip',
  'seated-phone',
  'seated-doze',
  'seat-belt',
  'seat-unbelt',
  'car-seated',
  'car-seated-rear',
  'car-belt',
  'car-belt-rear',
  'car-unbelt',
  'car-unbelt-rear',
  'car-exit',
] as const;
export type TravelClip = (typeof TRAVEL_CLIPS)[number];

/** Keyframed on the rig in code: every raccoon has every one. */
export const AUTHORED_CLIPS = [
  /* Rest. */
  'sleep-bed',
  'sleep-sofa',
  /* Rows. */
  'argue',
  'argue-point',
  'hands-hips',
  /* Reactions. */
  'react-jump',
  'cheer',
  'facepalm',
  'laugh',
  'shrug',
  /* Conversation. */
  'talk',
  'listen',
  /* With somebody else. */
  'hug',
  'hug-held',
  'high-five',
  'high-five-left',
  'hand-over',
  'receive',
  /* The comedy library. */
  'sneak',
  'slip-fall',
  'hide-behind-back',
  'fake-call',
  'caught-freeze',
  'double-take',
  'eye-roll',
  'shiver',
  /* Travel and the airfield (Lane D). */
  'marshal',
  'load-bag',
  ...ACTING_CLIPS,
  ...CHORE_CLIP_NAMES,
  ...TRAVEL_CLIPS,
  ...BED_CLIP_NAMES,
  ...SIT_CLIP_NAMES,
  ...STAND_CLIP_NAMES,
  /* A thing in the paw, used the way a person uses it (`handheld/`, the everyday lane). */
  ...EVERYDAY_CLIP_NAMES,
] as const;
export type AuthoredClip = (typeof AUTHORED_CLIPS)[number];

export type CharacterClip = AuthoredClip | LifeClip;

/** True for an authored clip: every raccoon can play it. */
export function isAuthoredClip(name: string): name is AuthoredClip {
  return (AUTHORED_CLIPS as readonly string[]).includes(name);
}
