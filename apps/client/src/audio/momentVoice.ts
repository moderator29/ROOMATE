/**
 * What the game sounds like when something happens on a screen rather than
 * in the room.
 *
 * `verbVoice.ts` gives every verb in the flat its own object: a drawer is
 * wood, a tap is water. But half the game happens on a screen — the Larder,
 * the pay slip, the kerb, the forecourt — and those screens were silent,
 * because the founder's ruling of 9 December takes the sound off every
 * control: *"No sound for button click or anything. Game sound, different
 * kind of sound."*
 *
 * The ruling is about controls, and this table is not about controls. The
 * button a thumb lands on is still silent. What makes a noise is the
 * **thing that then happened in the world**: the food went in the chiller,
 * the pot was plated up, the fare was paid, the cab door shut, the keys
 * changed hands. So these are played on the outcome a store has already
 * committed, never on the tap, and never on a refusal — a refusal is the
 * interface's own business and answers with a buzz.
 *
 * The kitchen entries are *the flat's own voices*, taken from `VERB_SOUND`
 * rather than written out again. Eating at the cooker and eating from the
 * Larder list are the same act seen from two places, and they must not
 * drift apart; `momentVoice.test.ts` holds them together.
 */

import { playSound } from './bus.ts';
import { VERB_SOUND, type VerbVoice } from './verbVoice.ts';

/** A thing that happened in the world, named from a screen. */
export type WorldMoment =
  /** A portion eaten off the Larder's own list. */
  | 'food-eaten'
  /** Shopping put away cold. */
  | 'food-chilled'
  /** Shopping put away in the cupboard. */
  | 'food-shelved'
  /** A portion carried from one place to the other. */
  | 'food-moved'
  /** Something past its day, gone. */
  | 'food-binned'
  /** A recipe finishing at the cooker, watched. */
  | 'meal-cooked'
  /** A shift's pay landing, with the slip that states it. */
  | 'pay-taken'
  /** A night out paid for at the bar. */
  | 'round-bought'
  /** Getting into whatever is taking him across the district. */
  | 'cab-boarded'
  /** And out of it at the other end. */
  | 'cab-left'
  /** A vehicle bought or sold on the forecourt. */
  | 'keys-handed'
  /** Somebody at the door of the flat who was not invited. */
  | 'door-knocked';

/**
 * Every moment, with nothing left silent.
 *
 * Exhaustive by its own type: a moment added above fails the build here
 * until somebody has decided what it sounds like.
 */
export const MOMENT_VOICE: Readonly<Record<WorldMoment, VerbVoice>> = {
  'food-eaten': VERB_SOUND.eat,
  'food-chilled': VERB_SOUND.raid,
  'food-shelved': VERB_SOUND.check,
  'meal-cooked': VERB_SOUND.cook,
  'food-moved': { start: 'pickUp', finish: 'putDown' },
  'food-binned': { start: 'bin' },
  'pay-taken': { start: 'notes' },
  'round-bought': { start: 'till' },
  'cab-boarded': { start: 'carDoor' },
  'cab-left': { start: 'carDoor' },
  'keys-handed': { start: 'keys' },
  'door-knocked': { start: 'knock' },
};

/**
 * Play a moment's opening beat.
 *
 * One line for a screen to call on an outcome it has already committed.
 * Silent until the Play button has unlocked the audio context, which is
 * what Safari on iPhone requires, so a call before then is a no-op.
 */
export function playMoment(moment: WorldMoment): void {
  playSound(MOMENT_VOICE[moment].start);
}

/** The voice a moment speaks with, for the screens that want both beats. */
export function momentVoice(moment: WorldMoment): VerbVoice {
  return MOMENT_VOICE[moment];
}

/** Every moment this table knows, for the test that keeps it honest. */
export const WORLD_MOMENTS = Object.keys(MOMENT_VOICE) as readonly WorldMoment[];
