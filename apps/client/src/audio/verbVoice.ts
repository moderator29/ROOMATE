/**
 * What each thing a raccoon does sounds like.
 *
 * The flat had one voice for all twenty-five verbs: a click when the action
 * started and a chime when it finished, whether he had opened the fridge,
 * flushed the toilet or watered a plant. The verbs are the game, so each one
 * now answers with its own object: a drawer is wood, a tap is water, a bed
 * is cloth.
 *
 * Two beats per verb, because that is how an action reads:
 *
 * - `start` lands as he reaches the thing and gets to work.
 * - `finish` lands as he lets go of it, where letting go makes a sound of
 *   its own. A plant being watered has nothing to say at the end, so most
 *   verbs leave it out and the interface's own confirmation carries it.
 *
 * Pure data and one lookup, so the mapping is tested without a speaker.
 */

import type { InteractionVerb } from '@roomate/content';
import type { SoundId } from './sounds.ts';

export interface VerbVoice {
  readonly start: SoundId;
  readonly finish?: SoundId;
  /**
   * A bed that runs for as long as the verb does: a tap, a kettle, a
   * television. Started on the first beat and faded out when he stops.
   */
  readonly loop?: Extract<SoundId, 'kettle' | 'griddleSizzle' | 'waterRun' | 'tv'>;
}

/**
 * Every verb in `packages/content`, with nothing left silent.
 *
 * Kept exhaustive by its own type: a verb added to the interaction set
 * fails the build here until somebody decides what it sounds like.
 */
export const VERB_SOUND: Readonly<Record<InteractionVerb, VerbVoice>> = {
  // Containers and doors.
  open: { start: 'doorOpen', finish: 'doorClose' },
  check: { start: 'drawerOpen', finish: 'drawerClose' },
  raid: { start: 'fridgeOpen', finish: 'fridgeClose' },
  // The kitchen.
  cook: { start: 'drawerOpen', finish: 'putDown', loop: 'griddleSizzle' },
  brew: { start: 'valve', finish: 'putDown', loop: 'kettle' },
  eat: { start: 'glass', finish: 'putDown' },
  /* The fridge it comes out of; the bottle's own sounds are its clip's (`HANDHELD_CUES`). */
  drink: { start: 'fridgeOpen', finish: 'fridgeClose' },
  prepare: { start: 'drawerOpen', finish: 'drawerClose' },
  // Water.
  wash: { start: 'tapOn', finish: 'tapOff', loop: 'waterRun' },
  shower: { start: 'tapOn', finish: 'tapOff', loop: 'waterRun' },
  toilet: { start: 'latch', finish: 'flush' },
  brush: { start: 'tapOn', finish: 'tapOff' },
  water: { start: 'drip', finish: 'putDown' },
  // Laundry.
  dry: { start: 'cloth', finish: 'cloth' },
  fold: { start: 'cloth', finish: 'putDown' },
  // Furniture.
  sit: { start: 'sit' },
  lean: { start: 'cloth' },
  chill: { start: 'sit' },
  nap: { start: 'bed' },
  sleep: { start: 'bed' },
  change: { start: 'zip', finish: 'cloth' },
  // Screens, pages and chores.
  watch: { start: 'switchFlick', finish: 'switchFlick', loop: 'tv' },
  play: { start: 'switchFlick', finish: 'switchFlick', loop: 'tv' },
  read: { start: 'pageTurn', finish: 'bookClose' },
  work: { start: 'typing' },
  tidy: { start: 'scrub', finish: 'bin' },
  sweep: { start: 'scrub', finish: 'bin' },
  // A plug pushed home or a remote pressed: the click, then the device answers.
  'switch-on': { start: 'switchFlick', finish: 'pickUp' },
  'switch-off': { start: 'switchFlick', finish: 'putDown' },
};

/** The voice for a verb, or none where the verb is not one the flat knows. */
export function soundForVerb(verb: string): VerbVoice | undefined {
  return VERB_SOUND[verb as InteractionVerb];
}
