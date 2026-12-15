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
  'drive',
  'ride',
  'squeeze',
  'marshal',
  'load-bag',
] as const;
export type AuthoredClip = (typeof AUTHORED_CLIPS)[number];

export type CharacterClip = AuthoredClip | LifeClip;

/** True for an authored clip: every raccoon can play it. */
export function isAuthoredClip(name: string): name is AuthoredClip {
  return (AUTHORED_CLIPS as readonly string[]).includes(name);
}
