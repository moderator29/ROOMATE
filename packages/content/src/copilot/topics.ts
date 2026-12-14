/**
 * What Nosy can be asked about, and the words that point at each topic.
 *
 * The knowledge layer (`packages/sim/src/copilot`) matches a question to a
 * topic by these words, in the order of `COPILOT_TOPICS`, first hit wins.
 * That is deliberately plain: it is deterministic, it is testable, and the
 * model provider, when there is one, only ever rephrases what it finds.
 *
 * Words are matched whole, after the question is lower-cased and stripped
 * of punctuation. A phrase of two words matches the two words side by side.
 */

import type { PlacePurposeId } from '../city/purpose.js';

export type CopilotTopicId =
  | 'pay'
  | 'rent'
  | 'money'
  | 'jobs'
  | 'controls-run'
  | 'controls-move'
  | 'controls-act'
  | 'controls-zoom'
  | 'controls-back'
  | 'travel'
  | 'places-food'
  | 'places-shop'
  | 'places-health'
  | 'places-night'
  | 'places-home'
  | 'places-green'
  | 'places-open'
  | 'places';

export interface CopilotTopicDef {
  readonly id: CopilotTopicId;
  readonly words: readonly string[];
  /**
   * The purposes this topic lists, for the place topics. Read off each place
   * by `purposeOfPlace` (`city/purpose.ts`), the same reading the map uses,
   * so Nosy and the map never file a place differently.
   */
  readonly purposes?: readonly PlacePurposeId[];
}

/**
 * Order matters: the more specific topic comes first, so "how do I pay
 * rent" is rent and not paying at a till, and "run" is not "walk".
 */
export const COPILOT_TOPICS: readonly CopilotTopicDef[] = [
  { id: 'rent', words: ['rent', 'landlord', 'late fee', 'lease', 'evicted'] },
  {
    id: 'pay',
    words: ['pay here', 'how do i buy', 'how to buy', 'checkout', 'till', 'counter', 'pay for'],
  },
  {
    id: 'jobs',
    words: [
      'job',
      'jobs',
      'work',
      'shift',
      'shifts',
      'earn',
      'hiring',
      'career',
      'make money',
      'make coins',
    ],
  },
  {
    id: 'money',
    words: ['wallet', 'balance', 'coins', 'money', 'broke', 'afford', 'savings', 'jar', 'purse'],
  },
  { id: 'controls-run', words: ['run', 'sprint', 'faster', 'jog'] },
  {
    id: 'controls-move',
    words: ['move', 'walk', 'joystick', 'stick', 'wasd', 'arrow keys', 'controls'],
  },
  {
    id: 'controls-act',
    words: [
      'interact',
      'action',
      'use things',
      'pick up',
      'pick things up',
      'pick it up',
      'grab',
      'open the door',
      'sit',
      'press',
    ],
  },
  { id: 'controls-zoom', words: ['zoom', 'camera', 'pinch', 'closer', 'further'] },
  { id: 'controls-back', words: ['back', 'escape', 'leave the screen', 'close', 'exit'] },
  { id: 'travel', words: ['travel', 'cab', 'taxi', 'get to', 'go to', 'take me', 'journey'] },
  {
    id: 'places-food',
    words: ['eat', 'food', 'hungry', 'groceries', 'grocer', 'market', 'snack', 'restaurant'],
    purposes: ['food', 'goods'],
  },
  {
    id: 'places-shop',
    words: ['shop', 'shops', 'buy', 'clothes', 'furniture', 'hardware', 'bike', 'store'],
    purposes: ['goods', 'clothes', 'tools', 'homeware', 'wheels'],
  },
  {
    id: 'places-health',
    words: ['hospital', 'doctor', 'nurse', 'hurt', 'sick', 'ill', 'injured', 'mend'],
    purposes: ['care'],
  },
  {
    id: 'places-night',
    words: ['bar', 'drink', 'night out', 'club', 'pool table', 'party'],
    purposes: ['night'],
  },
  { id: 'places-home', words: ['home', 'flat', 'my room', 'bed', 'sleep'], purposes: ['home'] },
  {
    id: 'places-green',
    words: ['park', 'outside', 'fresh air', 'square', 'bench', 'fountain'],
    purposes: ['green'],
  },
  {
    id: 'places-open',
    words: ['what is open', 'whats open', 'open now', 'still open', 'open late', 'opening hours'],
  },
  { id: 'places', words: ['where', 'find', 'near', 'nearby', 'place', 'places', 'visit'] },
];

/**
 * Phrases that ask for one particular place by name, so "where is the
 * airport" is answered about the airport and not about places in general.
 * Each is matched at the start of the cleaned question; what follows is the
 * name asked for.
 */
export const PLACE_ASK_PREFIXES: readonly string[] = [
  'where is the',
  'where is',
  'wheres the',
  'wheres',
  'is there an',
  'is there a',
  'is there',
  'take me to the',
  'take me to',
  'how do i get to the',
  'how do i get to',
  'go to the',
  'go to',
  'find the',
  'find',
];

/** Words that never count as part of a place name the player asked for. */
/** Words that ask for places open right now, whatever kind they are. */
export const OPEN_NOW_WORDS: readonly string[] = ['now', 'right now', 'open', 'tonight', 'still'];

export const PLACE_NAME_FILLER: readonly string[] = [
  'the',
  'a',
  'an',
  'near',
  'here',
  'me',
  'please',
];
