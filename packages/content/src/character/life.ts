/**
 * The clips and faces a raccoon can show beyond the action hints.
 *
 * `LIFE_CLIPS` are the named clips the newer raccoon models carry beside the
 * ten core clips (look-around, phone, dance, wave, carry, push, jump). A
 * model without one falls back to its action or its idle, so asking for a
 * clip is always safe.
 *
 * `EXPRESSIONS` are the faces the founder's third benchmark asks for
 * (15 December). The rig carries the field and hands it to whatever face
 * driver is registered (`apps/client/src/scene/face/faceDriver.ts`); the
 * faces themselves are the characters lane's work.
 */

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

/** Life clips that may keep playing while the raccoon walks: you can carry a box across a room. */
export const MOVING_CLIPS: readonly LifeClip[] = ['carry'];

export const EXPRESSIONS = [
  'neutral',
  'happy',
  'angry',
  'embarrassed',
  'hungry',
  'frustrated',
  'surprised',
] as const;
export type Expression = (typeof EXPRESSIONS)[number];
