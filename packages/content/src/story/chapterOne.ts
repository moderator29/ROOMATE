/**
 * Chapter one: The Fourth Name.
 *
 * Day one in Flat 3B, from `docs/design/STORY-BIBLE.md` section 6: breakfast
 * (`docs/team/t23/breakfast.md`), then five missions, every one of them in places the player can already reach, and
 * every interaction one the game already has: saying hello, walking or
 * travelling somewhere, buying at a counter, and one decision with a real
 * price on it.
 *
 * Lines are twelve words or fewer (`story.test.ts` holds the number), carry
 * no emoji, and never promise coins the Jar has not paid.
 */

import { HOME_UNIT, MARKET_BUILDING, CORNER_SHOP } from '../city/places.js';
import { SQUARE_PLACE } from '../city/square.js';
import { coins } from '../money.js';
import type { ChapterDef } from './types.js';

/** The decision in "Mirek's Tab", named once because the screen asks for it. */
export const TAB_DECISION = 'mirek-tab';

/** The errand the first scene ends on. Begun by the flat, not offered. */
export const BREAKFAST_MISSION = 'c1-breakfast';

/** What counts as breakfast. The Late Shelf keeps all three at the front of the counter. */
export const BREAKFAST_FOOD = ['breakfast-cereal', 'eggs-dozen', 'fresh-milk'] as const;

export const CHAPTER_ONE: ChapterDef = {
  number: 1,
  title: 'The Fourth Name',
  line: 'Day one. A key, a note, and a fridge with nothing in it.',
  missions: [
    {
      id: BREAKFAST_MISSION,
      chapter: 1,
      order: 1,
      title: 'Buy Breakfast',
      context: 'Somebody ate it. The Late Shelf has cereal.',
      cast: ['bosslady', 'billpayer', 'freeloader'],
      place: CORNER_SHOP,
      trigger: { after: null },
      opening: [],
      objectives: [
        {
          kind: 'arrive',
          id: 'reach-breakfast',
          place: CORNER_SHOP,
          label: 'Buy breakfast',
          onlyForNext: true,
        },
        {
          kind: 'buy',
          id: 'buy-breakfast',
          count: 1,
          places: [],
          items: BREAKFAST_FOOD,
          said: [{ speaker: 'keeper-mirek', line: 'Cereal. For 3B. Again.' }],
          label: 'Cereal, eggs or milk',
        },
        { kind: 'arrive', id: 'breakfast-home', place: HOME_UNIT, label: 'Take breakfast home' },
      ],
      closing: [],
      rewardMinor: 0,
      then: { flags: ['breakfast-home'] },
      abandonable: true,
      quiet: true,
    },
    {
      id: 'c1-key-and-note',
      chapter: 1,
      order: 2,
      title: 'A Key and a Note',
      context: 'The Landlord left a note. Somebody should read it.',
      cast: ['boss', 'billpayer', 'freeloader'],
      place: HOME_UNIT,
      trigger: { after: null },
      opening: [
        { speaker: 'note', line: 'Inspection at the end of the month.' },
        { speaker: 'note', line: 'Behind on rent, broken, or noisy: no new lease.' },
        { speaker: 'you', line: 'We are all three of those.' },
        { speaker: 'you', line: 'Somebody here has to know the system.' },
      ],
      objectives: [
        {
          kind: 'talk',
          id: 'ask-the-flat',
          with: ['boss', 'billpayer', 'freeloader'],
          label: 'Talk to {name}',
        },
      ],
      closing: [
        { speaker: 'boss', line: 'The system is simple. Nobody panics. Except you.' },
        { speaker: 'boss', line: 'First job: the fridge. It echoes.' },
      ],
      rewardMinor: coins(10),
      then: {
        flags: ['read-the-note'],
        trust: [{ from: 'boss', to: 'you', delta: 5 }],
      },
      abandonable: false,
    },
    {
      id: 'c1-fridge',
      chapter: 1,
      order: 3,
      title: 'The Fridge Situation',
      context: 'Four raccoons, one fridge, zero food. The market is cheap.',
      cast: ['freeloader'],
      place: MARKET_BUILDING,
      trigger: { after: 'c1-key-and-note' },
      opening: [
        { speaker: 'freeloader', line: 'I would go. I am very busy lying here.' },
        { speaker: 'billpayer', line: 'Market hall. Bring a bag. Bring a receipt.' },
      ],
      objectives: [
        {
          kind: 'arrive',
          id: 'reach-market',
          place: MARKET_BUILDING,
          label: 'Go to the market hall',
        },
        {
          kind: 'buy',
          id: 'buy-food',
          count: 1,
          places: [MARKET_BUILDING],
          label: 'Buy food at the market',
        },
      ],
      closing: [
        { speaker: 'keeper-pell', line: 'First time buying for that flat. Noted.' },
        { speaker: 'keeper-pell', line: 'Your sofa friend has a tab at the corner.' },
      ],
      rewardMinor: coins(15),
      then: { flags: ['fridge-filled'], trust: [{ from: 'billpayer', to: 'you', delta: 8 }] },
      abandonable: true,
    },
    {
      id: 'c1-tab',
      chapter: 1,
      order: 4,
      title: "Mirek's Tab",
      context: 'A tab at The Late Shelf. Nobody at home has mentioned it.',
      cast: ['freeloader'],
      place: CORNER_SHOP,
      trigger: { after: 'c1-fridge' },
      opening: [{ speaker: 'you', line: 'A tab. At the corner shop. Of course there is.' }],
      objectives: [
        { kind: 'arrive', id: 'reach-shelf', place: CORNER_SHOP, label: 'Go to The Late Shelf' },
        { kind: 'choose', id: 'settle-tab', decision: TAB_DECISION, label: 'Deal with the tab' },
      ],
      decisions: [
        {
          id: TAB_DECISION,
          prompt: {
            speaker: 'keeper-mirek',
            line: 'Eighteen coins. Crisps, mostly. One very sad candle.',
          },
          options: [
            {
              id: 'pay',
              label: 'Pay it',
              costMinor: coins(18),
              trail: "Mirek's tab, settled",
              reply: [{ speaker: 'keeper-mirek', line: 'Paid. He will be unbearable about this.' }],
              then: {
                flags: ['tab-paid'],
                trust: [
                  { from: 'freeloader', to: 'you', delta: 15 },
                  { from: 'billpayer', to: 'you', delta: -5 },
                ],
              },
            },
            {
              id: 'home',
              label: 'Bring it home',
              reply: [{ speaker: 'keeper-mirek', line: 'Tell him the candle misses him.' }],
              then: {
                flags: ['tab-home'],
                trust: [
                  { from: 'freeloader', to: 'you', delta: -5 },
                  { from: 'billpayer', to: 'you', delta: 10 },
                ],
              },
            },
          ],
        },
      ],
      closing: [{ speaker: 'you', line: 'One flat. Three secrets so far. It is day one.' }],
      rewardMinor: coins(10),
      then: { flags: ['knows-the-tab'] },
      abandonable: true,
    },
    {
      id: 'c1-finding-people',
      chapter: 1,
      order: 5,
      title: 'Finding People',
      context: 'What does the street think of Flat 3B? Go and ask.',
      cast: [],
      place: SQUARE_PLACE,
      trigger: { after: 'c1-tab', hours: [8, 22] },
      opening: [
        { speaker: 'you', line: 'An inspector asks the neighbours. Better ask them first.' },
      ],
      objectives: [
        {
          kind: 'arrive',
          id: 'reach-square',
          place: SQUARE_PLACE,
          label: 'Go to Fairlight Square',
        },
      ],
      closing: [
        { speaker: 'you', line: 'Everybody knows the flat. Nobody says it kindly.' },
        { speaker: 'you', line: 'The music from the top floor, apparently.' },
      ],
      rewardMinor: coins(10),
      then: { flags: ['asked-the-street'] },
      abandonable: true,
    },
    {
      id: 'c1-home',
      chapter: 1,
      order: 6,
      title: 'Home Before the Knock',
      context: 'The Landlord is on the stair. Be home to meet him.',
      cast: ['landlord', 'boss'],
      place: HOME_UNIT,
      trigger: { after: 'c1-finding-people' },
      opening: [{ speaker: 'you', line: 'Back to Number 14. Somebody is on the stair.' }],
      objectives: [
        { kind: 'arrive', id: 'reach-home', place: HOME_UNIT, label: 'Go home to Flat 3B' },
      ],
      closing: [
        { speaker: 'landlord', line: 'Four names on the door now. Interesting.' },
        { speaker: 'landlord', line: 'The inspector comes on the thirtieth. Be ready.' },
        { speaker: 'boss', line: 'Nobody panics. I am going to bed.' },
      ],
      rewardMinor: coins(25),
      then: {
        flags: ['chapter-1-done'],
        trust: [
          { from: 'boss', to: 'you', delta: 5 },
          { from: 'billpayer', to: 'you', delta: 5 },
          { from: 'freeloader', to: 'you', delta: 5 },
        ],
      },
      abandonable: false,
    },
  ],
};

/** Every chapter written so far, in order. */
export const CHAPTERS: readonly ChapterDef[] = [CHAPTER_ONE];
