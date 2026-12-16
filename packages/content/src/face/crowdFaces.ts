/**
 * Faces on the crowd's near figures (16 December, follow-up 16: the founder
 * loved the faces and wants them everywhere close up). What each person is
 * doing picks a short list; who they are picks one from it, and the pick
 * moves on every `holdSeconds`, so a table of diners laughs, chats and
 * listens rather than wearing one face each all night. Walkers keep their
 * own idle face (null).
 */

import type { Expression } from './expressions.js';

export type CrowdFaceCue =
  'laugh' | 'speak' | 'listen' | 'nod' | 'sitting' | 'queuing' | 'phone' | 'coffee' | 'shopping';

export const CROWD_FACES: {
  readonly byCue: Readonly<Record<CrowdFaceCue, readonly Expression[]>>;
  /** Seconds a person keeps one face from the list before the next. */
  readonly holdSeconds: number;
  /** How loud a speaker's mouth flaps, 0 to 1, and how fast, syllables a second. */
  readonly talk: { readonly level: number; readonly hz: number };
} = {
  byCue: {
    laugh: ['laughing', 'giggle', 'crying-laughing', 'laughing'],
    speak: ['happy', 'cheeky', 'smug', 'proud'],
    listen: ['happy', 'surprised', 'suspicious', 'giggle'],
    nod: ['happy', 'proud'],
    sitting: ['happy', 'hungry', 'giggle', 'love-struck'],
    queuing: ['neutral', 'sulking', 'nervous', 'deadpan'],
    phone: ['deadpan', 'giggle', 'scheming'],
    coffee: ['happy', 'sleepy'],
    shopping: ['smug', 'starstruck', 'proud'],
  },
  holdSeconds: 3.5,
  talk: { level: 0.7, hz: 4.5 },
};
