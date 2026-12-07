/**
 * The four kinds of trouble that are laid in and not yet drawn.
 *
 * The founder named six. Two are built end to end; these four are written
 * as data against the same framework so that drawing them is a screen and
 * some art, not a new system. They are honest about it: every one carries
 * `drawn: false`, so `drawnSpells()` leaves them out and no screen can
 * offer a button with nothing behind it. `owedBy` says who owns the gap.
 *
 * They are kept deliberately short. A stage list and an ending each is
 * enough to prove the shape holds, and inventing forty lines of copy for
 * something nobody can play yet is how a game ends up with six half
 * features instead of two finished ones.
 *
 * Every name in here is ours. The Watchhouse is a room with a kettle and a
 * bench, not a real force, agency or service; the Night Class is a room
 * over the market hall. No real institution is named, nothing is topical,
 * and the trouble is comic and recoverable throughout.
 */

import { coins } from '../money.js';
import type { SpellDef } from './types.js';

/** Somebody next door has had enough of the noise. */
export const NEIGHBOUR_ROW: SpellDef = {
  id: 'neighbour-row',
  kind: 'dispute',
  name: 'Words on the landing',
  line: 'Number 3A has opinions about last night. Several.',
  drawn: false,
  owedBy: 'the building lane: the landing, 3A and 5C, and who knocks',
  onset: { how: 'risk', warnAt: 0.5, startAt: 0.75, stageId: 'words' },
  stages: [
    {
      id: 'words',
      name: 'Words',
      line: 'A conversation on the landing that nobody is enjoying.',
      days: 1,
      awayFromFlat: false,
      careNeeded: 2,
      ifHelped: 'patched-up',
      ifIgnored: 'the-note',
    },
    {
      id: 'the-note',
      name: 'The note',
      line: 'Under the door, in capitals, signed by everybody.',
      days: 2,
      needRate: { sanity: 1.3 },
      awayFromFlat: false,
      ending: 'frosty',
    },
  ],
  actions: [
    {
      id: 'apologise',
      label: 'Knock and apologise properly',
      line: 'No excuses, no jokes. Harder than it sounds.',
      by: 'self',
      stages: ['words', 'the-note'],
      care: 2,
      outcome: 'Accepted, grudgingly. The landing is survivable again.',
    },
    {
      id: 'stand-with-them',
      label: 'Stand on the landing with them',
      line: 'Two raccoons apologising reads better than one.',
      by: 'other',
      stages: ['words', 'the-note'],
      care: 1,
      bond: 6,
      outcome: 'You said nothing useful and it helped enormously.',
    },
  ],
  endings: [
    {
      id: 'patched-up',
      name: 'Patched up',
      line: 'Nods in the corridor again. That is a win.',
      needDeltas: { social: 8 },
    },
    {
      id: 'frosty',
      name: 'Frosty',
      line: 'Nobody says hello now. The lift is very long.',
      needDeltas: { social: -10, sanity: -6 },
    },
  ],
  burden: { rentShare: false, choresPerDay: 0, line: 'The whole flat is quieter for a while.' },
};

/** A night in the Watchhouse after something got out of hand. */
export const THE_WATCHHOUSE: SpellDef = {
  id: 'watchhouse',
  kind: 'custody',
  name: 'A night in the Watchhouse',
  line: 'A bench, a kettle, and somebody taking notes.',
  drawn: false,
  owedBy: 'the city lane: the Watchhouse as a place, and the walk there',
  onset: { how: 'risk', warnAt: 0.6, startAt: 0.85, stageId: 'taken-in' },
  stages: [
    {
      id: 'taken-in',
      name: 'Taken in',
      line: 'Nothing dramatic. A bench, a blanket, a cup of tea.',
      days: 1,
      needRate: { social: 1.4, hygiene: 1.3 },
      awayFromFlat: true,
      careNeeded: 1,
      ifHelped: 'collected',
      ifIgnored: 'kept-in',
    },
    {
      id: 'kept-in',
      name: 'Kept in',
      line: 'One more night, and the tea is not improving.',
      days: 1,
      awayFromFlat: true,
      ending: 'let-go',
    },
  ],
  actions: [
    {
      id: 'one-call',
      label: 'Call the flat',
      line: 'One call. Choose which roommate picks up.',
      by: 'self',
      stages: ['taken-in'],
      care: 1,
      outcome: 'Somebody answered. Somebody is coming.',
      once: true,
    },
    {
      id: 'fetch-them',
      label: 'Go and collect them',
      line: 'Coat on, across town, no lecture until later.',
      by: 'other',
      stages: ['taken-in', 'kept-in'],
      care: 2,
      bond: 8,
      outcome: 'Collected, quietly. The lecture waited until breakfast.',
    },
  ],
  endings: [
    {
      id: 'collected',
      name: 'Collected',
      line: 'Home by morning. Somebody came. That counts.',
      needDeltas: { social: 10, sanity: 6 },
      bondPerHelper: 8,
    },
    {
      id: 'let-go',
      name: 'Let go',
      line: 'Walked home alone with a fine and a lesson.',
      moneyDelta: -coins(180),
      needDeltas: { sanity: -8, social: -6 },
      bondIfAlone: -8,
    },
  ],
  burden: {
    rentShare: true,
    choresPerDay: 2,
    line: 'Nobody in their bed, and their share still due.',
  },
};

/** Away for a stretch, and the story of coming back. */
export const AWAY_A_WHILE: SpellDef = {
  id: 'away-a-while',
  kind: 'away',
  name: 'Away a while',
  line: 'Gone for a stretch. The flat has to hold without them.',
  drawn: false,
  owedBy: 'this lane, once the household can run a raccoon short',
  onset: { how: 'risk', warnAt: 0.7, startAt: 0.95, stageId: 'gone' },
  stages: [
    {
      id: 'gone',
      name: 'Gone',
      line: 'An empty bed, a full rent, and a lot of bins.',
      days: 5,
      awayFromFlat: true,
      careNeeded: 3,
      ifHelped: 'welcomed-back',
      ifIgnored: 'came-back-to-nothing',
    },
  ],
  actions: [
    {
      id: 'write',
      label: 'Write to them',
      line: 'Nothing clever. What the flat did this week.',
      by: 'other',
      stages: ['gone'],
      care: 1,
      bond: 6,
      outcome: 'Four lines about the bins. They read it twice.',
    },
    {
      id: 'keep-their-room',
      label: 'Keep their room for them',
      line: 'Their things where they left them. Rent covered.',
      by: 'other',
      stages: ['gone'],
      care: 2,
      bond: 10,
      outcome: 'The room waits. Nobody moved the poster.',
    },
  ],
  endings: [
    {
      id: 'welcomed-back',
      name: 'Welcomed back',
      line: 'Same bed, same mug, and a lot of catching up.',
      needDeltas: { social: 16, sanity: 12 },
      bondPerHelper: 10,
    },
    {
      id: 'came-back-to-nothing',
      name: 'Back to nothing',
      line: 'The room is somebody else now. Start again.',
      needDeltas: { social: -14, sanity: -10 },
      bondIfAlone: -12,
    },
  ],
  burden: { rentShare: true, choresPerDay: 3, line: 'A third of the rent, and all of the bins.' },
};

/** The Night Class, over the market hall, two evenings a week. */
export const NIGHT_CLASS: SpellDef = {
  id: 'night-class',
  kind: 'study',
  name: 'The Night Class',
  line: 'Two evenings a week over the hall. There is an exam.',
  drawn: false,
  owedBy: 'the city lane for the room, this lane for the term',
  onset: { how: 'chosen', stageId: 'term' },
  stages: [
    {
      id: 'term',
      name: 'Term',
      line: 'Evenings gone, notebook filling, slowly getting it.',
      days: 7,
      needRate: { social: 1.2, energy: 1.2 },
      awayFromFlat: false,
      careNeeded: 4,
      ifHelped: 'exam',
      ifIgnored: 'dropped-out',
    },
    {
      id: 'exam',
      name: 'The exam',
      line: 'One room, one hour, one very loud clock.',
      days: 1,
      needRate: { sanity: 1.6 },
      awayFromFlat: true,
      ending: 'passed',
    },
  ],
  actions: [
    {
      id: 'study',
      label: 'Sit down and study',
      line: 'An evening at the table with the notebook.',
      by: 'self',
      stages: ['term'],
      care: 1,
      needDeltas: { social: -8, energy: -10, sanity: -4 },
      outcome: 'Two chapters in. It is starting to make sense.',
    },
    {
      id: 'test-them',
      label: 'Test them on it',
      line: 'Read the questions out and be smug about answers.',
      by: 'other',
      stages: ['term'],
      care: 1,
      bond: 5,
      outcome: 'Six out of ten, and a lot of shouting.',
    },
  ],
  endings: [
    {
      id: 'passed',
      name: 'Passed',
      line: 'Passed. It opens doors they have not seen yet.',
      needDeltas: { sanity: 14, social: 8 },
      bondPerHelper: 6,
    },
    {
      id: 'dropped-out',
      name: 'Gave it up',
      line: 'The notebook went in the drawer. It is still there.',
      needDeltas: { sanity: -8 },
    },
  ],
  burden: { rentShare: false, choresPerDay: 1, line: 'Out two evenings a week. The sink notices.' },
};

/** What the Night Class asks for up front, in minor units. */
export const NIGHT_CLASS_FEE = coins(300);
