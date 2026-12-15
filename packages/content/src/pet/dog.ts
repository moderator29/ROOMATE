/**
 * The dog (`docs/design/COMEDY.md` §2, ruling A-069 stands): a real dog on
 * four legs, belonging to the Freeloader, the library's "irresponsible
 * owner". Wave 2 of the comedy engine stages it; World builds it, in code if
 * no CC0 animated dog can be had without an account.
 *
 * Data only: who it is, whose it is, and the moves World is asked for.
 */

import type { CharacterId } from '../characters.js';

/** What the dog's body has to be able to do (library section B, #11 to #22). */
export type DogMove =
  | 'walk'
  | 'trot'
  | 'sit'
  | 'shake'
  | 'beg'
  | 'bark'
  | 'steal'
  | 'run-with-item'
  | 'lick'
  | 'refuse-to-move';

export interface DogDef {
  readonly id: 'dog';
  /** Short, said out loud a lot, and belonging to no country. */
  readonly name: string;
  /** One line for the household panel. Twelve words or fewer. */
  readonly line: string;
  /** The roommate it belongs to, on paper. */
  readonly ownerId: CharacterId;
  readonly moves: readonly DogMove[];
}

export const THE_DOG: DogDef = {
  id: 'dog',
  name: 'Biscuit',
  line: 'Belongs to the Freeloader. Fed by everyone else.',
  ownerId: 'freeloader',
  moves: [
    'walk',
    'trot',
    'sit',
    'shake',
    'beg',
    'bark',
    'steal',
    'run-with-item',
    'lick',
    'refuse-to-move',
  ],
};
